import {
  BeliefCell,
  CellTruth,
  LevelBlueprint,
  MissionEvent,
  MissionGoalProgress,
  RobotState,
  ScenarioConfig,
  ScriptedEventSpec,
  SimulationSnapshot,
} from '../types';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function formatMissionClock(
  startHour24: number,
  startMinute: number,
  tick: number
): string {
  // Each 10 ticks = 1 simulated second; compress slightly (1 tick = 0.5 sim-second) so 700 ticks ~ 6 min of shift clock
  const totalSeconds =
    startHour24 * 3600 + startMinute * 60 + Math.floor(tick * 0.5);
  const hh = Math.floor(totalSeconds / 3600) % 24;
  const mm = Math.floor((totalSeconds % 3600) / 60);
  const ss = totalSeconds % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function buildGridFromBlueprint(
  cols: number,
  rows: number,
  bp: LevelBlueprint
): BeliefCell[][] {
  const grid: BeliefCell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      truth: 'free' as CellTruth,
      belief: 'unknown',
      confidence: 0,
      visitedCount: 0,
    }))
  );

  for (const [wx, wy, ww, wh] of bp.walls) {
    for (let y = wy; y < wy + wh; y++) {
      for (let x = wx; x < wx + ww; x++) {
        if (y >= 0 && y < rows && x >= 0 && x < cols) {
          grid[y][x].truth = 'wall';
        }
      }
    }
  }

  for (const [cx, cy] of bp.columns) {
    if (cy >= 0 && cy < rows && cx >= 0 && cx < cols) {
      grid[cy][cx].truth = 'column';
    }
  }

  for (const [sx, sy, sw, sh] of bp.stairs) {
    for (let y = sy; y < sy + sh; y++) {
      for (let x = sx; x < sx + sw; x++) {
        if (y >= 0 && y < rows && x >= 0 && x < cols) {
          grid[y][x].truth = 'stairs';
        }
      }
    }
  }

  for (const dev of bp.deviations) {
    if (dev.y >= 0 && dev.y < rows && dev.x >= 0 && dev.x < cols) {
      grid[dev.y][dev.x].truth = 'deviation';
      grid[dev.y][dev.x].hazardTag = 'bim-dev';
    }
  }

  return grid;
}

function isWalkable(
  grid: BeliefCell[][],
  x: number,
  y: number,
  isAerial: boolean
): boolean {
  const rows = grid.length;
  const cols = grid[0].length;
  if (x < 0 || y < 0 || x >= cols || y >= rows) return false;
  const cell = grid[y][x];
  if (isAerial) {
    // Drone flies over interior partitions except outer bounds
    return x > 1 && y > 1 && x < cols - 2 && y < rows - 2;
  }
  return cell.truth !== 'wall' && cell.truth !== 'column';
}

function findNextStepBFS(
  grid: BeliefCell[][],
  start: { x: number; y: number },
  goal: { x: number; y: number },
  isAerial: boolean
): { x: number; y: number } {
  const sx = Math.round(start.x);
  const sy = Math.round(start.y);
  const gx = Math.round(goal.x);
  const gy = Math.round(goal.y);
  if (sx === gx && sy === gy) return goal;

  const rows = grid.length;
  const cols = grid[0].length;
  const visited = new Uint8Array(rows * cols);
  const parent = new Int32Array(rows * cols).fill(-1);
  const queue: number[] = [];

  const startIdx = sy * cols + sx;
  const goalIdx = gy * cols + gx;
  visited[startIdx] = 1;
  queue.push(startIdx);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let found = false;
  let head = 0;
  while (head < queue.length) {
    const curr = queue[head++];
    if (curr === goalIdx) {
      found = true;
      break;
    }
    const cx = curr % cols;
    const cy = Math.floor(curr / cols);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      const nIdx = ny * cols + nx;
      if (visited[nIdx]) continue;
      if (!isWalkable(grid, nx, ny, isAerial) && nIdx !== goalIdx) continue;
      // Avoid hazard cells if possible unless goal is hazard
      if (
        !isAerial &&
        grid[ny][nx].truth === 'hazard' &&
        nIdx !== goalIdx
      ) {
        continue;
      }
      visited[nIdx] = 1;
      parent[nIdx] = curr;
      queue.push(nIdx);
    }
  }

  if (!found) {
    return goal;
  }

  let step = goalIdx;
  while (parent[step] !== -1 && parent[step] !== startIdx) {
    step = parent[step];
  }
  return { x: step % cols, y: Math.floor(step / cols) };
}

export class MissionSimulation {
  public scenario: ScenarioConfig;
  public seed: number;
  private rng: () => number;
  public tick = 0;
  public syncPending = false;
  public linkBanner = 'Mesh 5GHz · Nominal';
  public robots: RobotState[] = [];
  public goals: MissionGoalProgress[] = [];
  public events: MissionEvent[] = [];
  public grids: BeliefCell[][][] = [];
  public deviationsFlagged = 0;
  public interventionsLogged = 0;
  public history: SimulationSnapshot[] = [];
  private triggeredEventIds = new Set<string>();
  private holdTimers: Record<string, number> = {};
  private workerHazardPos: { level: number; x: number; y: number } | null = null;
  private seededEventOffsets: Record<string, number> = {};

  constructor(scenario: ScenarioConfig, seed = 4207) {
    this.scenario = scenario;
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.reset(scenario, seed);
  }

  public reset(scenario: ScenarioConfig, seed = this.seed): void {
    this.scenario = scenario;
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.tick = 0;
    this.syncPending = false;
    this.linkBanner = 'Mesh 5GHz · Nominal';
    this.triggeredEventIds.clear();
    this.holdTimers = {};
    this.workerHazardPos = null;
    this.deviationsFlagged = 0;
    this.interventionsLogged = 0;

    // Seed small deterministic jitter (+/- 12 ticks) on events except first
    this.seededEventOffsets = {};
    scenario.events.forEach((ev, idx) => {
      const jitter = idx === 0 ? 0 : Math.floor((this.rng() - 0.5) * 20);
      this.seededEventOffsets[ev.id] = Math.max(20, ev.triggerTick + jitter);
    });

    this.grids = scenario.levels.map((bp) =>
      buildGridFromBlueprint(scenario.gridCols, scenario.gridRows, bp)
    );

    this.robots = scenario.robots.map((cfg) => ({
      ...cfg,
      sensors: cfg.sensors.map((s) => ({ ...s })),
      level: cfg.initialLevel,
      pos: { ...cfg.startPos },
      heading: 0,
      battery: cfg.id === 'AERO-03' ? 76 : cfg.id === 'SPOT-07' ? 91 : 88,
      state: 'Exploring',
      link: 'Mesh 5GHz',
      riskLevel: cfg.id === 'AERO-03' ? 22 : 14,
      speedFactor: 1.0,
      lastCommand: `Decomposed task: ${cfg.assignedTaskTitle}`,
      waypointIndex: 0,
      customWaypoint: null,
      trail: [{ x: cfg.startPos.x, y: cfg.startPos.y, level: cfg.initialLevel }],
      uptimeSeconds: 0,
      activeSeconds: 0,
      tractionEstimate: 0.78,
      replanCount: 0,
      hitlPending: false,
    }));

    this.goals = scenario.goals.map((g) => ({
      ...g,
      status: 'Active',
      coveragePct: 0,
      etaMinutes: Math.round(14 + this.rng() * 8),
    }));

    const initEvent: MissionEvent = {
      id: `evt-init-${seed}`,
      tick: 0,
      timestamp: formatMissionClock(
        scenario.startHour24,
        scenario.startMinute,
        0
      ),
      severity: 'Info',
      robotId: 'FLEET',
      level: scenario.robots[0].initialLevel,
      cell: { ...scenario.robots[0].startPos },
      titleEngineer: `Multiagent planner decomposed ${scenario.missionId} (seed ${seed})`,
      bodyEngineer: `Assigned ${this.robots.length} heterogeneous platforms across ${scenario.levels.length} elevation layers. On-edge Belief World Models initialized at 0% prior.`,
      titleStakeholder: 'Robot team launched overnight site inspection',
      bodyStakeholder: `The system split tonight's walk across ${this.robots.length} robots—each starting from scratch with no pre-built map needed.`,
      scheduleImpact: 'Mission running on schedule inside overnight window.',
      suggestedActions: ['Acknowledge'],
      acknowledged: true,
    };
    this.events = [initEvent];

    // Reveal initial sensor bubbles
    for (const robot of this.robots) {
      this.revealAroundRobot(robot);
    }

    this.history = [this.cloneSnapshot()];
  }

  private revealAroundRobot(robot: RobotState): void {
    const grid = this.grids[robot.level];
    if (!grid) return;
    const rows = grid.length;
    const cols = grid[0].length;
    const r = robot.sensorRadius;
    const rSq = r * r;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const dx = x - robot.pos.x;
        const dy = y - robot.pos.y;
        const distSq = dx * dx + dy * dy;
        if (distSq <= rSq) {
          const cell = grid[y][x];
          const distRatio = Math.sqrt(distSq) / r;
          const newConf = Math.min(0.99, Math.max(cell.confidence, 0.98 - distRatio * 0.36));
          cell.confidence = newConf;
          cell.visitedCount += 1;

          if (cell.truth === 'wall' || cell.truth === 'column' || cell.truth === 'hazard') {
            cell.belief = 'occupied';
          } else if (cell.truth === 'deviation') {
            cell.belief = 'uncertain';
          } else {
            cell.belief = newConf < 0.58 ? 'uncertain' : 'free';
          }
        }
      }
    }
  }

  public step(): SimulationSnapshot {
    this.tick += 1;
    const dt = 0.1; // 10 Hz

    // Check scheduled events
    for (const spec of this.scenario.events) {
      const targetTick = this.seededEventOffsets[spec.id] ?? spec.triggerTick;
      if (this.tick >= targetTick && !this.triggeredEventIds.has(spec.id)) {
        this.triggeredEventIds.add(spec.id);
        this.applyScriptedEvent(spec);
      }
    }

    // Release temporary holds (wind gust, worker yield)
    for (const robot of this.robots) {
      if (this.holdTimers[robot.id] && this.holdTimers[robot.id] > 0) {
        this.holdTimers[robot.id] -= 1;
        if (this.holdTimers[robot.id] === 0 && !robot.hitlPending) {
          robot.state = 'Exploring';
          robot.riskLevel = Math.max(14, robot.riskLevel - 18);
          robot.lastCommand = 'Safety clearance verified · Resumed path';
          if (this.workerHazardPos && robot.id === 'SPOT-07') {
            const g = this.grids[this.workerHazardPos.level];
            if (g && g[this.workerHazardPos.y]?.[this.workerHazardPos.x]) {
              g[this.workerHazardPos.y][this.workerHazardPos.x].truth = 'free';
              g[this.workerHazardPos.y][this.workerHazardPos.x].belief = 'free';
              delete g[this.workerHazardPos.y][this.workerHazardPos.x].hazardTag;
            }
            this.workerHazardPos = null;
          }
        }
      }
    }

    // Move robots & update telemetry
    for (const robot of this.robots) {
      robot.uptimeSeconds += dt;
      // Subtle realistic telemetry jitter
      const noise = (this.rng() - 0.5) * 0.04;
      robot.tractionEstimate = Math.max(
        0.25,
        Math.min(0.92, robot.tractionEstimate + noise * 0.3)
      );

      // Update sensor numbers with gentle drift
      for (const sensor of robot.sensors) {
        if (sensor.type === 'Edge Compute') {
          const load = Math.round(56 + Math.sin(this.tick * 0.05) * 7 + this.rng() * 4);
          sensor.numericValue = load;
          sensor.value = `${51 + Math.round(load * 0.08)} °C · ${load}% load`;
        } else if (sensor.type === 'IMU') {
          const drift = +(0.003 + Math.abs(Math.sin(this.tick * 0.03)) * 0.003 + this.rng() * 0.001).toFixed(4);
          sensor.numericValue = drift;
          if (robot.platform !== 'quadrotor') {
            sensor.value = `${drift} rad/hr drift`;
          }
        }
      }

      if (robot.state === 'Exploring' || robot.state === 'Recovering') {
        robot.activeSeconds += dt;
        robot.battery = Math.max(
          8,
          robot.battery - (robot.drainRate / 60) * dt * 3.2
        );

        const levelWaypoints =
          robot.waypointsByLevel[robot.level] ||
          robot.waypointsByLevel[robot.initialLevel] ||
          [];
        const target =
          robot.customWaypoint ||
          levelWaypoints[robot.waypointIndex % Math.max(1, levelWaypoints.length)];

        if (target) {
          const grid = this.grids[robot.level];
          const isAerial = robot.platform === 'quadrotor';
          const nextStep = findNextStepBFS(grid, robot.pos, target, isAerial);

          const dx = nextStep.x - robot.pos.x;
          const dy = nextStep.y - robot.pos.y;
          const dist = Math.hypot(dx, dy);
          const stepDist = robot.baseSpeed * robot.speedFactor * dt;

          if (dist > 0.05) {
            robot.heading = Math.atan2(dy, dx);
            const move = Math.min(dist, stepDist);
            robot.pos.x += (dx / dist) * move;
            robot.pos.y += (dy / dist) * move;
          }

          const distToTarget = Math.hypot(target.x - robot.pos.x, target.y - robot.pos.y);
          if (distToTarget < 0.45) {
            if (robot.customWaypoint) {
              robot.customWaypoint = null;
              robot.lastCommand = `Arrived supervisory waypoint (${target.x}, ${target.y})`;
            } else {
              robot.waypointIndex = (robot.waypointIndex + 1) % levelWaypoints.length;
              // If SPOT-07 was reassigned to Roof and finishes L2 loop, climb to Roof!
              const roofGoal = this.goals.find((g) => g.id === 'goal-roof');
              if (
                robot.id === 'SPOT-07' &&
                roofGoal?.assignedRobotId === 'SPOT-07' &&
                robot.level === 1 &&
                robot.waypointIndex === 0 &&
                robot.waypointsByLevel[2]
              ) {
                robot.level = 2;
                robot.pos = { x: 15, y: 12 };
                robot.lastCommand = 'Ascended stair core to Roof Deck (reassigned task)';
              }
            }
          }

          if (this.tick % 4 === 0) {
            robot.trail.push({
              x: Number(robot.pos.x.toFixed(2)),
              y: Number(robot.pos.y.toFixed(2)),
              level: robot.level,
            });
            if (robot.trail.length > 90) {
              robot.trail.shift();
            }
          }
        }
      } else if (robot.state === 'Holding' || robot.state === 'Manual') {
        robot.battery = Math.max(8, robot.battery - 0.002);
      }

      this.revealAroundRobot(robot);
    }

    // Update goal coverages & global coverage
    this.recomputeCoverage();

    if (this.tick % 10 === 0) {
      this.history.push(this.cloneSnapshot());
      if (this.history.length > 180) {
        this.history.shift();
      }
    }

    return this.cloneSnapshot();
  }

  private recomputeCoverage(): void {
    let totalExplorable = 0;
    let totalRevealed = 0;
    let deviations = 0;

    this.grids.forEach((grid, levelIdx) => {
      let lvlExplorable = 0;
      let lvlRevealed = 0;
      for (let y = 0; y < grid.length; y++) {
        for (let x = 0; x < grid[y].length; x++) {
          const cell = grid[y][x];
          if (cell.truth !== 'wall') {
            lvlExplorable += 1;
            if (cell.belief !== 'unknown') {
              lvlRevealed += 1;
            }
          }
          if (cell.truth === 'deviation' && cell.belief !== 'unknown') {
            deviations += 1;
          }
        }
      }
      totalExplorable += lvlExplorable;
      totalRevealed += lvlRevealed;

      for (const goal of this.goals) {
        if (goal.level === levelIdx) {
          const pct = lvlExplorable > 0 ? Math.min(100, Math.round((lvlRevealed / lvlExplorable) * 128)) : 0;
          goal.coveragePct = Math.max(goal.coveragePct, pct);
          if (goal.coveragePct >= 98 && goal.status !== 'Complete') {
            goal.status = 'Complete';
            goal.etaMinutes = 0;
          } else if (goal.status !== 'Complete') {
            goal.etaMinutes = Math.max(1, Math.round((100 - goal.coveragePct) * 0.16));
          }
        }
      }
    });

    this.deviationsFlagged = deviations;
    void totalExplorable;
    void totalRevealed;
  }

  private applyScriptedEvent(spec: ScriptedEventSpec): void {
    const robot = this.robots.find((r) => r.id === spec.robotId);
    const ev: MissionEvent = {
      id: spec.id,
      tick: this.tick,
      timestamp: formatMissionClock(
        this.scenario.startHour24,
        this.scenario.startMinute,
        this.tick
      ),
      severity: spec.severity,
      robotId: spec.robotId,
      level: spec.level,
      cell: { ...spec.cell },
      titleEngineer: spec.titleEngineer,
      bodyEngineer: spec.bodyEngineer,
      titleStakeholder: spec.titleStakeholder,
      bodyStakeholder: spec.bodyStakeholder,
      scheduleImpact: spec.scheduleImpact,
      suggestedActions: [...spec.suggestedActions],
      acknowledged: false,
      hitlResolved: spec.effect === 'hum_panel_hitl' ? null : undefined,
    };

    this.events.unshift(ev);

    const grid = this.grids[spec.level];
    switch (spec.effect) {
      case 'wet_slab': {
        if (grid) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const c = grid[spec.cell.y + dy]?.[spec.cell.x + dx];
              if (c && c.truth === 'free') {
                c.truth = 'hazard';
                c.belief = 'uncertain';
                c.hazardTag = 'wet';
              }
            }
          }
        }
        if (robot) {
          robot.tractionEstimate = 0.31;
          robot.speedFactor = 0.65;
          robot.riskLevel = 54;
          robot.replanCount += 1;
          robot.lastCommand = 'Dynamics derate 35% · Replanned drier line';
        }
        break;
      }
      case 'scaffold_obstacle': {
        if (grid) {
          for (let dy = 0; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const c = grid[spec.cell.y + dy]?.[spec.cell.x + dx];
              if (c && c.truth === 'free') {
                c.truth = 'wall';
                c.belief = 'occupied';
                c.confidence = 0.96;
                c.hazardTag = 'scaffold';
              }
            }
          }
        }
        if (robot) {
          robot.replanCount += 1;
          robot.lastCommand = 'Belief map mutated · Path replanned around scaffold';
        }
        break;
      }
      case 'comms_dip': {
        this.syncPending = true;
        this.linkBanner = 'On-Edge Autonomous · Sync Pending (142 MB buffered)';
        this.robots.forEach((r) => {
          r.link = r.id === 'SPOT-07' ? 'Buffered' : 'On-Edge';
          const edge = r.sensors.find((s) => s.type === 'Edge Compute');
          if (edge) edge.status = 'caution';
        });
        break;
      }
      case 'comms_recover': {
        this.syncPending = false;
        this.linkBanner = 'Mesh 5GHz · Nominal (Buffer flushed)';
        this.robots.forEach((r) => {
          r.link = 'Mesh 5GHz';
          const edge = r.sensors.find((s) => s.type === 'Edge Compute');
          if (edge) edge.status = 'nominal';
        });
        break;
      }
      case 'wind_gust': {
        if (grid?.[spec.cell.y]?.[spec.cell.x]) {
          grid[spec.cell.y][spec.cell.x].hazardTag = 'wind';
          grid[spec.cell.y][spec.cell.x].belief = 'uncertain';
        }
        if (robot) {
          robot.state = 'Holding';
          robot.riskLevel = 68;
          robot.replanCount += 1;
          robot.lastCommand = 'Gust 24.2 kt · Holding & descending 1.2 m';
          this.holdTimers[robot.id] = 32;
        }
        break;
      }
      case 'worker_yield': {
        if (grid?.[spec.cell.y]?.[spec.cell.x]) {
          grid[spec.cell.y][spec.cell.x].truth = 'hazard';
          grid[spec.cell.y][spec.cell.x].hazardTag = 'human';
          this.workerHazardPos = { level: spec.level, x: spec.cell.x, y: spec.cell.y };
        }
        if (robot) {
          robot.state = 'Holding';
          robot.riskLevel = 32;
          robot.lastCommand = 'Human-aware yield (2.0 m stand-off)';
          this.holdTimers[robot.id] = 28;
        }
        break;
      }
      case 'hum_panel_hitl': {
        if (robot) {
          robot.state = 'Holding';
          robot.hitlPending = true;
          robot.riskLevel = 46;
          robot.lastCommand = 'Awaiting HITL confirmation on Panel MDP-2B';
          const cam = robot.sensors.find((s) => s.type === 'Camera');
          if (cam) {
            cam.status = 'caution';
            cam.value = '60 fps · OCR conf 0.61';
          }
        }
        break;
      }
      case 'aero_low_battery': {
        if (robot) {
          robot.battery = 21;
          robot.state = 'Docked';
          robot.riskLevel = 42;
          robot.lastCommand = 'RTH Docked · Remaining roof bay reassigned to SPOT-07';
          const bat = robot.sensors.find((s) => s.type === 'Battery');
          if (bat) {
            bat.status = 'caution';
            bat.value = '21.1 V · Reserve RTH';
          }
        }
        const roofGoal = this.goals.find((g) => g.id === 'goal-roof');
        if (roofGoal) {
          roofGoal.assignedRobotId = 'SPOT-07';
          roofGoal.status = 'Reassigned';
        }
        break;
      }
    }
  }

  public pauseAll(): void {
    this.robots.forEach((r) => {
      if (r.state === 'Exploring') r.state = 'Holding';
    });
  }

  public resumeAll(): void {
    this.robots.forEach((r) => {
      if ((r.state === 'Holding' || r.state === 'Manual' || r.state === 'Idle') && !r.hitlPending) {
        r.state = 'Exploring';
        r.lastCommand = 'Supervisory Resume issued';
      }
    });
  }

  public returnToDock(robotId?: string): void {
    const targets = robotId
      ? this.robots.filter((r) => r.id === robotId)
      : this.robots;
    targets.forEach((r) => {
      r.customWaypoint = { ...r.startPos };
      r.state = 'Recovering';
      r.hitlPending = false;
      r.lastCommand = 'Return to Dock commanded by FAE';
    });
    this.interventionsLogged += 1;
    this.logOperatorEvent(
      robotId || 'FLEET',
      'Advisory',
      `Return to Dock commanded for ${robotId || 'entire fleet'}`,
      `Field engineer asked ${robotId || 'the robot team'} to return to the staging dock.`
    );
  }

  public rerouteRobot(robotId: string, level: number, cell: { x: number; y: number }): void {
    const robot = this.robots.find((r) => r.id === robotId);
    if (!robot) return;
    robot.level = level;
    robot.customWaypoint = { ...cell };
    robot.state = 'Exploring';
    robot.replanCount += 1;
    robot.lastCommand = `Supervisory waypoint set -> (${cell.x}, ${cell.y}) on L${level + 1}`;
    this.interventionsLogged += 1;
    this.logOperatorEvent(
      robot.id,
      'Info',
      `Supervisory waypoint assigned to ${robot.id} at (${cell.x}, ${cell.y})`,
      `Engineer guided ${robot.id} to inspect a specific spot on the map.`
    );
  }

  public manualNudge(robotId: string, dx: number, dy: number): void {
    const robot = this.robots.find((r) => r.id === robotId);
    if (!robot) return;
    robot.state = 'Manual';
    const nx = Math.max(1, Math.min(this.scenario.gridCols - 2, robot.pos.x + dx));
    const ny = Math.max(1, Math.min(this.scenario.gridRows - 2, robot.pos.y + dy));
    const grid = this.grids[robot.level];
    if (isWalkable(grid, Math.round(nx), Math.round(ny), robot.platform === 'quadrotor')) {
      robot.pos.x = nx;
      robot.pos.y = ny;
      robot.heading = Math.atan2(dy, dx);
      this.revealAroundRobot(robot);
    }
    robot.lastCommand = `MANUAL TELEOP Δ(${dx > 0 ? '+' : ''}${dx}, ${dy > 0 ? '+' : ''}${dy})`;
    this.interventionsLogged += 1;
  }

  public logManualOverrideEntry(robotId: string): void {
    this.interventionsLogged += 1;
    this.logOperatorEvent(
      robotId,
      'Caution',
      `Manual Override engaged on ${robotId} (logged)`,
      `Field engineer took brief manual control of ${robotId} to verify clearance.`
    );
  }

  public resolveHitl(eventId: string, decision: 'confirmed' | 'retake'): void {
    const ev = this.events.find((e) => e.id === eventId);
    if (ev) {
      ev.hitlResolved = decision;
      ev.acknowledged = true;
    }
    const hum = this.robots.find((r) => r.id === 'HUM-01');
    if (hum) {
      hum.hitlPending = false;
      hum.state = 'Exploring';
      hum.riskLevel = 16;
      hum.lastCommand =
        decision === 'confirmed'
          ? 'HITL Confirmed Breaker 4B CLOSED · Resumed'
          : 'HITL Retake +12° offset OCR 0.94 · Resumed';
      const cam = hum.sensors.find((s) => s.type === 'Camera');
      if (cam) {
        cam.status = 'nominal';
        cam.value = '60 fps · OCR conf 0.94';
      }
    }
    this.interventionsLogged += 1;
    this.logOperatorEvent(
      'HUM-01',
      'Info',
      decision === 'confirmed'
        ? 'Operator confirmed MDP-2B Breaker 4B reading'
        : 'Operator triggered +12° offset wrist scan (OCR conf 0.94)',
      decision === 'confirmed'
        ? 'Engineer confirmed the electrical breaker reading and HUM-01 moved on.'
        : 'Engineer requested a glare-free angle; HUM-01 captured a clear photo and moved on.'
    );
  }

  public acknowledgeEvent(eventId: string): void {
    const ev = this.events.find((e) => e.id === eventId);
    if (ev) ev.acknowledged = true;
  }

  public toggleEventTranslation(eventId: string): void {
    const ev = this.events.find((e) => e.id === eventId);
    if (ev) ev.forceStakeholder = !ev.forceStakeholder;
  }

  private logOperatorEvent(
    robotId: string,
    severity: MissionEvent['severity'],
    titleEng: string,
    titleStake: string
  ): void {
    const r = this.robots.find((rb) => rb.id === robotId) || this.robots[0];
    this.events.unshift({
      id: `evt-op-${this.tick}-${Math.round(this.rng() * 999)}`,
      tick: this.tick,
      timestamp: formatMissionClock(
        this.scenario.startHour24,
        this.scenario.startMinute,
        this.tick
      ),
      severity,
      robotId,
      level: r ? r.level : 0,
      cell: r ? { x: Math.round(r.pos.x), y: Math.round(r.pos.y) } : { x: 0, y: 0 },
      titleEngineer: titleEng,
      bodyEngineer: `Supervisory FAE command recorded in audit trail at tick ${this.tick}.`,
      titleStakeholder: titleStake,
      bodyStakeholder: 'Logged automatically in tonight’s site report for transparency.',
      scheduleImpact: 'Maintains verified oversight without halting fleet workflow.',
      suggestedActions: ['Acknowledge'],
      acknowledged: true,
    });
  }

  public getOverallCoveragePct(): number {
    if (this.goals.length === 0) return 0;
    const sum = this.goals.reduce((acc, g) => acc + g.coveragePct, 0);
    return Math.min(100, Math.round(sum / this.goals.length));
  }

  public cloneSnapshot(): SimulationSnapshot {
    return {
      tick: this.tick,
      clockTime: formatMissionClock(
        this.scenario.startHour24,
        this.scenario.startMinute,
        this.tick
      ),
      coveragePct: this.getOverallCoveragePct(),
      syncPending: this.syncPending,
      linkBanner: this.linkBanner,
      robots: this.robots.map((r) => ({
        ...r,
        pos: { ...r.pos },
        trail: r.trail.map((p) => ({ ...p })),
        sensors: r.sensors.map((s) => ({ ...s })),
        customWaypoint: r.customWaypoint ? { ...r.customWaypoint } : null,
      })),
      goals: this.goals.map((g) => ({ ...g })),
      events: this.events.map((e) => ({ ...e, cell: { ...e.cell } })),
      grids: this.grids.map((lvl) =>
        lvl.map((row) => row.map((cell) => ({ ...cell })))
      ),
      deviationsFlagged: this.deviationsFlagged,
      interventionsLogged: this.interventionsLogged,
    };
  }
}
