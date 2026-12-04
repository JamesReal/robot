import React, { useState } from 'react';
import {
  AudienceMode,
  DiagnosticResultRecord,
  FieldIssue,
  IssueStatus,
  ScenarioConfig,
  SimulationSnapshot,
} from '../types';
import { Printer, Copy, ArrowRight, FileText, Kanban, Table } from 'lucide-react';

interface IssuesReportViewProps {
  issues: FieldIssue[];
  onMoveIssueStatus: (issueId: string, nextStatus: IssueStatus) => void;
  scenario: ScenarioConfig;
  snapshot: SimulationSnapshot;
  savedDiagnostics: DiagnosticResultRecord[];
  audienceMode: AudienceMode;
  initialTab?: 'log' | 'board' | 'report';
  onNotify: (msg: string) => void;
}

const KANBAN_COLUMNS: IssueStatus[] = [
  'New',
  'Triaged',
  'In Engineering',
  'Fix Ready',
  'Verified in Field',
];

export const IssuesReportView: React.FC<IssuesReportViewProps> = ({
  issues,
  onMoveIssueStatus,
  scenario,
  snapshot,
  savedDiagnostics,
  audienceMode,
  initialTab = 'report',
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'log' | 'board' | 'report'>(initialTab);
  const [filterSeverity, setFilterSeverity] = useState<string>('All');

  // Keep subTab responsive when parent switches directly to report
  React.useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  const filteredIssues =
    filterSeverity === 'All'
      ? issues
      : issues.filter((i) => i.severity === filterSeverity);

  const siteIssues = issues.filter(
    (i) => i.siteId === scenario.siteId || i.ageLabel === 'Just now'
  );

  const reportMarkdown = `# Waypoint Field Deployment Report — ${scenario.siteName}
**Customer:** ${scenario.customer} · **Location:** ${scenario.cityState}
**Mission:** ${scenario.missionId} — ${scenario.missionName}
**Window:** ${scenario.windowLabel} · **FAE on Duty:** James G. Real

## Executive Summary
During tonight's autonomous overnight walk across ${scenario.levels.length} elevation layers, the heterogeneous fleet (${snapshot.robots.map((r) => r.id).join(', ')}) achieved **${snapshot.coveragePct}%** site belief-map coverage with **${snapshot.deviationsFlagged}** BIM deviations flagged and **${siteIssues.length}** field issues logged. All robots ran fully on-edge without GPS or pre-built CAD maps.

## Fleet Test Results
| Robot | Platform | Firmware | End Battery | Replans | Status |
|---|---|---|---|---|---|
${snapshot.robots
  .map(
    (r) =>
      `| ${r.id} | ${r.platform} | ${r.firmware} | ${Math.round(r.battery)}% | ${r.replanCount} | ${r.state} |`
  )
  .join('\n')}

## Logged Issues (${siteIssues.length})
${siteIssues
  .map(
    (iss) =>
      `- **${iss.id}** [${iss.severity}] ${iss.title} (${iss.robotId}, ${iss.levelName})\n  - Impact: ${iss.clientImpact}\n  - Client feedback: ${iss.clientFeedback}`
  )
  .join('\n')}

## Saved Diagnostic Checks (${savedDiagnostics.length})
${
  savedDiagnostics.length > 0
    ? savedDiagnostics
        .map((d) => `- **${d.title}** (${d.timestamp}): ${d.summary}`)
        .join('\n')
    : '- All baseline sensor checks nominal.'
}

---
*Independent portfolio demo by James G. Real. Simulated data. Not affiliated with or endorsed by Field AI.*`;

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(reportMarkdown);
      onNotify('Field Report copied to clipboard as Markdown.');
    } catch {
      onNotify('Clipboard unavailable in this browser context.');
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6">
      {/* Sub-navigation bar (hidden in print) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-[var(--wp-border)] pb-4">
        <div>
          <div className="text-xs font-medium tracking-wider uppercase text-[var(--wp-text-muted)]">
            Field Documentation & Cross-Functional Loop
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--wp-text)]">
            {audienceMode === 'engineer'
              ? 'Issue Log, Engineering Feedback Board & Field Report'
              : 'Site Findings, Engineering Follow-Through & Customer Report'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] p-0.5">
            <button
              type="button"
              onClick={() => setSubTab('report')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                subTab === 'report'
                  ? 'bg-[var(--wp-nominal)] text-[#081014]'
                  : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Field Report</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('log')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                subTab === 'log'
                  ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                  : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
              }`}
            >
              <Table className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Issue Log ({issues.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('board')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium ${
                subTab === 'board'
                  ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                  : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Engineering Board</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: ISSUE LOG TABLE */}
      {subTab === 'log' ? (
        <section className="no-print rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--wp-text)]">
              Deployment Issue Log
            </h2>
            <div className="flex items-center gap-1 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-0.5">
              {['All', 'Critical', 'Caution', 'Advisory', 'Info'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setFilterSeverity(sev)}
                  className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium ${
                    filterSeverity === sev
                      ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                      : 'text-[var(--wp-text-muted)]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--wp-border)] text-[var(--wp-text-muted)]">
                  <th className="py-2.5 pr-3 font-medium">ID</th>
                  <th className="py-2.5 pr-3 font-medium">Title & Site</th>
                  <th className="py-2.5 pr-3 font-medium">Severity</th>
                  <th className="py-2.5 pr-3 font-medium">Robot</th>
                  <th className="py-2.5 pr-3 font-medium">Status</th>
                  <th className="py-2.5 pr-3 font-medium">Owner</th>
                  <th className="py-2.5 text-right font-medium">Age</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--wp-border)]">
                {filteredIssues.map((iss) => (
                  <tr key={iss.id} className="hover:bg-[var(--wp-bg)]">
                    <td className="py-3 pr-3 font-mono font-semibold text-[var(--wp-nominal)]">
                      {iss.id}
                    </td>
                    <td className="py-3 pr-3">
                      <div className="font-medium text-[var(--wp-text)]">
                        {iss.title}
                      </div>
                      <div className="text-[11px] text-[var(--wp-text-muted)]">
                        {iss.siteName} · {iss.levelName}
                      </div>
                    </td>
                    <td className="py-3 pr-3 font-mono">
                      <span
                        style={{
                          color:
                            iss.severity === 'Critical'
                              ? 'var(--wp-critical)'
                              : iss.severity === 'Caution'
                                ? 'var(--wp-caution)'
                                : 'var(--wp-nominal)',
                        }}
                      >
                        {iss.severity}
                      </span>
                    </td>
                    <td className="py-3 pr-3 font-mono text-[var(--wp-text)]">
                      {iss.robotId}
                    </td>
                    <td className="py-3 pr-3 font-mono text-[var(--wp-text)]">
                      {iss.status}
                    </td>
                    <td className="py-3 pr-3 text-[var(--wp-text-muted)]">
                      {iss.owner}
                    </td>
                    <td className="py-3 text-right font-mono text-[var(--wp-text-muted)]">
                      {iss.ageLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {/* TAB 2: ENGINEERING FEEDBACK KANBAN BOARD */}
      {subTab === 'board' ? (
        <section className="no-print space-y-3">
          <p className="text-xs text-[var(--wp-text-muted)]">
            Cross-functional feedback loop from field discovery to verified software fix. Advance any card to simulate engineering triage and field verification.
          </p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 xl:grid-cols-5">
            {KANBAN_COLUMNS.map((col, colIdx) => {
              const colCards = issues.filter((i) => i.status === col);
              const nextCol = KANBAN_COLUMNS[colIdx + 1];
              return (
                <div
                  key={col}
                  className="flex flex-col rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-3"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-[var(--wp-border)] pb-2">
                    <h2 className="text-xs font-semibold text-[var(--wp-text)]">
                      {col}
                    </h2>
                    <span className="font-mono text-xs text-[var(--wp-text-muted)]">
                      {colCards.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {colCards.map((card) => (
                      <article
                        key={card.id}
                        className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono font-semibold text-[var(--wp-nominal)]">
                            {card.id}
                          </span>
                          <span className="font-mono text-[var(--wp-text-muted)]">
                            {card.robotId}
                          </span>
                        </div>
                        <h3 className="mt-1 text-xs font-semibold leading-snug text-[var(--wp-text)]">
                          {card.title}
                        </h3>
                        <div className="mt-1.5 text-[11px] text-[var(--wp-text-muted)]">
                          Owner: {card.owner}
                        </div>
                        {card.verificationNote ? (
                          <div className="mt-2 rounded bg-[var(--wp-panel)] p-2 text-[11px] text-[var(--wp-nominal)]">
                            {card.verificationNote}
                          </div>
                        ) : null}

                        {nextCol ? (
                          <button
                            type="button"
                            onClick={() => onMoveIssueStatus(card.id, nextCol)}
                            className="mt-2.5 inline-flex min-h-[30px] w-full items-center justify-center gap-1 rounded border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2 py-1 text-[11px] font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
                          >
                            <span>Move to {nextCol}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ) : null}
                      </article>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* TAB 3: AUTO-GENERATED PRINTABLE FIELD REPORT */}
      {subTab === 'report' ? (
        <div className="space-y-4">
          <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4">
            <div className="text-xs text-[var(--wp-text-muted)]">
              Assembled live from mission telemetry ({snapshot.coveragePct}% coverage,{' '}
              {snapshot.deviationsFlagged} BIM deviations, {siteIssues.length} issues,{' '}
              {savedDiagnostics.length} saved diagnostics).
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel-2)] px-3.5 py-1.5 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy as Markdown</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[var(--wp-nominal)] px-3.5 py-1.5 text-xs font-semibold text-[#081014]"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>

          <article
            data-tour="field-report-document"
            className="print-only-report mx-auto max-w-4xl rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-6 sm:p-10"
          >
            {/* Report Masthead */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--wp-border)] pb-5">
              <div>
                <div className="font-mono text-xs font-semibold text-[var(--wp-nominal)]">
                  WAYPOINT FIELD DEPLOYMENT REPORT · {scenario.missionId}
                </div>
                <h2 className="mt-1 text-2xl font-semibold text-[var(--wp-text)]">
                  {scenario.siteName}
                </h2>
                <p className="mt-1 text-sm text-[var(--wp-text-muted)]">
                  Customer: {scenario.customer} · {scenario.cityState} · Shift:{' '}
                  {scenario.windowLabel}
                </p>
              </div>
              <div className="text-right font-mono text-xs text-[var(--wp-text-muted)]">
                <div>FAE on duty: James G. Real</div>
                <div>Clock: {snapshot.clockTime} local</div>
                <div>Autonomy Contact: Priya Nair</div>
              </div>
            </div>

            {/* Executive Summary */}
            <section className="mt-6 space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                01. Executive Summary
              </h3>
              <p className="text-sm leading-relaxed text-[var(--wp-text)]">
                Tonight’s autonomous overnight inspection covered{' '}
                <strong className="font-mono">{snapshot.coveragePct}%</strong> of the
                assigned structural scope across {scenario.levels.length} elevation
                levels with zero GPS and zero pre-built site maps. A mixed fleet (
                {snapshot.robots.map((r) => r.id).join(', ')}) adapted smoothly to
                unplanned site conditions—including standing cure water, a newly erected
                rolling scaffold, temporary stairwell RF attenuation, and roof wind
                gusts—while flagging{' '}
                <strong className="font-mono">{snapshot.deviationsFlagged}</strong>{' '}
                as-built deviations from the BIM model prior to morning trade
                cover-up.
              </p>
            </section>

            {/* Reconciled Metrics Strip */}
            <section className="mt-6 grid grid-cols-2 gap-4 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-4 sm:grid-cols-4">
              <div>
                <div className="text-xs text-[var(--wp-text-muted)]">
                  Map Coverage
                </div>
                <div className="font-mono text-xl font-bold text-[var(--wp-nominal)]">
                  {snapshot.coveragePct}%
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--wp-text-muted)]">
                  BIM Deviations
                </div>
                <div className="font-mono text-xl font-bold text-[var(--wp-caution)]">
                  {snapshot.deviationsFlagged}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--wp-text-muted)]">
                  Issues Logged
                </div>
                <div className="font-mono text-xl font-bold text-[var(--wp-text)]">
                  {siteIssues.length}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--wp-text-muted)]">
                  Operator Interventions
                </div>
                <div className="font-mono text-xl font-bold text-[var(--wp-text)]">
                  {snapshot.interventionsLogged}
                </div>
              </div>
            </section>

            {/* Fleet Test Results Table */}
            <section className="mt-6 space-y-2.5">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                02. Fleet Telemetry & Test Summary
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--wp-border)] text-[var(--wp-text-muted)]">
                      <th className="py-2 pr-3 font-medium">Platform</th>
                      <th className="py-2 pr-3 font-medium">Firmware</th>
                      <th className="py-2 pr-3 font-medium">Assigned Scope</th>
                      <th className="py-2 pr-3 font-medium">End Battery</th>
                      <th className="py-2 pr-3 font-medium">Dynamic Replans</th>
                      <th className="py-2 font-medium">Final State</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--wp-border)]">
                    {snapshot.robots.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-3 font-mono font-semibold text-[var(--wp-text)]">
                          {r.id}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[var(--wp-text-muted)]">
                          {r.firmware}
                        </td>
                        <td className="py-2.5 pr-3 text-[var(--wp-text)]">
                          {r.assignedTaskTitle}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[var(--wp-text)]">
                          {Math.round(r.battery)}%
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[var(--wp-text)]">
                          {r.replanCount}
                        </td>
                        <td className="py-2.5 font-mono text-[var(--wp-nominal)]">
                          {r.state}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Issues & Client Feedback */}
            <section className="mt-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                03. Captured Field Issues & Verbatim Client Feedback
              </h3>
              <div className="space-y-3">
                {siteIssues.map((iss) => (
                  <div
                    key={iss.id}
                    className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[var(--wp-text)]">
                        {iss.id} · {iss.robotId} · {iss.severity}
                      </span>
                      <span className="font-mono text-[var(--wp-text-muted)]">
                        {iss.levelName} · Cell ({iss.cell.x}, {iss.cell.y})
                      </span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[var(--wp-text)]">
                      {iss.title}
                    </div>
                    <p className="mt-1 text-xs text-[var(--wp-text-muted)]">
                      <strong>Impact:</strong> {iss.clientImpact} ·{' '}
                      <strong>Workaround:</strong> {iss.workaround}
                    </p>
                    <blockquote className="mt-2 border-t border-[var(--wp-border)] pt-2 text-xs italic text-[var(--wp-text)]">
                      {iss.clientFeedback}
                    </blockquote>
                  </div>
                ))}
              </div>
            </section>

            {/* Saved Diagnostics */}
            {savedDiagnostics.length > 0 ? (
              <section className="mt-6 space-y-2.5">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                  04. Python Diagnostic Verification Runs
                </h3>
                <div className="space-y-2">
                  {savedDiagnostics.map((d) => (
                    <div
                      key={d.id}
                      className="rounded border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3 text-xs"
                    >
                      <div className="font-mono font-semibold text-[var(--wp-nominal)]">
                        {d.title} ({d.timestamp})
                      </div>
                      <div className="mt-1 text-[var(--wp-text)]">{d.summary}</div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Recommendations & Next Steps */}
            <section className="mt-6 space-y-2">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--wp-text-muted)]">
                {savedDiagnostics.length > 0 ? '05.' : '04.'} Recommendations & Next Steps
              </h3>
              <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--wp-text)]">
                <li>
                  Share flagged L2 sleeve offset (Bay B4) and Roof AHU-4 anchor bolt
                  deviation with Halvorsen BIM coordination prior to 07:00 concrete
                  sign-off.
                </li>
                <li>
                  Deliver Dynamics wet-slab telemetry bundle to autonomy engineering to
                  validate traction threshold tuning across broom-finished vs. troweled
                  slabs.
                </li>
                <li>
                  Repack Pelican Cases 01–03 by 05:30 MST for Thursday departure to
                  Allegheny Interceptor Tunnel (Pittsburgh, PA).
                </li>
              </ul>
            </section>

            {/* Required Honesty Footer inside Report */}
            <footer className="mt-8 border-t border-[var(--wp-border)] pt-4 text-xs text-[var(--wp-text-muted)]">
              Independent portfolio demo by James G. Real. Simulated data. Not
              affiliated with or endorsed by Field AI. All customer names, personnel,
              serial numbers, and telemetry figures in this report are fictional and
              illustrative.
            </footer>
          </article>
        </div>
      ) : null}
    </div>
  );
};
