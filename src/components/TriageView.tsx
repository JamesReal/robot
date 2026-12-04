import React, { useEffect, useState } from 'react';
import {
  DiagnosticResultRecord,
  RobotState,
  SimulationSnapshot,
} from '../types';
import { PYTHON_SCRIPTS, TRIAGE_SYMPTOMS } from '../data/diagnostics';
import { Play, RotateCcw, Save, Terminal, Activity } from 'lucide-react';

interface TriageViewProps {
  snapshot: SimulationSnapshot;
  onSaveDiagnosticToReport: (record: DiagnosticResultRecord) => void;
}

export const TriageView: React.FC<TriageViewProps> = ({
  snapshot,
  onSaveDiagnosticToReport,
}) => {
  const [selectedSymptomId, setSelectedSymptomId] = useState(
    TRIAGE_SYMPTOMS[0].id
  );
  const [currentNodeId, setCurrentNodeId] = useState(
    TRIAGE_SYMPTOMS[0].startNodeId
  );
  const [outcome, setOutcome] = useState<{
    rankedCauses: Array<{ cause: string; probability: string; subsystem: string }>;
    action: string;
  } | null>(null);

  const [selectedScriptId, setSelectedScriptId] = useState(PYTHON_SCRIPTS[0].id);
  const [runningScript, setRunningScript] = useState(false);
  const [streamedLines, setStreamedLines] = useState<string[]>([]);
  const [scriptComplete, setScriptComplete] = useState(false);

  const symptom =
    TRIAGE_SYMPTOMS.find((s) => s.id === selectedSymptomId) ||
    TRIAGE_SYMPTOMS[0];
  const node = symptom.nodes[currentNodeId];
  const activeScript =
    PYTHON_SCRIPTS.find((s) => s.id === selectedScriptId) || PYTHON_SCRIPTS[0];

  const targetRobot: RobotState =
    snapshot.robots.find((r) => r.id === symptom.robotId) || snapshot.robots[0];

  useEffect(() => {
    setCurrentNodeId(symptom.startNodeId);
    setOutcome(null);
  }, [symptom.id, symptom.startNodeId]);

  useEffect(() => {
    setStreamedLines([]);
    setScriptComplete(false);
    setRunningScript(false);
  }, [selectedScriptId]);

  const handleDecision = (choice: 'yes' | 'no') => {
    if (!node) return;
    if (choice === 'yes') {
      if (node.yesOutcome) setOutcome(node.yesOutcome);
      else if (node.yesNext) setCurrentNodeId(node.yesNext);
    } else {
      if (node.noOutcome) setOutcome(node.noOutcome);
      else if (node.noNext) setCurrentNodeId(node.noNext);
    }
  };

  const handleRunScript = () => {
    setRunningScript(true);
    setStreamedLines([]);
    setScriptComplete(false);

    activeScript.outputLines.forEach((line, idx) => {
      window.setTimeout(() => {
        setStreamedLines((prev) => [...prev, line]);
        if (idx === activeScript.outputLines.length - 1) {
          setRunningScript(false);
          setScriptComplete(true);
        }
      }, (idx + 1) * 140);
    });
  };

  const handleSaveResult = () => {
    onSaveDiagnosticToReport({
      id: `diag-${Date.now()}`,
      scriptId: activeScript.id,
      title: `${activeScript.filename} — ${activeScript.title}`,
      timestamp: snapshot.clockTime,
      summary: activeScript.reportSummary,
      outputLines: activeScript.outputLines,
    });
  };

  // Sensor Health rows combining robot live readings + symptom anomaly highlight
  const allSubsystems: Array<{
    type: string;
    label: string;
    value: string;
    pct: number;
    anomalous: boolean;
  }> = [
    {
      type: 'LiDAR',
      label: 'Primary 3D LiDAR',
      value:
        targetRobot.sensors.find((s) => s.type === 'LiDAR')?.value ||
        '20.0 Hz · 1.2M pts/s',
      pct: symptom.anomalousSensorType === 'LiDAR' ? 58 : 94,
      anomalous: symptom.anomalousSensorType === 'LiDAR',
    },
    {
      type: 'Camera',
      label: 'Stereo Depth / RGB',
      value:
        symptom.anomalousSensorType === 'Camera'
          ? symptom.anomalyReading
          : targetRobot.sensors.find((s) => s.type === 'Camera')?.value ||
            '30 fps · Locked',
      pct: symptom.anomalousSensorType === 'Camera' ? 62 : 91,
      anomalous: symptom.anomalousSensorType === 'Camera',
    },
    {
      type: 'Radar',
      label: '77 GHz Millimeter Radar',
      value:
        targetRobot.sensors.find((s) => s.type === 'Radar')?.value ||
        '38 m clear · 0 faults',
      pct: symptom.anomalousSensorType === 'Radar' ? 64 : 96,
      anomalous: symptom.anomalousSensorType === 'Radar',
    },
    {
      type: 'IMU',
      label: '6-DoF Tactical IMU',
      value:
        symptom.anomalousSensorType === 'IMU'
          ? symptom.anomalyReading
          : targetRobot.sensors.find((s) => s.type === 'IMU')?.value ||
            '0.004 rad/hr',
      pct: symptom.anomalousSensorType === 'IMU' ? 48 : 95,
      anomalous: symptom.anomalousSensorType === 'IMU',
    },
    {
      type: 'Edge Compute',
      label: 'On-Edge Orin Compute',
      value:
        symptom.anomalousSensorType === 'Edge Compute'
          ? symptom.anomalyReading
          : targetRobot.sensors.find((s) => s.type === 'Edge Compute')?.value ||
            '54 °C · 61% load',
      pct: symptom.anomalousSensorType === 'Edge Compute' ? 52 : 84,
      anomalous: symptom.anomalousSensorType === 'Edge Compute',
    },
    {
      type: 'Battery',
      label: 'Battery Pack Cells',
      value: `${Math.round(targetRobot.battery)}% SoC · ΔV 14 mV`,
      pct: Math.round(targetRobot.battery),
      anomalous: symptom.anomalousSensorType === 'Battery',
    },
    {
      type: 'Motors',
      label: 'Actuators / Drivetrain',
      value:
        symptom.anomalousSensorType === 'Motors'
          ? symptom.anomalyReading
          : targetRobot.sensors.find((s) => s.type === 'Motors')?.value ||
            '44 °C · Nominal torque',
      pct: symptom.anomalousSensorType === 'Motors' ? 60 : 92,
      anomalous: symptom.anomalousSensorType === 'Motors',
    },
  ];

  const maxChartVal = Math.max(
    ...activeScript.chartSeries.map((p) => p.y),
    1
  );

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6">
      <div className="border-b border-[var(--wp-border)] pb-4">
        <div className="text-xs font-medium tracking-wider uppercase text-[var(--wp-text-muted)]">
          Field Troubleshooting & Telemetry Scripting
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--wp-text)]">
          Triage Runbooks, Sensor Health & Python Diagnostics
        </h1>
      </div>

      {/* Symptom Selector Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-2 text-xs font-medium text-[var(--wp-text-muted)]">
          Select Symptom:
        </span>
        {TRIAGE_SYMPTOMS.map((sym) => (
          <button
            key={sym.id}
            type="button"
            onClick={() => setSelectedSymptomId(sym.id)}
            className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              sym.id === symptom.id
                ? 'border-[var(--wp-nominal)] bg-[var(--wp-nominal-bg)] text-[var(--wp-nominal)]'
                : 'border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-text-muted)]'
            }`}
          >
            {sym.label}
          </button>
        ))}
      </div>

      {/* Top Split: Decision Tree + Sensor Health Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Guided Decision Tree */}
        <section className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-[var(--wp-border)] pb-2.5">
            <div>
              <h2 className="text-sm font-semibold text-[var(--wp-text)]">
                Guided Triage Decision Tree · {symptom.label}
              </h2>
              <p className="font-mono text-xs text-[var(--wp-caution)]">
                ▲ {symptom.robotId}: {symptom.anomalySummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCurrentNodeId(symptom.startNodeId);
                setOutcome(null);
              }}
              className="inline-flex min-h-[32px] items-center gap-1 rounded border border-[var(--wp-border)] px-2.5 py-1 text-xs text-[var(--wp-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          {!outcome && node ? (
            <div className="space-y-4 py-2">
              <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-4">
                <div className="font-mono text-xs text-[var(--wp-nominal)]">
                  Verification Step
                </div>
                <p className="mt-1.5 text-base font-medium text-[var(--wp-text)]">
                  {node.question}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleDecision('yes')}
                  className="min-h-[42px] flex-1 rounded-md bg-[var(--wp-nominal)] px-4 py-2 text-sm font-semibold text-[#081014]"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision('no')}
                  className="min-h-[42px] flex-1 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel-2)] px-4 py-2 text-sm font-semibold text-[var(--wp-text)] hover:border-[var(--wp-caution)]"
                >
                  No
                </button>
              </div>
            </div>
          ) : outcome ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                  Ranked Root Causes
                </h3>
                <div className="mt-2 divide-y divide-[var(--wp-border)] rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)]">
                  {outcome.rankedCauses.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-medium text-[var(--wp-text)]">
                          {idx + 1}. {c.cause}
                        </span>
                        <span className="ml-2 font-mono text-[11px] text-[var(--wp-text-muted)]">
                          ({c.subsystem})
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-[var(--wp-caution)]">
                        {c.probability}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-md border border-[var(--wp-nominal)] bg-[var(--wp-nominal-bg)] p-3.5">
                <div className="font-mono text-xs font-semibold text-[var(--wp-nominal)]">
                  Recommended Field Action
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--wp-text)]">
                  {outcome.action}
                </p>
              </div>
            </div>
          ) : null}
        </section>

        {/* Sensor Health Panel */}
        <section className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between border-b border-[var(--wp-border)] pb-2.5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--wp-nominal)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[var(--wp-text)]">
                Subsystem Sensor Health · {targetRobot.id}
              </h2>
            </div>
            <span className="font-mono text-xs text-[var(--wp-text-muted)]">
              fw {targetRobot.firmware}
            </span>
          </div>

          <div className="space-y-2.5">
            {allSubsystems.map((sub) => (
              <div
                key={sub.type}
                className={`rounded-md border p-2.5 ${
                  sub.anomalous
                    ? 'border-[var(--wp-caution)] bg-[var(--wp-caution-bg)]'
                    : 'border-[var(--wp-border)] bg-[var(--wp-bg)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--wp-text)]">
                    {sub.anomalous ? '▲ ' : '● '}
                    {sub.label}
                  </span>
                  <span
                    className="font-mono font-semibold"
                    style={{
                      color: sub.anomalous
                        ? 'var(--wp-caution)'
                        : 'var(--wp-nominal)',
                    }}
                  >
                    {sub.value}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--wp-border)]">
                  <div
                    className="h-full"
                    style={{
                      width: `${sub.pct}%`,
                      backgroundColor: sub.anomalous
                        ? 'var(--wp-caution)'
                        : 'var(--wp-nominal)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom: Python Diagnostics Console */}
      <section className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--wp-border)] pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[var(--wp-belief)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--wp-text)]">
                Python Diagnostics Console (Edge Log Analysis)
              </h2>
              <p className="text-xs text-[var(--wp-text-muted)]">
                {activeScript.purpose}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PYTHON_SCRIPTS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => setSelectedScriptId(sc.id)}
                className={`min-h-[34px] rounded border px-2.5 py-1 font-mono text-xs ${
                  sc.id === activeScript.id
                    ? 'border-[var(--wp-belief)] bg-[var(--wp-belief-bg)] text-[var(--wp-text)]'
                    : 'border-[var(--wp-border)] bg-[var(--wp-bg)] text-[var(--wp-text-muted)]'
                }`}
              >
                {sc.filename}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Code Panel */}
          <div className="lg:col-span-6">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-xs text-[var(--wp-text-muted)]">
                {activeScript.filename} (read-only)
              </span>
              <button
                type="button"
                disabled={runningScript}
                onClick={handleRunScript}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--wp-nominal)] px-3 py-1.5 text-xs font-semibold text-[#081014] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{runningScript ? 'Running…' : 'Run Script'}</span>
              </button>
            </div>
            <pre className="overflow-x-auto rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3.5 font-mono text-xs leading-relaxed text-[var(--wp-text)]">
              <code>{activeScript.code}</code>
            </pre>
          </div>

          {/* Streaming Output + Mini Chart */}
          <div className="flex flex-col justify-between space-y-4 lg:col-span-6">
            <div className="flex-1 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-[var(--wp-text-muted)]">
                  Stdout Stream
                </span>
                {scriptComplete ? (
                  <button
                    type="button"
                    onClick={handleSaveResult}
                    className="inline-flex min-h-[30px] items-center gap-1 rounded border border-[var(--wp-nominal)] bg-[var(--wp-nominal-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--wp-nominal)]"
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save to Field Report</span>
                  </button>
                ) : null}
              </div>

              {streamedLines.length === 0 ? (
                <div className="py-6 text-center font-mono text-xs text-[var(--wp-text-muted)]">
                  Click “Run Script” to execute {activeScript.filename} against buffered mission telemetry.
                </div>
              ) : (
                <div className="space-y-1 font-mono text-xs text-[var(--wp-text)]">
                  {streamedLines.map((line, i) => (
                    <div
                      key={i}
                      className={
                        line.includes('PASS') || line.includes('EXIT 0')
                          ? 'text-[var(--wp-nominal)]'
                          : line.includes('Low-traction') || line.includes('Peak')
                            ? 'text-[var(--wp-caution)]'
                            : ''
                      }
                    >
                      {line}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Inline SVG Bar Chart */}
            <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--wp-text)]">
                  {activeScript.chartLabel}
                </span>
                <span className="font-mono text-[var(--wp-text-muted)]">
                  unit: {activeScript.chartUnit}
                </span>
              </div>

              <div className="flex h-24 items-end gap-2 pt-2">
                {activeScript.chartSeries.map((pt) => {
                  const hPct = Math.max(8, Math.round((pt.y / maxChartVal) * 100));
                  return (
                    <div
                      key={pt.x}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <span className="font-mono text-[10px] text-[var(--wp-text-muted)]">
                        {pt.y}
                      </span>
                      <div className="flex h-14 w-full items-end">
                        <div
                          className="w-full rounded-t"
                          style={{
                            height: `${hPct}%`,
                            backgroundColor: pt.warn
                              ? 'var(--wp-caution)'
                              : 'var(--wp-nominal)',
                          }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-[var(--wp-text-muted)]">
                        {pt.x}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
