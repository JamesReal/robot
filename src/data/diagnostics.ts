import { FieldIssue } from '../types';

export interface RunbookNode {
  id: string;
  question: string;
  yesNext?: string;
  noNext?: string;
  yesOutcome?: {
    rankedCauses: Array<{ cause: string; probability: string; subsystem: string }>;
    action: string;
  };
  noOutcome?: {
    rankedCauses: Array<{ cause: string; probability: string; subsystem: string }>;
    action: string;
  };
}

export interface TriageSymptom {
  id: string;
  label: string;
  robotId: string;
  anomalousSensorType: 'LiDAR' | 'Camera' | 'Radar' | 'IMU' | 'Edge Compute' | 'Battery' | 'Motors';
  anomalySummary: string;
  anomalyReading: string;
  startNodeId: string;
  nodes: Record<string, RunbookNode>;
}

export const TRIAGE_SYMPTOMS: TriageSymptom[] = [
  {
    id: 'not-localizing',
    label: 'Robot not localizing',
    robotId: 'SPOT-07',
    anomalousSensorType: 'IMU',
    anomalySummary: 'IMU yaw bias elevated (0.041 rad/hr) · Feature match rate 58%',
    anomalyReading: '0.041 rad/hr',
    startNodeId: 'loc-1',
    nodes: {
      'loc-1': {
        id: 'loc-1',
        question: 'Is LiDAR point-cloud return rate >= 15 Hz in the sensor panel?',
        yesNext: 'loc-2',
        noOutcome: {
          rankedCauses: [
            { cause: 'Concrete dust / condensation on Ouster dome', probability: '68%', subsystem: 'LiDAR' },
            { cause: 'M12 Ethernet harness seated loosely after transit', probability: '24%', subsystem: 'Edge Compute' },
            { cause: 'PTP time sync drift > 5 ms', probability: '8%', subsystem: 'IMU' },
          ],
          action:
            'Wipe Ouster glass with microfiber + lens solution, verify M12 lock ring click, and re-run `detect_imu_drift.py` to confirm PTP lock.',
        },
      },
      'loc-2': {
        id: 'loc-2',
        question: 'Is the robot inside a featureless corridor (smooth drywall > 18 m)?',
        yesOutcome: {
          rankedCauses: [
            { cause: 'Geometric degeneracy along uniform corridor axis', probability: '72%', subsystem: 'LiDAR' },
            { cause: 'IMU gyro bias uncompensated after thermal swing', probability: '21%', subsystem: 'IMU' },
            { cause: 'Wheel/foot odometry slip on fine dust', probability: '7%', subsystem: 'Motors' },
          ],
          action:
            'Verify stereo camera illumination LEDs are ON so visual-inertial features anchor longitudinal motion; run 8-second stationary IMU bias tare.',
        },
        noOutcome: {
          rankedCauses: [
            { cause: 'Stale IMU thermal bias (9 °C delta from staging area)', probability: '64%', subsystem: 'IMU' },
            { cause: 'Extrinsic mount shift after transport bump', probability: '26%', subsystem: 'LiDAR' },
            { cause: 'Compute thread starvation on Orin AGX', probability: '10%', subsystem: 'Edge Compute' },
          ],
          action:
            'Hold robot stationary for 10 s to trigger zero-velocity IMU recalibration; if residual > 0.015 rad/hr, inspect sensor mast bolts and log FLD ticket.',
        },
      },
    },
  },
  {
    id: 'drone-video-lag',
    label: 'Drone video lag',
    robotId: 'AERO-03',
    anomalousSensorType: 'Edge Compute',
    anomalySummary: 'RF link MCS-1 fallback (-84 dBm) · Encoder queue depth 14 frames',
    anomalyReading: '78% load · 64 °C',
    startNodeId: 'vid-1',
    nodes: {
      'vid-1': {
        id: 'vid-1',
        question: 'Is AERO-03 currently behind steel penthouse cladding or elevator core?',
        yesOutcome: {
          rankedCauses: [
            { cause: '5 GHz multipath attenuation around steel penthouse', probability: '81%', subsystem: 'Edge Compute' },
            { cause: 'Bitrate auto-ramp stuck at 18 Mbps', probability: '14%', subsystem: 'Camera' },
            { cause: 'Antenna diversity polarization mismatch', probability: '5%', subsystem: 'Radar' },
          ],
          action:
            'Normal RF shadow behavior. Confirm On-Edge autonomy remains active (zero flight impact), step 4 m clear of parapet shadow, or throttle preview stream to 720p.',
        },
        noNext: 'vid-2',
      },
      'vid-2': {
        id: 'vid-2',
        question: 'Are Edge Compute thermals above 62 °C?',
        yesOutcome: {
          rankedCauses: [
            { cause: 'H.265 hardware encoder throttling under ambient heat', probability: '66%', subsystem: 'Edge Compute' },
            { cause: 'Blocked cooling duct on airframe belly', probability: '25%', subsystem: 'Motors' },
            { cause: 'Dual-stream raw + preview recording contention', probability: '9%', subsystem: 'Camera' },
          ],
          action:
            'Lower preview telemetry framerate to 10 fps (full-res stills still write to onboard NVMe), inspect intake vent after RTH.',
        },
        noOutcome: {
          rankedCauses: [
            { cause: '2.4/5 GHz channel interference from site crane telemetry', probability: '71%', subsystem: 'Edge Compute' },
            { cause: 'Ground station patch antenna aimed below parapet', probability: '29%', subsystem: 'Radar' },
          ],
          action:
            'Run `check_sync_gaps.py` and switch ground mesh AP to DFS channel 149.',
        },
      },
    },
  },
  {
    id: 'quadruped-stairs',
    label: 'Quadruped refuses stairs',
    robotId: 'SPOT-07',
    anomalousSensorType: 'Camera',
    anomalySummary: 'Front-down stereo disparity dropout on wet galvanized nosing',
    anomalyReading: '21 fps · Glare',
    startNodeId: 'str-1',
    nodes: {
      'str-1': {
        id: 'str-1',
        question: 'Are the stair treads bare galvanized steel, wet, or open-grate?',
        yesOutcome: {
          rankedCauses: [
            { cause: 'Specular glare / open-grate missing depth returns on Dynamics layer', probability: '74%', subsystem: 'Camera' },
            { cause: 'Estimated tread traction below 0.38 climb safety threshold', probability: '21%', subsystem: 'Motors' },
            { cause: 'Step-riser height > 21 cm non-standard temp stair', probability: '5%', subsystem: 'LiDAR' },
          ],
          action:
            'Enable Dynamics high-friction tread profile only if treads are solid and dry; for open-grate or wet steel stairs, keep safety hold and route via cargo ramp or reassign upper floor.',
        },
        noOutcome: {
          rankedCauses: [
            { cause: 'Temporary handrail / rebar protrusion in stairwell envelope', probability: '62%', subsystem: 'LiDAR' },
            { cause: 'Front stereo lens smeared with drywall dust', probability: '28%', subsystem: 'Camera' },
            { cause: 'Hip/knee actuator thermal derate', probability: '10%', subsystem: 'Motors' },
          ],
          action:
            'Inspect stairwell clearance visually, wipe front-lower stereo windows, and re-command stair traversal via supervisory Reroute.',
        },
      },
    },
  },
  {
    id: 'humanoid-stops',
    label: 'Humanoid stops mid-task',
    robotId: 'HUM-01',
    anomalousSensorType: 'Motors',
    anomalySummary: 'Wrist OCR conf 0.61 + Right knee torque ripple 41 Nm',
    anomalyReading: '53 °C · 41 Nm',
    startNodeId: 'hum-1',
    nodes: {
      'hum-1': {
        id: 'hum-1',
        question: 'Did HUM-01 halt directly in front of an inspection target (panel/gauge)?',
        yesOutcome: {
          rankedCauses: [
            { cause: 'HITL confidence gate triggered (<0.70 OCR threshold from glare)', probability: '79%', subsystem: 'Camera' },
            { cause: 'Dynamic keep-out boundary around open cabinet door', probability: '15%', subsystem: 'LiDAR' },
            { cause: 'Arm IK singularity near cabinet edge', probability: '6%', subsystem: 'Motors' },
          ],
          action:
            'Inspect live frame in Mission Control and click Confirm Reading or Retake Scan (offsets camera angle 12° to clear glare).',
        },
        noOutcome: {
          rankedCauses: [
            { cause: 'Uneven cable ramp triggered Dynamics balance recovery', probability: '58%', subsystem: 'Motors' },
            { cause: 'Ankle IMU saturation from plate vibration', probability: '27%', subsystem: 'IMU' },
            { cause: 'Battery sag under peak squat torque', probability: '15%', subsystem: 'Battery' },
          ],
          action:
            'Verify footing clear of loose conduit/straps; issue Resume from supervisory bar or capture snapshot for Dynamics engineering team.',
        },
      },
    },
  },
  {
    id: 'data-not-syncing',
    label: 'Data not syncing',
    robotId: 'SPOT-07',
    anomalousSensorType: 'Edge Compute',
    anomalySummary: 'Sync daemon queued 142 MB · Backhaul RSSI -89 dBm',
    anomalyReading: '142 MB queued',
    startNodeId: 'syn-1',
    nodes: {
      'syn-1': {
        id: 'syn-1',
        question: 'Is the robot currently in a "Buffered" or "On-Edge" link state?',
        yesOutcome: {
          rankedCauses: [
            { cause: 'Intentional store-and-forward buffering in RF-denied concrete bay', probability: '84%', subsystem: 'Edge Compute' },
            { cause: 'Mesh AP uplink lease expired on contractor VLAN', probability: '16%', subsystem: 'Edge Compute' },
          ],
          action:
            'No data is lost. Robot continues mission on-edge; run `check_sync_gaps.py` to confirm monotonic sequence IDs and wait for corridor exit or plug in field tether at dock.',
        },
        noOutcome: {
          rankedCauses: [
            { cause: 'NVMe ring buffer hit 90% soft quota', probability: '54%', subsystem: 'Edge Compute' },
            { cause: 'Clock skew > 2 s rejecting sync manifest signature', probability: '31%', subsystem: 'IMU' },
            { cause: 'Corrupted chunk checksum on last burst', probability: '15%', subsystem: 'Battery' },
          ],
          action:
            'Run `check_sync_gaps.py --verify-crc`, prune archived mission cache from Nov 28, and restart `wp-syncd`.',
        },
      },
    },
  },
];

export interface PythonDiagnosticScript {
  id: string;
  filename: string;
  title: string;
  purpose: string;
  code: string;
  chartLabel: string;
  chartUnit: string;
  chartSeries: Array<{ x: string; y: number; warn?: boolean }>;
  outputLines: string[];
  reportSummary: string;
}

export const PYTHON_SCRIPTS: PythonDiagnosticScript[] = [
  {
    id: 'parse-telemetry',
    filename: 'parse_telemetry_log.py',
    title: 'Parse Telemetry Log & Slip Events',
    purpose: 'Scans robot JSONL stream for traction derates, replan latency spikes, and autonomy transitions.',
    code: `import json
from pathlib import Path
from statistics import mean

LOG_PATH = Path("/var/log/waypoint/msn_phx_094_spot07.jsonl")
TRACTION_THRESHOLD = 0.42

derates, latencies = [], []
with LOG_PATH.open() as fh:
    for line in fh:
        rec = json.loads(line)
        mu = rec.get("traction_mu", 1.0)
        if mu < TRACTION_THRESHOLD:
            derates.append((rec["ts"], rec["cell"], mu))
        if "replan_ms" in rec:
            latencies.append(rec["replan_ms"])

print(f"Frames parsed: {len(latencies) * 12}")
print(f"Low-traction triggers (<{TRACTION_THRESHOLD}): {len(derates)}")
print(f"Mean replan latency: {mean(latencies):.1f} ms (max {max(latencies)} ms)")`,
    chartLabel: 'Traction Coefficient (μ) across L2 Bays',
    chartUnit: 'μ',
    chartSeries: [
      { x: 'B1', y: 0.78 },
      { x: 'B2', y: 0.74 },
      { x: 'B3', y: 0.69 },
      { x: 'B4', y: 0.31, warn: true },
      { x: 'B5', y: 0.66 },
      { x: 'B6', y: 0.72 },
      { x: 'E3', y: 0.75 },
    ],
    outputLines: [
      '[wp-diag] Loading /var/log/waypoint/msn_phx_094_spot07.jsonl ...',
      'Frames parsed: 6,840 (10 Hz window)',
      'Low-traction triggers (<0.42): 1 event @ 21:41:35 -> cell (14, 5), mu=0.31',
      'Dynamics response: gait speed scaled 0.65x; slip recovery = 0 falls',
      'Mean replan latency: 318.4 ms (p95 410 ms, max 428 ms)',
      'EXIT 0 · Telemetry envelope nominal',
    ],
    reportSummary:
      'SPOT-07 telemetry audit: 6,840 frames parsed, 1 wet-slab traction derate (μ=0.31 at cell 14,5) handled cleanly with 410 ms replan.',
  },
  {
    id: 'imu-drift',
    filename: 'detect_imu_drift.py',
    title: 'Detect IMU Yaw Drift & Allan Bias',
    purpose: 'Compares inertial yaw integration against LiDAR scan-matching residuals across stair climbs.',
    code: `import math

def compute_drift_rate(imu_yaw_rad: list[float], lidar_yaw_rad: list[float], dt_s: float) -> float:
    errors = [abs(a - b) for a, b in zip(imu_yaw_rad, lidar_yaw_rad)]
    duration_hr = (len(errors) * dt_s) / 3600.0
    return (errors[-1] - errors[0]) / max(duration_hr, 1e-6)

sample_imu = [0.000, 0.142, 0.289, 0.431, 0.578]
sample_lidar = [0.000, 0.141, 0.288, 0.430, 0.576]
drift = compute_drift_rate(sample_imu, sample_lidar, dt_s=300.0)
status = "PASS" if drift < 0.015 else "RECALIBRATE"
print(f"Estimated yaw drift: {drift:.4f} rad/hr [{status}]")`,
    chartLabel: 'IMU vs LiDAR Residual (mrad)',
    chartUnit: 'mrad',
    chartSeries: [
      { x: 'T+0m', y: 0.4 },
      { x: 'T+5m', y: 1.1 },
      { x: 'T+10m', y: 1.8 },
      { x: 'T+15m', y: 2.3 },
      { x: 'T+20m', y: 2.9 },
      { x: 'T+25m', y: 3.4 },
    ],
    outputLines: [
      '[wp-diag] Comparing Tactical IMU vs Ouster OS1 scan-match pose...',
      'Window: 25 min continuous GPS-denied walk (L2 slab + stair core)',
      'Max attitude residual: 0.0034 rad (0.19 deg)',
      'Estimated yaw drift: 0.0042 rad/hr [PASS < 0.0150 rad/hr]',
      'PTP clock offset: +0.38 ms (locked)',
    ],
    reportSummary:
      'IMU-LiDAR drift check PASS: 0.0042 rad/hr over 25 min GPS-denied walk (threshold 0.0150 rad/hr).',
  },
  {
    id: 'sync-gaps',
    filename: 'check_sync_gaps.py',
    title: 'Verify On-Edge Buffer & Sync Continuity',
    purpose: 'Audits sequence IDs across offline concrete-core periods to prove zero frame loss during comms dips.',
    code: `def find_sequence_gaps(seq_ids: list[int]) -> list[tuple[int, int]]:
    gaps = []
    for prev, curr in zip(seq_ids, seq_ids[1:]):
        if curr != prev + 1:
            gaps.append((prev + 1, curr - 1))
    return gaps

buffered_chunks = list(range(1001, 1489))
gaps = find_sequence_gaps(buffered_chunks)
print(f"Chunks verified: {len(buffered_chunks)} | Missing ranges: {len(gaps)}")`,
    chartLabel: 'Local Buffer Depth (MB) across Comms Dip',
    chartUnit: 'MB',
    chartSeries: [
      { x: '21:42', y: 4 },
      { x: '21:44', y: 68, warn: true },
      { x: '21:45', y: 142, warn: true },
      { x: '21:46', y: 118, warn: true },
      { x: '21:47', y: 12 },
      { x: '21:48', y: 0 },
    ],
    outputLines: [
      '[wp-diag] Querying local NVMe store-and-forward manifest...',
      'Offline window detected: 21:44:25 -> 21:45:45 (L2 stair core)',
      'Peak buffered payload: 142.0 MB (488 keyframes + pose deltas)',
      'Chunks verified: 488 | Missing ranges: 0 | SHA-256 CRC: OK',
      'Sync backlog: 0.0 MB remaining',
    ],
    reportSummary:
      'Store-and-forward audit PASS: 142.0 MB buffered during stair-core RF drop with 0 missing sequence chunks.',
  },
  {
    id: 'coverage-summary',
    filename: 'summarize_mission_coverage.py',
    title: 'Summarize Fleet Coverage & BIM Deltas',
    purpose: 'Aggregates per-level belief map occupancy confidence and compares scanned volume against target cells.',
    code: `levels = {
    "L1_Yard": (318, 330),
    "L2_Slab": (404, 420),
    "Roof_Deck": (376, 390),
}
for name, (scanned, target) in levels.items():
    pct = 100.0 * scanned / target
    print(f"{name:10s}: {scanned:3d}/{target:3d} cells ({pct:5.1f}%)")
total_pct = 100.0 * sum(s for s, _ in levels.values()) / sum(t for _, t in levels.values())
print(f"Fleet combined coverage: {total_pct:.1f}%")`,
    chartLabel: 'Zone Coverage (%) by Floor',
    chartUnit: '%',
    chartSeries: [
      { x: 'L1 Yard', y: 96 },
      { x: 'L2 Slab', y: 96 },
      { x: 'Roof', y: 96 },
    ],
    outputLines: [
      '[wp-diag] Aggregating multi-agent belief grid (res 1.2 m/cell)...',
      'L1_Yard   : 318/330 cells (96.4%) · 1 BIM deviation flagged',
      'L2_Slab   : 404/420 cells (96.2%) · 2 BIM deviations flagged',
      'Roof_Deck : 376/390 cells (96.4%) · 1 BIM deviation flagged',
      'Fleet combined coverage: 96.3% · Mean cell confidence: 0.91',
    ],
    reportSummary:
      'Combined multi-level coverage reached 96.3% across L1, L2, and Roof with 4 BIM deviations flagged.',
  },
];

export interface ClientQaCard {
  id: string;
  question: string;
  shortTag: string;
  answer: string;
}

export const CLIENT_QA_CARDS: ClientQaCard[] = [
  {
    id: 'qa-comms',
    question: 'What happens if the robots lose Wi-Fi or cell connection?',
    shortTag: 'No-Comms Resilience',
    answer:
      'The entire autonomy stack runs directly on the robot’s onboard edge computer—nothing depends on a cloud link to walk, fly, or avoid obstacles. When signal drops in a concrete stairwell or basement, scans buffer to encrypted onboard storage and upload automatically as soon as the robot reconnects.',
  },
  {
    id: 'qa-safety',
    question: 'What if a night-shift worker steps in front of a robot?',
    shortTag: 'Human-Aware Yield',
    answer:
      'Every platform continuously fuses LiDAR, depth cameras, and radar to track moving people with a conservative stand-off bubble. If a trade worker crosses a corridor, the robot slows smoothly, yields at ~2 meters, waits until the path clears, and logs the yield—never pushing through.',
  },
  {
    id: 'qa-gps',
    question: 'Does it need GPS or a pre-built map before arriving on site?',
    shortTag: 'No Maps, No GPS',
    answer:
      'No. Field Foundation Models are designed for unstructured, GPS-denied jobsites where drawings change daily. Robots start from an unknown map, build a live Belief World Model as they move, and automatically adapt when crews move pallets, erect scaffolding, or frame new walls.',
  },
  {
    id: 'qa-hardware',
    question: 'Does this work with robots we already own or multiple types?',
    shortTag: 'Embodiment-Agnostic',
    answer:
      'Yes. The Field and Multiagent layers sit above hardware-specific locomotion models, allowing quadrupeds, drones, and humanoids from different manufacturers to share one mission, hand off tasks, and contribute scans into a unified site progress view.',
  },
  {
    id: 'qa-learning',
    question: 'How does the system get better over time across projects?',
    shortTag: 'Federated Fleet Learning',
    answer:
      'Each deployment captures real-world edge cases—wet slabs, reflective rebar, wind shear, dust. Insights and verified field fixes flow back through federated updates so every fleet benefits from lessons learned across sites without exposing private customer data.',
  },
  {
    id: 'qa-verification',
    question: 'How do we know it is safe and accurate before trusting a report?',
    shortTag: 'Risk-Aware Safety',
    answer:
      'Physics-first risk awareness monitors traction, obstacle confidence, and battery margins in real time. Whenever sensor confidence drops below threshold—such as glare on an electrical panel—the robot pauses and asks an operator to confirm rather than guessing.',
  },
];

export const INITIAL_ISSUES: FieldIssue[] = [
  {
    id: 'FLD-2038',
    createdAt: '2026-11-28 23:14',
    siteId: 'rno-tahoe',
    siteName: 'Tahoe-Reno Logistics Annex',
    title: 'Shrink-wrap pallet overhang clipped LiDAR lower FoV ring on aisle 14',
    severity: 'Caution',
    robotId: 'SPOT-07',
    firmware: '4.1.9-fa',
    cell: { x: 18, y: 9 },
    levelName: 'Warehouse Bay 3',
    status: 'Verified in Field',
    owner: 'Perception · L. Park',
    ageLabel: '5d',
    repro: 'Approach clear stretch-wrapped pallet under high-bay sodium lamps at <1.5 m offset.',
    clientImpact: 'Temporary 3 s pause while stereo camera disambiguated translucent wrap.',
    workaround: 'Enabled specular-wrap inflation margin (+0.25 m) in local costmap.',
    clientFeedback: '"Glad it stopped instead of brushing the pallet—good conservative tuning." — T. Morales',
    telemetrySnapshot: 'LiDAR intensity <12 · Stereo depth valid · Replan 290 ms',
    verificationNote: 'Verified fix in fw 4.2.1-fa on Reno walk #4; zero false clears across 22 aisles.',
  },
  {
    id: 'FLD-2039',
    createdAt: '2026-11-30 14:40',
    siteId: 'slc-oquirrh',
    siteName: 'Oquirrh Haul-Road Sector 2',
    title: 'Dust plume from haul truck triggered false obstacle persistence for 12 s',
    severity: 'Advisory',
    robotId: 'AERO-03',
    firmware: '3.8.2-fa',
    cell: { x: 11, y: 16 },
    levelName: 'Bench Sector 2',
    status: 'Fix Ready',
    owner: 'Perception · K. Patel',
    ageLabel: '3d',
    repro: 'Hover 8 m downwind of active haul road when PM10 spikes.',
    clientImpact: 'AERO-03 held position 12 s longer than necessary after truck passed.',
    workaround: 'Manual resume from tablet after plume cleared.',
    clientFeedback: '"Acceptable for safety, though faster decay after dust clears will speed up bench audits."',
    telemetrySnapshot: 'Livox return ratio 0.42 · Radar clear · Hold 12.4 s',
    verificationNote: 'Dual-return dust decay filter packaged in 3.8.5-fa; queued for PHX post-shift test.',
  },
  {
    id: 'FLD-2040',
    createdAt: '2026-12-01 19:05',
    siteId: 'pit-allegheny',
    siteName: 'Allegheny Interceptor Tunnel',
    title: 'Dynamic traction floor set too conservative on damp brushed concrete',
    severity: 'Info',
    robotId: 'SPOT-07',
    firmware: '4.2.1-fa',
    cell: { x: 7, y: 12 },
    levelName: 'Staging Ramp',
    status: 'In Engineering',
    owner: 'Dynamics · R. Silva',
    ageLabel: '2d',
    repro: 'Walk across damp broom-finished slab with zero standing water.',
    clientImpact: 'Gait slowed 15% unnecessarily; added ~4 minutes to 600 m walk.',
    workaround: 'Logged foot-force curves for Dynamics calibration.',
    clientFeedback: '"Pace looked steady; we’d rather it be slightly slow than slip." — M. Kowalski',
    telemetrySnapshot: 'Traction est 0.39 · Slip residual 0.01 · Gait 0.85x',
  },
  {
    id: 'FLD-2041',
    createdAt: '2026-12-02 22:18',
    siteId: 'phx-meridian',
    siteName: 'Meridian Medical Campus, Tower B',
    title: 'Pre-shift dry run: polycarbonate glare degrades breaker label OCR at 0.8 m',
    severity: 'Advisory',
    robotId: 'HUM-01',
    firmware: '2.9.0-fa',
    cell: { x: 28, y: 11 },
    levelName: 'L1 Generator Yard',
    status: 'Triaged',
    owner: 'Field Autonomy · P. Nair',
    ageLabel: '1d',
    repro: 'Inspect NEMA-3R panel under overhead temporary LED floodlight.',
    clientImpact: 'Prompts FAE 1-click confirmation (~6 s) instead of auto-logging breaker state.',
    workaround: 'Retake scan offsets wrist camera 12° off normal axis.',
    clientFeedback: '"Actually prefer having a person verify main generator switchgear anyway." — Dale Whitaker',
    telemetrySnapshot: 'OCR conf 0.61 · Specular highlight ratio 0.34',
  },
];
