import React, { useState } from 'react';
import { CLIENT_QA_CARDS } from '../data/diagnostics';
import { ScenarioConfig, SimulationSnapshot } from '../types';
import { ChevronDown, ChevronUp, MessageSquareQuote, Sparkles } from 'lucide-react';

interface DemoPanelProps {
  scenario: ScenarioConfig;
  snapshot: SimulationSnapshot;
  issueCount: number;
  onGenerateReport: () => void;
}

export const DemoPanel: React.FC<DemoPanelProps> = ({
  scenario,
  snapshot,
  issueCount,
  onGenerateReport,
}) => {
  const [notesOpen, setNotesOpen] = useState(true);
  const [activeQaId, setActiveQaId] = useState<string>(CLIENT_QA_CARDS[0].id);

  // Sample illustrative comparison: ~38 min automated vs 460 min manual (~91.7% reduction)
  const automatedMinutes = Math.round(scenario.manualBaselineMinutes * 0.085);
  const reductionPct = Math.round(
    (1 - automatedMinutes / scenario.manualBaselineMinutes) * 100
  );

  const avgUptime =
    snapshot.robots.length > 0
      ? Math.round(
          snapshot.robots.reduce(
            (acc, r) =>
              acc + (r.state === 'Docked' && r.battery <= 22 ? 96 : 99.4),
            0
          ) / snapshot.robots.length
        )
      : 99;

  const activeNotes =
    [...scenario.presenterNotesByPhase]
      .reverse()
      .find((p) => snapshot.coveragePct >= p.minProgress) ||
    scenario.presenterNotesByPhase[0];

  return (
    <div className="space-y-4">
      {/* KPI Strip — clearly labeled as sample scenario data */}
      <section
        aria-label="Client Demo KPI Summary"
        className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4 sm:p-5"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--wp-border)] pb-2.5">
          <div>
            <h2 className="text-base font-semibold text-[var(--wp-text)]">
              Executive Deployment Summary · {scenario.siteName}
            </h2>
            <p className="text-xs text-[var(--wp-text-muted)]">
              Sample simulated scenario metrics · Time savings shown are illustrative and consistent with publicly reported field results, not a project guarantee.
            </p>
          </div>
          <button
            type="button"
            data-tour="demo-generate-report"
            onClick={onGenerateReport}
            className="min-h-[40px] rounded-md bg-[var(--wp-nominal)] px-4 py-2 text-sm font-semibold text-[#081014] hover:opacity-90 whitespace-nowrap"
          >
            Generate Field Report
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3">
            <div className="text-xs text-[var(--wp-text-muted)]">
              Walk Time vs. Manual
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--wp-nominal)]">
              {automatedMinutes}m{' '}
              <span className="text-xs font-normal text-[var(--wp-text-muted)]">
                vs {scenario.manualBaselineMinutes}m
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
              ~{reductionPct}% faster (illustrative)
            </div>
          </div>

          <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3">
            <div className="text-xs text-[var(--wp-text-muted)]">
              Site Coverage
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--wp-text)]">
              {snapshot.coveragePct}%
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
              Live belief-map scan
            </div>
          </div>

          <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3">
            <div className="text-xs text-[var(--wp-text-muted)]">
              BIM Deviations Flagged
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--wp-caution)]">
              {snapshot.deviationsFlagged}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
              Caught before trade cover-up
            </div>
          </div>

          <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3">
            <div className="text-xs text-[var(--wp-text-muted)]">
              Field Issues Logged
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--wp-text)]">
              {issueCount}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
              Tracked with telemetry
            </div>
          </div>

          <div className="rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3">
            <div className="text-xs text-[var(--wp-text-muted)]">
              Fleet Uptime
            </div>
            <div className="mt-1 font-mono text-xl font-bold text-[var(--wp-nominal)]">
              {avgUptime}%
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
              Sample multi-robot run
            </div>
          </div>
        </div>
      </section>

      {/* Presenter Notes + Client Q&A Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Presenter Notes Drawer */}
        <section className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--wp-nominal)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[var(--wp-text)]">
                FAE Presenter Notes · {activeNotes.heading}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setNotesOpen((v) => !v)}
              className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
            >
              {notesOpen ? (
                <>
                  <span>Hide</span>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Show</span>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                </>
              )}
            </button>
          </div>

          {notesOpen ? (
            <ul className="mt-3 space-y-2 border-t border-[var(--wp-border)] pt-3 text-sm leading-relaxed text-[var(--wp-text)]">
              {activeNotes.talkingPoints.map((pt, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="font-mono text-xs text-[var(--wp-nominal)] mt-1">
                    0{i + 1}.
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* Client Q&A Cards */}
        <section className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquareQuote
              className="h-4 w-4 text-[var(--wp-belief)]"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-[var(--wp-text)]">
              Common Customer Questions (Public-Source Briefing)
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {CLIENT_QA_CARDS.map((card) => {
              const active = card.id === activeQaId;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveQaId(card.id)}
                  className={`min-h-[42px] rounded-md border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--wp-nominal)] bg-[var(--wp-nominal-bg)]'
                      : 'border-[var(--wp-border)] bg-[var(--wp-bg)] hover:border-[var(--wp-text-muted)]'
                  }`}
                >
                  <div className="font-mono text-[11px] text-[var(--wp-nominal)]">
                    {card.shortTag}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-[var(--wp-text)]">
                    {card.question}
                  </div>
                </button>
              );
            })}
          </div>

          {(() => {
            const selected =
              CLIENT_QA_CARDS.find((c) => c.id === activeQaId) ||
              CLIENT_QA_CARDS[0];
            return (
              <div className="mt-3 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3.5">
                <div className="text-xs font-semibold text-[var(--wp-text)]">
                  {selected.question}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--wp-text-muted)]">
                  {selected.answer}
                </p>
              </div>
            );
          })()}
        </section>
      </div>
    </div>
  );
};
