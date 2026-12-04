export type ScreenId =
  | 'deployments'
  | 'readiness'
  | 'mission'
  | 'issues'
  | 'triage';

export type AudienceMode = 'engineer' | 'stakeholder';
export type ThemeMode = 'night' | 'sunlight';

export type PlatformType = 'quadruped' | 'quadrotor' | 'humanoid';

export type AutonomyState =
  | 'Idle'
  | 'Planning'
  | 'Exploring'
  | 'Holding'
  | 'Recovering'
  | 'Docked'
  | 'Manual';

export type LinkState = 'On-Edge' | 'Mesh 5GHz' | 'Buffered';

export type Severity = 'Info' | 'Advisory' | 'Caution' | 'Critical';

export type CellTruth = 'free' | 'wall' | 'column' | 'stairs' | 'hazard' | 'deviation';
export type CellBeliefState = 'unknown' | 'free' | 'occupied' | 'uncertain';

export interface SensorReading {
  id: string;
  type: 'LiDAR' | 'Camera' | 'Radar' | 'IMU' | 'Edge Compute' | 'Battery' | 'Motors';
  label: string;
  status: 'nominal' | 'caution' | 'critical';
  value: string;
  numericValue: number;
  unit: string;
  detail: string;
}

export interface RobotConfig {
  id: string;
  name: string;
  platform: PlatformType;
  modelLabel: string;
  serial: string;
  firmware: string;
  initialLevel: number;
  startPos: { x: number; y: number };
  waypointsByLevel: Record<number, Array<{ x: number; y: number }>>;
  sensorRadius: number;
  baseSpeed: number; // cells per second
  drainRate: number; // % per sim-minute
  assignedTaskTitle: string;
  assignedTaskRationale: string;
  sensors: SensorReading[];
}

export interface RobotState extends RobotConfig {
  level: number;
  pos: { x: number; y: number };
  heading: number; // radians
  battery: number;
  state: AutonomyState;
  link: LinkState;
  riskLevel: number; // 0..100
  speedFactor: number;
  lastCommand: string;
  waypointIndex: number;
  customWaypoint: { x: number; y: number } | null;
  trail: Array<{ x: number; y: number; level: number }>;
  uptimeSeconds: number;
  activeSeconds: number;
  tractionEstimate: number;
  replanCount: number;
  hitlPending: boolean;
}

export interface MissionGoal {
  id: string;
  labelEngineer: string;
  labelStakeholder: string;
  assignedRobotId: string;
  level: number;
  targetCells: number;
  rationale: string;
}

export interface MissionGoalProgress extends MissionGoal {
  status: 'Queued' | 'Active' | 'Complete' | 'Reassigned';
  coveragePct: number;
  etaMinutes: number;
}

export interface ScriptedEventSpec {
  id: string;
  triggerTick: number; // 10Hz ticks
  severity: Severity;
  robotId: string;
  level: number;
  cell: { x: number; y: number };
  titleEngineer: string;
  bodyEngineer: string;
  titleStakeholder: string;
  bodyStakeholder: string;
  scheduleImpact: string;
  suggestedActions: string[];
  effect:
    | 'wet_slab'
    | 'scaffold_obstacle'
    | 'comms_dip'
    | 'comms_recover'
    | 'wind_gust'
    | 'worker_yield'
    | 'hum_panel_hitl'
    | 'aero_low_battery';
}

export interface MissionEvent {
  id: string;
  tick: number;
  timestamp: string; // HH:MM:SS local 24h
  severity: Severity;
  robotId: string;
  level: number;
  cell: { x: number; y: number };
  titleEngineer: string;
  bodyEngineer: string;
  titleStakeholder: string;
  bodyStakeholder: string;
  scheduleImpact: string;
  suggestedActions: string[];
  acknowledged: boolean;
  hitlResolved?: 'confirmed' | 'retake' | null;
  forceStakeholder?: boolean;
}

export interface BeliefCell {
  truth: CellTruth;
  belief: CellBeliefState;
  confidence: number; // 0..1
  hazardTag?: 'wet' | 'wind' | 'human' | 'scaffold' | 'bim-dev';
  visitedCount: number;
}

export interface LevelBlueprint {
  id: number;
  name: string;
  shortName: string;
  elevationLabel: string;
  walls: Array<[number, number, number, number]>; // [x, y, w, h]
  columns: Array<[number, number]>;
  stairs: Array<[number, number, number, number]>;
  deviations: Array<{ x: number; y: number; label: string }>;
}

export interface ScenarioConfig {
  id: string;
  siteId: string;
  missionId: string;
  missionName: string;
  missionDescription: string;
  customer: string;
  siteName: string;
  cityState: string;
  windowLabel: string;
  startHour24: number;
  startMinute: number;
  gridCols: number;
  gridRows: number;
  levels: LevelBlueprint[];
  robots: RobotConfig[];
  goals: MissionGoal[];
  events: ScriptedEventSpec[];
  manualBaselineMinutes: number;
  presenterNotesByPhase: Array<{
    minProgress: number;
    heading: string;
    talkingPoints: string[];
  }>;
}

export type IssueStatus =
  | 'New'
  | 'Triaged'
  | 'In Engineering'
  | 'Fix Ready'
  | 'Verified in Field';

export interface FieldIssue {
  id: string;
  eventId?: string;
  createdAt: string;
  siteId: string;
  siteName: string;
  title: string;
  severity: Severity;
  robotId: string;
  firmware: string;
  cell: { x: number; y: number };
  levelName: string;
  status: IssueStatus;
  owner: string;
  ageLabel: string;
  repro: string;
  clientImpact: string;
  workaround: string;
  clientFeedback: string;
  telemetrySnapshot: string;
  snapshotDataUrl?: string;
  verificationNote?: string;
}

export type DeploymentStatus = 'On-site' | 'Travel' | 'Planning' | 'Complete';

export interface DeploymentSite {
  id: string;
  scenarioId?: string;
  customer: string;
  siteName: string;
  vertical: 'Construction' | 'Energy' | 'Underground' | 'Logistics' | 'Mining';
  city: string;
  state: string;
  coordinates: { x: number; y: number }; // 0..1000 x 0..560 SVG coords
  status: DeploymentStatus;
  readiness: number;
  fleet: string[];
  nextMilestone: string;
  window: string;
  siteTraits: {
    hasStairs: boolean;
    gpsDenied: boolean;
    overheadExposure: boolean;
    longDwellPanelChecks: boolean;
  };
  contactName: string;
  contactRole: string;
  remoteEng: string;
}

export interface ReadinessItem {
  id: string;
  category:
    | 'Site Access'
    | 'Connectivity & Compute'
    | 'Calibration'
    | 'Authorization'
    | 'Equipment Manifest'
    | 'Travel Packet';
  label: string;
  detail: string;
  checked: boolean;
  meta?: string;
}

export interface DiagnosticResultRecord {
  id: string;
  scriptId: string;
  title: string;
  timestamp: string;
  summary: string;
  outputLines: string[];
}

export interface SimulationSnapshot {
  tick: number;
  clockTime: string;
  coveragePct: number;
  syncPending: boolean;
  linkBanner: string;
  robots: RobotState[];
  goals: MissionGoalProgress[];
  events: MissionEvent[];
  grids: BeliefCell[][][]; // [levelIndex][y][x]
  deviationsFlagged: number;
  interventionsLogged: number;
}
