import React, { useEffect, useRef, useState } from 'react';
import {
  AudienceMode,
  MissionEvent,
  PlatformType,
  RobotState,
  ScenarioConfig,
  Severity,
  SimulationSnapshot,
  ThemeMode,
} from '../types';
import { DemoPanel } from './DemoPanel';
import {
  Play,
  Pause,
  RotateCcw,
  Navigation,
  Home,
  AlertOctagon,
  Check,
  Languages,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Layers,
  Shuffle,
  Cpu,
  FileWarning,
  X,
} from 'lucide-react';

interface MissionControlViewProps {
  scenario: ScenarioConfig;
  allScenarios: ScenarioConfig[];
  onSwitchScenario: (scenarioId: string) => void;
  snapshot: SimulationSnapshot;
  history: SimulationSnapshot[];
  isPlaying: boolean;
  onTogglePlay: () => void;
  simSpeed: 1 | 4 | 16;
  onChangeSpeed: (s: 1 | 4 | 16) => void;
  seed: number;
  onNewSeed: () => void;
  onRestartMission: () => void;
  audienceMode: AudienceMode;
  themeMode: ThemeMode;
  demoMode: boolean;
  selectedRobotId: string;
  onSelectRobot: (id: string) => void;
  onRerouteRobot: (robotId: string, level: number, cell: { x: number; y: number }) => void;
  onReturnToDock: (robotId?: string) => void;
  onManualNudge: (robotId: string, dx: number, dy: number) => void;
  onEnterManualOverride: (robotId: string) => void;
  onAckEvent: (eventId: string) => void;
  onToggleEventTranslation: (eventId: string) => void;
  onResolveHitl: (eventId: string, decision: 'confirmed' | 'retake') => void;
  onOpenIssueFromEvent: (event: MissionEvent, snapshotDataUrl?: string) => void;
  onOpenIssueFromRobot: (robot: RobotState, snapshotDataUrl?: string) => void;
  issueCount: number;
  onGenerateReport: () => void;
  decompTriggerKey: number;
}

function PlatformSvg({ platform }: { platform: PlatformType }) {
  if (platform === 'quadrotor') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="6" cy="6" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="18" cy="6" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="6" cy="18" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="18" cy="18" r="3.2" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8.5 8.5L15.5 15.5M15.5 8.5L8.5 15.5" stroke="currentColor" strokeWidth="1.6" />
        <rect x="10" y="10" width="4" height="4" rx="1" fill="currentColor" />
      </svg>
    );
  }
  if (platform === 'humanoid') {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.6" />
        <path
          d="M8.5 10.5H15.5V15.5H13.8V21H10.2V15.5H8.5V10.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="5" y="9" width="14" height="5" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 14V20M10 14V19M14 14V19M17 14V20" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="19" cy="7.5" r="1.5" fill="currentColor" />
    </svg>
  );
}

function severityStyle(sev: Severity): { color: string; symbol: string } {
  switch (sev) {
    case 'Critical':
      return { color: 'var(--wp-critical)', symbol: '■' };
    case 'Caution':
      return { color: 'var(--wp-caution)', symbol: '▲' };
    case 'Advisory':
      return { color: 'var(--wp-belief)', symbol: '◆' };
    default:
      return { color: 'var(--wp-nominal)', symbol: '●' };
  }
}

export const MissionControlView: React.FC<MissionControlViewProps> = ({
  scenario,
  allScenarios,
  onSwitchScenario,
  snapshot,
  history,
  isPlaying,
  onTogglePlay,
  simSpeed,
  onChangeSpeed,
  seed,
  onNewSeed,
  onRestartMission,
  audienceMode,
  themeMode,
  demoMode,
  selectedRobotId,
  onSelectRobot,
  onRerouteRobot,
  onReturnToDock,
  onManualNudge,
  onEnterManualOverride,
  onAckEvent,
  onToggleEventTranslation,
  onResolveHitl,
  onOpenIssueFromEvent,
  onOpenIssueFromRobot,
  issueCount,
  onGenerateReport,
  decompTriggerKey,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<number>(
    scenario.levels.length > 1 ? 1 : 0
  );
  const [layers, setLayers] = useState({
    belief: true,
    uncertainty: false,
    hazards: true,
    coverage: true,
    trails: true,
  });
  const [rerouteArmed, setRerouteArmed] = useState(false);
  const [manualPadOpen, setManualPadOpen] = useState(false);
  const [hoverCell, setHoverCell] = useState<{
    x: number;
    y: number;
    belief: string;
    confidence: number;
    tag?: string;
  } | null>(null);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [decompActive, setDecompActive] = useState(true);

  // Reset selected level when scenario changes
  useEffect(() => {
    setSelectedLevel(scenario.levels.length > 1 ? 1 : 0);
    setReplayIndex(null);
  }, [scenario.id, scenario.levels.length]);

  // Brief mission decomposition visual animation on entry or redeploy
  useEffect(() => {
    setDecompActive(true);
    const timer = window.setTimeout(() => setDecompActive(false), 4500);
    return () => window.clearTimeout(timer);
  }, [scenario.id, decompTriggerKey]);

  const activeSnap =
    replayIndex !== null && history[replayIndex]
      ? history[replayIndex]
      : snapshot;

  const selectedRobot =
    activeSnap.robots.find((r) => r.id === selectedRobotId) ||
    activeSnap.robots[0];

  const isStakeholderGlobal = demoMode || audienceMode === 'stakeholder';

  // Render Belief-Map Canvas at 60fps / whenever snapshot or layers change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 720;
    const height = 480;
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cols = scenario.gridCols;
    const rows = scenario.gridRows;
    const cw = width / cols;
    const ch = height / rows;
    const grid = activeSnap.grids[selectedLevel] || activeSnap.grids[0];
    if (!grid) return;

    const isDark = themeMode === 'night';
    ctx.fillStyle = isDark ? '#080B0E' : '#DCE3EA';
    ctx.fillRect(0, 0, width, height);

    // Draw cells
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const cell = grid[y][x];
        const px = x * cw;
        const py = y * ch;

        if (cell.belief === 'unknown') {
          ctx.fillStyle = isDark ? '#0E1419' : '#CBD5E1';
          ctx.fillRect(px, py, cw - 0.5, ch - 0.5);
          // subtle fog dot
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = isDark ? 'rgba(139,154,166,0.12)' : 'rgba(71,85,105,0.16)';
            ctx.fillRect(px + cw * 0.45, py + ch * 0.45, 2, 2);
          }
          continue;
        }

        // Base resolved floor
        ctx.fillStyle = isDark ? '#151D24' : '#F8FAFC';
        ctx.fillRect(px, py, cw, ch);

        if (layers.coverage && cell.visitedCount > 0) {
          ctx.fillStyle = isDark
            ? 'rgba(45, 212, 191, 0.08)'
            : 'rgba(15, 118, 110, 0.10)';
          ctx.fillRect(px, py, cw, ch);
        }

        if (layers.uncertainty) {
          const unc = 1 - cell.confidence;
          if (unc > 0.25) {
            ctx.fillStyle = isDark
              ? `rgba(255, 176, 32, ${Math.min(0.42, unc * 0.65)})`
              : `rgba(180, 83, 9, ${Math.min(0.35, unc * 0.55)})`;
          } else {
            ctx.fillStyle = isDark
              ? 'rgba(124, 140, 255, 0.14)'
              : 'rgba(79, 70, 229, 0.12)';
          }
          ctx.fillRect(px, py, cw, ch);
        } else if (layers.belief && cell.belief === 'free') {
          ctx.fillStyle = isDark
            ? `rgba(124, 140, 255, ${cell.confidence * 0.09})`
            : `rgba(79, 70, 229, ${cell.confidence * 0.08})`;
          ctx.fillRect(px, py, cw, ch);
        }

        // Structural elements
        if (cell.truth === 'wall') {
          ctx.fillStyle =
            cell.hazardTag === 'scaffold'
              ? isDark
                ? '#FFB020'
                : '#B45309'
              : isDark
                ? '#364550'
                : '#334155';
          ctx.fillRect(px, py, cw, ch);
        } else if (cell.truth === 'column') {
          ctx.fillStyle = isDark ? '#586A78' : '#1E293B';
          ctx.fillRect(px + 3, py + 3, cw - 6, ch - 6);
        } else if (cell.truth === 'stairs') {
          ctx.fillStyle = isDark ? 'rgba(124,140,255,0.22)' : 'rgba(79,70,229,0.2)';
          ctx.fillRect(px, py, cw, ch);
          ctx.strokeStyle = isDark ? '#7C8CFF' : '#4F46E5';
          ctx.lineWidth = 1;
          for (let s = 3; s < ch; s += 4) {
            ctx.beginPath();
            ctx.moveTo(px + 2, py + s);
            ctx.lineTo(px + cw - 2, py + s);
            ctx.stroke();
          }
        }

        // Hazards & BIM deviations
        if (layers.hazards && cell.hazardTag) {
          if (cell.hazardTag === 'wet') {
            ctx.fillStyle = isDark
              ? 'rgba(56, 189, 248, 0.34)'
              : 'rgba(2, 132, 199, 0.34)';
            ctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
          } else if (cell.hazardTag === 'wind') {
            ctx.strokeStyle = isDark ? '#FFB020' : '#B45309';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(px + 2, py + 2, cw - 4, ch - 4);
          } else if (cell.hazardTag === 'human') {
            ctx.fillStyle = isDark ? '#2DD4BF' : '#0F766E';
            ctx.beginPath();
            ctx.arc(px + cw / 2, py + ch / 2, cw * 0.35, 0, Math.PI * 2);
            ctx.fill();
          } else if (cell.hazardTag === 'bim-dev') {
            ctx.fillStyle = isDark ? '#FFB020' : '#B45309';
            ctx.beginPath();
            ctx.moveTo(px + cw / 2, py + 2);
            ctx.lineTo(px + cw - 2, py + ch / 2);
            ctx.lineTo(px + cw / 2, py + ch - 2);
            ctx.lineTo(px + 2, py + ch / 2);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Grid hairline
        ctx.strokeStyle = isDark
          ? 'rgba(34, 43, 49, 0.55)'
          : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(px, py, cw, ch);
      }
    }

    // Draw robot trails & active paths on selected level
    for (const robot of activeSnap.robots) {
      const isSelected = robot.id === selectedRobot?.id;
      const robotColor =
        robot.platform === 'quadruped'
          ? isDark
            ? '#2DD4BF'
            : '#0F766E'
          : robot.platform === 'quadrotor'
            ? isDark
              ? '#7C8CFF'
              : '#4F46E5'
            : isDark
              ? '#FFB020'
              : '#B45309';

      if (layers.trails) {
        const levelPts = robot.trail.filter((p) => p.level === selectedLevel);
        if (levelPts.length > 1) {
          ctx.beginPath();
          levelPts.forEach((pt, idx) => {
            const tx = (pt.x + 0.5) * cw;
            const ty = (pt.y + 0.5) * ch;
            if (idx === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          });
          ctx.strokeStyle = robotColor;
          ctx.globalAlpha = isSelected ? 0.9 : 0.45;
          ctx.lineWidth = isSelected ? 2.4 : 1.4;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      if (robot.level !== selectedLevel) continue;

      const rx = (robot.pos.x + 0.5) * cw;
      const ry = (robot.pos.y + 0.5) * ch;

      // Custom supervisory waypoint marker
      if (robot.customWaypoint) {
        const wx = (robot.customWaypoint.x + 0.5) * cw;
        const wy = (robot.customWaypoint.y + 0.5) * ch;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = robotColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(wx, wy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.beginPath();
        ctx.arc(wx, wy, 5, 0, Math.PI * 2);
        ctx.strokeStyle = robotColor;
        ctx.stroke();
      }

      // Sensor radius subtle ring for selected robot
      if (isSelected) {
        ctx.beginPath();
        ctx.arc(rx, ry, robot.sensorRadius * cw, 0, Math.PI * 2);
        ctx.strokeStyle = robotColor;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Robot marker
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(robot.heading);
      ctx.fillStyle = robotColor;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Label pill on canvas
      ctx.font = '600 10px "JetBrains Mono", monospace';
      const labelText = `${robot.id} ${Math.round(robot.battery)}%`;
      const tw = ctx.measureText(labelText).width;
      ctx.fillStyle = isDark ? 'rgba(11,15,18,0.88)' : 'rgba(255,255,255,0.92)';
      ctx.fillRect(rx + 10, ry - 15, tw + 8, 15);
      ctx.strokeStyle = robotColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(rx + 10, ry - 15, tw + 8, 15);
      ctx.fillStyle = isDark ? '#E6EDF3' : '#0F172A';
      ctx.fillText(labelText, rx + 14, ry - 4);
    }
  }, [activeSnap, selectedLevel, layers, themeMode, selectedRobot?.id, scenario.gridCols, scenario.gridRows]);

  const handleCanvasPointer = (
    e: React.MouseEvent<HTMLCanvasElement>,
    isClick: boolean
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    const cx = Math.max(
      0,
      Math.min(scenario.gridCols - 1, Math.floor(normX * scenario.gridCols))
    );
    const cy = Math.max(
      0,
      Math.min(scenario.gridRows - 1, Math.floor(normY * scenario.gridRows))
    );
    const cell = activeSnap.grids[selectedLevel]?.[cy]?.[cx];

    if (cell) {
      setHoverCell({
        x: cx,
        y: cy,
        belief: cell.belief,
        confidence: cell.confidence,
        tag: cell.hazardTag,
      });
    }

    if (isClick && rerouteArmed && selectedRobot) {
      onRerouteRobot(selectedRobot.id, selectedLevel, { x: cx, y: cy });
      setRerouteArmed(false);
    }
  };

  const captureThumbnail = (): string | undefined => {
    try {
      return canvasRef.current?.toDataURL('image/png');
    } catch {
      return undefined;
    }
  };

  const activeLevelObj =
    scenario.levels[selectedLevel] || scenario.levels[0];

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 px-4 py-4 sm:px-6">
      {/* Demo Mode KPI & Presenter Block (visible when Demo Mode active) */}
      {demoMode ? (
        <DemoPanel
          scenario={scenario}
          snapshot={activeSnap}
          issueCount={issueCount}
          onGenerateReport={onGenerateReport}
        />
      ) : null}

      {/* Top Mission Header + Multiagent Decomposition Banner */}
      <div className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wp-text-muted)]">
              <span className="font-mono font-semibold text-[var(--wp-nominal)]">
                {scenario.missionId}
              </span>
              <span aria-hidden="true">·</span>
              <span>{scenario.customer}</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.windowLabel}</span>
              {!demoMode ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">Seed {seed}</span>
                </>
              ) : null}
            </div>
            <h1 className="text-base font-semibold text-[var(--wp-text)] sm:text-lg">
              {scenario.missionName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!demoMode ? (
              <select
                aria-label="Select deployment scenario"
                value={scenario.id}
                onChange={(e) => onSwitchScenario(e.target.value)}
                className="min-h-[38px] rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--wp-text)]"
              >
                {allScenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.cityState} — {s.siteName}
                  </option>
                ))}
              </select>
            ) : null}

            <button
              type="button"
              onClick={onRestartMission}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel-2)] px-3 py-1.5 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Re-Decompose & Run</span>
            </button>

            {!demoMode ? (
              <button
                type="button"
                onClick={onGenerateReport}
                className="min-h-[38px] rounded-md bg-[var(--wp-nominal)] px-3.5 py-1.5 text-xs font-semibold text-[#081014] hover:opacity-90 whitespace-nowrap"
              >
                Generate Field Report
              </button>
            ) : null}
          </div>
        </div>

        {/* Multiagent Decomposition Visualization */}
        <div
          data-tour="mission-decomposition"
          className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[var(--wp-border)] pt-3 md:grid-cols-3"
        >
          {activeSnap.robots.map((robot, idx) => (
            <div
              key={robot.id}
              onClick={() => {
                onSelectRobot(robot.id);
                setSelectedLevel(robot.level);
              }}
              className={`cursor-pointer rounded-md border px-3 py-2 transition-all duration-300 ${
                decompActive
                  ? 'border-[var(--wp-belief)] bg-[var(--wp-belief-bg)] translate-y-0 opacity-100'
                  : 'border-[var(--wp-border)] bg-[var(--wp-bg)]'
              }`}
              style={{
                transitionDelay: decompActive ? `${idx * 120}ms` : '0ms',
              }}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[var(--wp-text)]">
                  {robot.id} ← {robot.assignedTaskTitle}
                </span>
                <span className="font-mono text-[11px] text-[var(--wp-belief)]">
                  L{robot.level + 1}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-[var(--wp-text-muted)]">
                {robot.assignedTaskRationale}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Main 3-Column Operations Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT RAIL: FLEET */}
        <aside
          aria-label="Fleet status"
          className="space-y-3 lg:col-span-3"
        >
          <div className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-3">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-semibold tracking-wider uppercase text-[var(--wp-text-muted)]">
                Active Fleet ({activeSnap.robots.length})
              </h2>
              <span className="font-mono text-[11px] text-[var(--wp-nominal)]">
                Multiagent FFM
              </span>
            </div>

            <div className="space-y-2.5">
              {activeSnap.robots.map((robot) => {
                const isSel = robot.id === selectedRobot?.id;
                const stateColor =
                  robot.state === 'Exploring'
                    ? 'var(--wp-nominal)'
                    : robot.state === 'Holding' || robot.state === 'Manual'
                      ? 'var(--wp-caution)'
                      : 'var(--wp-text-muted)';

                return (
                  <button
                    key={robot.id}
                    type="button"
                    onClick={() => {
                      onSelectRobot(robot.id);
                      setSelectedLevel(robot.level);
                    }}
                    className={`w-full rounded-md border p-3 text-left transition-colors ${
                      isSel
                        ? 'border-[var(--wp-nominal)] bg-[var(--wp-panel-2)]'
                        : 'border-[var(--wp-border)] bg-[var(--wp-bg)] hover:border-[var(--wp-text-muted)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[var(--wp-text)]">
                        <PlatformSvg platform={robot.platform} />
                        <span className="font-mono text-sm font-semibold">
                          {robot.id}
                        </span>
                      </div>
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: stateColor }}
                      >
                        {robot.state}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--wp-text-muted)]">
                      <span>{robot.modelLabel.split('·')[0].trim()}</span>
                      <span className="font-mono">
                        {robot.link} · L{robot.level + 1}
                      </span>
                    </div>

                    {/* Battery + Risk bars */}
                    <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex justify-between font-mono text-[11px] text-[var(--wp-text-muted)]">
                          <span>Batt</span>
                          <span
                            className={
                              robot.battery < 25
                                ? 'text-[var(--wp-caution)] font-semibold'
                                : 'text-[var(--wp-text)]'
                            }
                          >
                            {Math.round(robot.battery)}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--wp-border)]">
                          <div
                            className="h-full"
                            style={{
                              width: `${Math.round(robot.battery)}%`,
                              backgroundColor:
                                robot.battery < 25
                                  ? 'var(--wp-caution)'
                                  : 'var(--wp-nominal)',
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between font-mono text-[11px] text-[var(--wp-text-muted)]">
                          <span>Risk</span>
                          <span
                            className={
                              robot.riskLevel > 50
                                ? 'text-[var(--wp-caution)] font-semibold'
                                : 'text-[var(--wp-text)]'
                            }
                          >
                            {robot.riskLevel}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[var(--wp-border)]">
                          <div
                            className="h-full"
                            style={{
                              width: `${robot.riskLevel}%`,
                              backgroundColor:
                                robot.riskLevel > 55
                                  ? 'var(--wp-critical)'
                                  : robot.riskLevel > 35
                                    ? 'var(--wp-caution)'
                                    : 'var(--wp-belief)',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Robot Telemetry Inspector (hidden in Demo Mode to keep UI calm) */}
          {selectedRobot && !demoMode ? (
            <div className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-3">
              <div className="mb-2 flex items-center justify-between border-b border-[var(--wp-border)] pb-2">
                <div>
                  <div className="font-mono text-xs font-semibold text-[var(--wp-text)]">
                    {selectedRobot.id} · fw {selectedRobot.firmware}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--wp-text-muted)]">
                    SN {selectedRobot.serial} · μ={selectedRobot.tractionEstimate.toFixed(2)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenIssueFromRobot(selectedRobot, captureThumbnail())
                  }
                  className="inline-flex min-h-[30px] items-center gap-1 rounded border border-[var(--wp-border)] px-2 py-1 text-[11px] font-medium text-[var(--wp-text)] hover:border-[var(--wp-caution)]"
                >
                  <FileWarning className="h-3 w-3" aria-hidden="true" />
                  <span>Log Issue</span>
                </button>
              </div>

              <div className="mb-2.5 text-[11px] text-[var(--wp-text-muted)]">
                <span className="font-medium text-[var(--wp-text)]">Last cmd:</span>{' '}
                {selectedRobot.lastCommand}
              </div>

              <div className="space-y-1.5">
                {selectedRobot.sensors.map((sensor) => (
                  <div
                    key={sensor.id}
                    className="flex items-center justify-between rounded bg-[var(--wp-bg)] px-2 py-1.5 text-[11px]"
                  >
                    <span className="text-[var(--wp-text-muted)]">
                      {sensor.type}
                    </span>
                    <span
                      className="font-mono font-medium"
                      style={{
                        color:
                          sensor.status === 'nominal'
                            ? 'var(--wp-nominal)'
                            : sensor.status === 'caution'
                              ? 'var(--wp-caution)'
                              : 'var(--wp-critical)',
                      }}
                    >
                      {sensor.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </aside>

        {/* CENTER: SITE VIEW BELIEF-MAP CANVAS & SUPERVISORY CONTROLS */}
        <section
          aria-label="Live Site Belief Map"
          className="flex flex-col rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-3 lg:col-span-6"
        >
          {/* Level Switcher & Layer Toggles */}
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-0.5">
              {scenario.levels.map((lvl, idx) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevel(idx)}
                  className={`min-h-[32px] rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    selectedLevel === idx
                      ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                      : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                  }`}
                >
                  {lvl.shortName}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-[var(--wp-text-muted)]" aria-hidden="true" />
              {(
                [
                  ['belief', 'Belief Map'],
                  ['uncertainty', 'Uncertainty'],
                  ['hazards', 'Hazards'],
                  ['coverage', 'Coverage'],
                  ['trails', 'Trails'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setLayers((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`min-h-[30px] rounded border px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    layers[key]
                      ? 'border-[var(--wp-belief)] bg-[var(--wp-belief-bg)] text-[var(--wp-text)]'
                      : 'border-[var(--wp-border)] text-[var(--wp-text-muted)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Canvas Container */}
          <div className="relative overflow-hidden rounded-md border border-[var(--wp-border)] bg-[var(--wp-canvas-bg)]">
            <canvas
              ref={canvasRef}
              onMouseMove={(e) => handleCanvasPointer(e, false)}
              onClick={(e) => handleCanvasPointer(e, true)}
              onMouseLeave={() => setHoverCell(null)}
              className={`block h-auto w-full ${
                rerouteArmed ? 'cursor-crosshair' : 'cursor-default'
              }`}
            />

            {/* Top-left Level HUD */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 rounded border border-[var(--wp-border)] bg-[var(--wp-panel)]/90 px-2.5 py-1 text-[11px]">
              <span className="font-semibold text-[var(--wp-text)]">
                {activeLevelObj.name}
              </span>{' '}
              <span className="font-mono text-[var(--wp-text-muted)]">
                {activeLevelObj.elevationLabel}
              </span>
            </div>

            {/* Top-right Reroute prompt */}
            {rerouteArmed ? (
              <div className="absolute top-2.5 right-2.5 flex items-center gap-2 rounded border border-[var(--wp-nominal)] bg-[var(--wp-panel)] px-3 py-1.5 text-xs text-[var(--wp-nominal)]">
                <span>Click map cell to route {selectedRobot?.id}</span>
                <button
                  type="button"
                  onClick={() => setRerouteArmed(false)}
                  className="text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : null}

            {/* Bottom-left Coordinate Probe HUD */}
            <div className="pointer-events-none absolute bottom-2.5 left-2.5 rounded border border-[var(--wp-border)] bg-[var(--wp-panel)]/90 px-2.5 py-1 font-mono text-[11px] text-[var(--wp-text-muted)]">
              {hoverCell
                ? `Cell (${hoverCell.x}, ${hoverCell.y}) · ${hoverCell.belief} · Conf ${hoverCell.confidence.toFixed(2)}${hoverCell.tag ? ` · ${hoverCell.tag}` : ''}`
                : 'Hover map to inspect belief-grid confidence'}
            </div>
          </div>

          {/* Map Legend */}
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--wp-text-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span>■ Unknown Fog</span>
              <span className="text-[var(--wp-belief)]">■ Resolved Belief</span>
              <span className="text-[var(--wp-caution)]">◆ BIM Deviation / Scaffold</span>
              <span className="text-sky-400">■ Wet Slab Hazard</span>
            </div>
            <span className="font-mono">1.2 m/cell · 10 Hz tick</span>
          </div>

          {/* Supervisory Operator Control Strip */}
          {!demoMode ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--wp-border)] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel-2)] px-3 py-1.5 text-xs font-semibold text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-[var(--wp-caution)]" aria-hidden="true" />
                      <span>Hold / Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-[var(--wp-nominal)]" aria-hidden="true" />
                      <span>Resume</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setRerouteArmed((v) => !v)}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                    rerouteArmed
                      ? 'border-[var(--wp-nominal)] bg-[var(--wp-nominal)] text-[#081014]'
                      : 'border-[var(--wp-border)] bg-[var(--wp-bg)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]'
                  }`}
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reroute {selectedRobot?.id}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onReturnToDock(selectedRobot?.id)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-1.5 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-caution)]"
                >
                  <Home className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Return to Dock</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !manualPadOpen;
                  setManualPadOpen(next);
                  if (next && selectedRobot) {
                    onEnterManualOverride(selectedRobot.id);
                  }
                }}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold ${
                  manualPadOpen
                    ? 'border-[var(--wp-critical)] bg-[var(--wp-critical-bg)] text-[var(--wp-critical)]'
                    : 'border-[var(--wp-border)] bg-[var(--wp-bg)] text-[var(--wp-caution)] hover:border-[var(--wp-caution)]'
                }`}
              >
                <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Manual Override</span>
              </button>
            </div>
          ) : null}

          {/* Guarded Manual Teleop Pad */}
          {manualPadOpen && selectedRobot && !demoMode ? (
            <div className="mt-3 rounded-md border border-[var(--wp-critical)] bg-[var(--wp-critical-bg)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs">
                  <span className="font-semibold text-[var(--wp-critical)]">
                    Manual Override Active ({selectedRobot.id})
                  </span>
                  <span className="ml-2 text-[var(--wp-text)]">
                    Low-level collision guard remains armed. All manual nudges are logged to the Field Report.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setManualPadOpen(false)}
                  className="rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2.5 py-1 text-xs font-medium text-[var(--wp-text)]"
                >
                  Release Control
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onManualNudge(selectedRobot.id, -1, 0)}
                  aria-label="Nudge West"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onManualNudge(selectedRobot.id, 0, -1)}
                  aria-label="Nudge North"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onManualNudge(selectedRobot.id, 0, 1)}
                  aria-label="Nudge South"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onManualNudge(selectedRobot.id, 1, 0)}
                  aria-label="Nudge East"
                  className="inline-flex h-10 w-10 items-center justify-center rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
                <span className="ml-2 font-mono text-xs text-[var(--wp-text)]">
                  Pos ({selectedRobot.pos.x.toFixed(1)}, {selectedRobot.pos.y.toFixed(1)})
                </span>
              </div>
            </div>
          ) : null}
        </section>

        {/* RIGHT RAIL: LIVE EVENT FEED WITH TRANSLATION & ISSUE CAPTURE */}
        <aside
          aria-label="Mission event feed"
          data-tour="event-feed"
          className="flex flex-col rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-3 lg:col-span-3"
        >
          <div className="mb-2.5 flex items-center justify-between border-b border-[var(--wp-border)] pb-2">
            <h2 className="text-xs font-semibold tracking-wider uppercase text-[var(--wp-text-muted)]">
              Operations Feed ({activeSnap.events.length})
            </h2>
            <span className="font-mono text-[11px] text-[var(--wp-text-muted)]">
              {isStakeholderGlobal ? 'Stakeholder Voice' : 'Engineer Voice'}
            </span>
          </div>

          <div className="max-h-[560px] flex-1 space-y-2.5 overflow-y-auto pr-1">
            {activeSnap.events.map((ev) => {
              const sev = severityStyle(ev.severity);
              const useStakeholder = ev.forceStakeholder
                ? !isStakeholderGlobal
                : isStakeholderGlobal;
              const isHitl =
                ev.suggestedActions.includes('Confirm Reading') &&
                ev.hitlResolved === null;

              return (
                <article
                  key={ev.id}
                  className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-mono font-semibold"
                        style={{ color: sev.color }}
                      >
                        {sev.symbol} {ev.severity}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-[var(--wp-text)]">
                        {ev.robotId}
                      </span>
                    </div>
                    <span className="font-mono text-[var(--wp-text-muted)]">
                      {ev.timestamp}
                    </span>
                  </div>

                  <h3 className="mt-1.5 text-xs font-semibold leading-snug text-[var(--wp-text)]">
                    {useStakeholder ? ev.titleStakeholder : ev.titleEngineer}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-[var(--wp-text-muted)]">
                    {useStakeholder ? ev.bodyStakeholder : ev.bodyEngineer}
                  </p>

                  {useStakeholder ? (
                    <div className="mt-1.5 rounded bg-[var(--wp-panel)] px-2 py-1 text-[11px] text-[var(--wp-nominal)]">
                      Schedule impact: {ev.scheduleImpact}
                    </div>
                  ) : null}

                  {/* Human-in-the-loop confirmation controls */}
                  {isHitl ? (
                    <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[var(--wp-border)] pt-2">
                      <button
                        type="button"
                        onClick={() => onResolveHitl(ev.id, 'confirmed')}
                        className="min-h-[32px] flex-1 rounded bg-[var(--wp-nominal)] px-2 py-1 text-[11px] font-semibold text-[#081014]"
                      >
                        Confirm Reading
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveHitl(ev.id, 'retake')}
                        className="min-h-[32px] flex-1 rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2 py-1 text-[11px] font-medium text-[var(--wp-text)]"
                      >
                        Retake Scan
                      </button>
                    </div>
                  ) : null}

                  {ev.hitlResolved ? (
                    <div className="mt-1.5 font-mono text-[11px] text-[var(--wp-nominal)]">
                      ✓ HITL resolved ({ev.hitlResolved})
                    </div>
                  ) : null}

                  {/* Per-event translation + Acknowledge + Open Issue */}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--wp-border)] pt-2">
                    <button
                      type="button"
                      onClick={() => onToggleEventTranslation(ev.id)}
                      title="Toggle Engineer / Stakeholder phrasing for this event"
                      className="inline-flex min-h-[28px] items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-[var(--wp-text-muted)] hover:bg-[var(--wp-panel)] hover:text-[var(--wp-text)]"
                    >
                      <Languages className="h-3 w-3" aria-hidden="true" />
                      <span>{useStakeholder ? 'Tech' : 'Plain'}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      {!ev.acknowledged ? (
                        <button
                          type="button"
                          onClick={() => onAckEvent(ev.id)}
                          className="inline-flex min-h-[28px] items-center gap-1 rounded border border-[var(--wp-border)] px-2 py-0.5 text-[11px] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                          <span>Ack</span>
                        </button>
                      ) : null}

                      <button
                        type="button"
                        data-tour="open-issue-btn"
                        onClick={() =>
                          onOpenIssueFromEvent(ev, captureThumbnail())
                        }
                        className="min-h-[28px] rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2 py-0.5 text-[11px] font-medium text-[var(--wp-text)] hover:border-[var(--wp-caution)]"
                      >
                        Open Issue
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </aside>
      </div>

      {/* BOTTOM: MISSION GOALS TIMELINE, SPEED, & REPLAY SCRUBBER */}
      <section
        aria-label="Mission timeline and replay"
        className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {activeSnap.goals.map((goal) => (
            <div
              key={goal.id}
              className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold text-[var(--wp-nominal)]">
                  {goal.assignedRobotId}
                </span>
                <span className="font-mono text-[11px] text-[var(--wp-text-muted)]">
                  {goal.status} · ETA {goal.etaMinutes}m
                </span>
              </div>
              <div className="mt-1 text-xs font-medium text-[var(--wp-text)]">
                {isStakeholderGlobal
                  ? goal.labelStakeholder
                  : goal.labelEngineer}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--wp-border)]">
                  <div
                    className="h-full bg-[var(--wp-nominal)]"
                    style={{ width: `${goal.coveragePct}%` }}
                  />
                </div>
                <span className="font-mono text-xs font-semibold text-[var(--wp-text)]">
                  {goal.coveragePct}%
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Speed, Seed, and Replay Scrubber Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--wp-border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--wp-text-muted)]">
              Sim Speed
            </span>
            <div className="inline-flex rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-0.5">
              {([1, 4, 16] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    setReplayIndex(null);
                    onChangeSpeed(spd);
                  }}
                  className={`min-h-[30px] rounded px-2.5 py-1 font-mono text-xs font-medium ${
                    simSpeed === spd && replayIndex === null
                      ? 'bg-[var(--wp-nominal)] text-[#081014]'
                      : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>

            {!demoMode ? (
              <button
                type="button"
                onClick={onNewSeed}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-2.5 py-1 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Seed</span>
              </button>
            ) : null}
          </div>

          {/* Replay Scrubber */}
          <div className="flex min-w-[260px] flex-1 items-center gap-3 max-w-xl">
            <span className="inline-flex items-center gap-1 font-mono text-xs text-[var(--wp-text-muted)] whitespace-nowrap">
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              {replayIndex !== null ? 'Replay' : 'Live'}
            </span>
            <input
              type="range"
              aria-label="Mission replay scrubber"
              min={0}
              max={Math.max(0, history.length - 1)}
              value={
                replayIndex !== null ? replayIndex : Math.max(0, history.length - 1)
              }
              onChange={(e) => {
                const idx = Number(e.target.value);
                if (idx >= history.length - 1) setReplayIndex(null);
                else setReplayIndex(idx);
              }}
              className="w-full accent-[var(--wp-nominal)]"
            />
            {replayIndex !== null ? (
              <button
                type="button"
                onClick={() => setReplayIndex(null)}
                className="rounded border border-[var(--wp-nominal)] px-2 py-1 font-mono text-[11px] font-semibold text-[var(--wp-nominal)] whitespace-nowrap"
              >
                Return Live
              </button>
            ) : (
              <span className="font-mono text-xs text-[var(--wp-text)] whitespace-nowrap">
                {activeSnap.coveragePct}% cov
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
