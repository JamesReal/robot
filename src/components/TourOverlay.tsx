import React from 'react';
import { ArrowRight, X, CheckCircle2 } from 'lucide-react';

export interface TourStep {
  index: number;
  timecode: string;
  title: string;
  body: string;
  actionLabel: string;
}

export const TOUR_STEPS: TourStep[] = [
  {
    index: 0,
    timecode: '0:00',
    title: 'Six U.S. deployments — tonight’s is Phoenix',
    body: 'Track active and upcoming field sites across the U.S. along with your travel sequence. Let’s inspect Phoenix Tower B’s pre-deployment readiness.',
    actionLabel: 'Open Phoenix Readiness',
  },
  {
    index: 1,
    timecode: '0:10',
    title: 'Pre-Deployment Readiness & Travel ID Check',
    body: 'The ring tracks site access, sensor calibration, Pelican cases, and REAL ID / Passport status. We’ll clear the remaining items to hit 100% and launch.',
    actionLabel: 'Complete Checks & Launch Mission',
  },
  {
    index: 2,
    timecode: '0:20',
    title: 'Multiagent Task Split & Live Belief Map',
    body: 'Watch one high-level objective decompose across SPOT-07, AERO-03, and HUM-01 as the belief map resolves from unknown fog without GPS or CAD paths.',
    actionLabel: 'Advance to Wet Slab Event',
  },
  {
    index: 3,
    timecode: '0:40',
    title: 'Engineer / Stakeholder Translation',
    body: 'When SPOT-07 detects wet concrete, toggle Stakeholder View to translate traction telemetry into plain operational impact for the client.',
    actionLabel: 'Switch to Stakeholder Voice',
  },
  {
    index: 4,
    timecode: '0:55',
    title: 'One-Click Issue Capture',
    body: 'From any event, Open Issue pre-fills timestamp, cell, firmware, telemetry, and a map thumbnail so the FAE can attach client feedback cleanly.',
    actionLabel: 'Preview Issue Capture',
  },
  {
    index: 5,
    timecode: '1:10',
    title: 'Client Demo Mode',
    body: 'Press D anytime for Demo Mode: calmer type, sample KPI strip, live presenter notes, and honest public-info customer Q&A cards.',
    actionLabel: 'Enter Demo Mode',
  },
  {
    index: 6,
    timecode: '1:25',
    title: 'Auto-Generated Printable Field Report',
    body: 'Every coverage stat, BIM deviation, logged issue, and client quote reconciles into a clean deliverable ready for morning turnover.',
    actionLabel: 'Generate Field Report',
  },
  {
    index: 7,
    timecode: 'End',
    title: 'Tour Complete',
    body: 'This is how I would run a deployment: clear to the client, precise for engineering.',
    actionLabel: 'Finish Tour',
  },
];

interface TourOverlayProps {
  stepIndex: number | null;
  onAdvance: () => void;
  onClose: () => void;
}

export const TourOverlay: React.FC<TourOverlayProps> = ({
  stepIndex,
  onAdvance,
  onClose,
}) => {
  if (stepIndex === null) return null;
  const step = TOUR_STEPS[stepIndex];
  if (!step) return null;
  const isClosing = stepIndex === TOUR_STEPS.length - 1;

  return (
    <aside
      aria-label="90-second guided tour"
      className="no-print fixed right-4 bottom-4 z-40 w-[calc(100vw-2rem)] max-w-md rounded-lg border border-[var(--wp-nominal)] bg-[var(--wp-panel)] p-4 shadow-xl"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--wp-nominal)]">
          <span>
            Tour {stepIndex + 1}/{TOUR_STEPS.length}
          </span>
          <span aria-hidden="true">·</span>
          <span>{step.timecode}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Exit guided tour"
          className="rounded p-1 text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h3 className="mt-2 flex items-center gap-2 text-sm font-semibold text-[var(--wp-text)]">
        {isClosing ? (
          <CheckCircle2 className="h-4 w-4 text-[var(--wp-nominal)]" aria-hidden="true" />
        ) : null}
        <span>{step.title}</span>
      </h3>

      <p className="mt-1.5 text-xs leading-relaxed text-[var(--wp-text-muted)]">
        {step.body}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--wp-border)] pt-3">
        <button
          type="button"
          onClick={onClose}
          className="min-h-[34px] rounded px-2.5 py-1 text-xs text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
        >
          {isClosing ? 'Close' : 'Skip Tour'}
        </button>
        <button
          type="button"
          onClick={onAdvance}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-[var(--wp-nominal)] px-3.5 py-1.5 text-xs font-semibold text-[#081014]"
        >
          <span>{step.actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
};
