import React, { useState } from 'react';
import { FieldIssue, Severity } from '../types';
import { X } from 'lucide-react';

interface IssueCaptureModalProps {
  draft: Partial<FieldIssue>;
  nextIssueId: string;
  onSave: (issue: FieldIssue) => void;
  onClose: () => void;
}

export const IssueCaptureModal: React.FC<IssueCaptureModalProps> = ({
  draft,
  nextIssueId,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(draft.title || '');
  const [severity, setSeverity] = useState<Severity>(draft.severity || 'Caution');
  const [repro, setRepro] = useState(
    draft.repro || 'Observed during autonomous overnight progress capture.'
  );
  const [clientImpact, setClientImpact] = useState(
    draft.clientImpact || 'Robot adapted autonomously; zero walk stoppage.'
  );
  const [workaround, setWorkaround] = useState(
    draft.workaround || 'Local costmap detour logged; verify during morning turnover.'
  );
  const [clientFeedback, setClientFeedback] = useState(
    draft.clientFeedback ||
      '"Good catch—glad it flagged the slab hazard before morning crew arrival." — Dale Whitaker'
  );
  const [owner, setOwner] = useState(draft.owner || 'Field Autonomy · P. Nair');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const record: FieldIssue = {
      id: nextIssueId,
      eventId: draft.eventId,
      createdAt: draft.createdAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
      siteId: draft.siteId || 'phx-meridian',
      siteName: draft.siteName || 'Meridian Medical Campus, Tower B',
      title: title.trim() || 'Field observation logged during deployment',
      severity,
      robotId: draft.robotId || 'SPOT-07',
      firmware: draft.firmware || '4.2.1-fa',
      cell: draft.cell || { x: 14, y: 5 },
      levelName: draft.levelName || 'L2 Slab',
      status: 'New',
      owner,
      ageLabel: 'Just now',
      repro,
      clientImpact,
      workaround,
      clientFeedback,
      telemetrySnapshot:
        draft.telemetrySnapshot || 'Traction 0.31 · Replan 410 ms · On-edge nominal',
      snapshotDataUrl: draft.snapshotDataUrl,
    };
    onSave(record);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Capture Field Issue"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5">
        <div className="flex items-center justify-between border-b border-[var(--wp-border)] pb-3">
          <div>
            <div className="font-mono text-xs font-semibold text-[var(--wp-nominal)]">
              One-Click Issue Capture · {nextIssueId}
            </div>
            <h2 className="text-base font-semibold text-[var(--wp-text)]">
              Log Field Observation & Telemetry Snapshot
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-[var(--wp-border)] text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Auto-filled telemetry header + Canvas Thumbnail */}
          <div className="grid grid-cols-1 gap-3 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-3 sm:grid-cols-12">
            <div className="space-y-1 text-xs sm:col-span-8">
              <div className="font-mono text-[var(--wp-text)]">
                {draft.robotId} · fw {draft.firmware} · {draft.levelName} ({draft.cell?.x},{' '}
                {draft.cell?.y})
              </div>
              <div className="font-mono text-[11px] text-[var(--wp-text-muted)]">
                Timestamp: {draft.createdAt}
              </div>
              <div className="font-mono text-[11px] text-[var(--wp-nominal)]">
                {draft.telemetrySnapshot}
              </div>
            </div>
            {draft.snapshotDataUrl ? (
              <div className="sm:col-span-4">
                <img
                  src={draft.snapshotDataUrl}
                  alt="Captured site belief-map snapshot"
                  className="h-20 w-full rounded border border-[var(--wp-border)] object-cover"
                />
              </div>
            ) : null}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Issue Title
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-sm text-[var(--wp-text)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Severity
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as Severity)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-sm text-[var(--wp-text)]"
              >
                <option value="Info">Info</option>
                <option value="Advisory">Advisory</option>
                <option value="Caution">Caution</option>
                <option value="Critical">Critical</option>
              </select>
            </label>

            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Engineering Owner
              <select
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-sm text-[var(--wp-text)]"
              >
                <option value="Field Autonomy · P. Nair">Field Autonomy · P. Nair</option>
                <option value="Dynamics · R. Silva">Dynamics · R. Silva</option>
                <option value="Perception · L. Park">Perception · L. Park</option>
                <option value="Comms & Edge · M. Chen">Comms & Edge · M. Chen</option>
              </select>
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Reproduction Steps
              <textarea
                rows={2}
                value={repro}
                onChange={(e) => setRepro(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-xs text-[var(--wp-text)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Client Impact
              <textarea
                rows={2}
                value={clientImpact}
                onChange={(e) => setClientImpact(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-xs text-[var(--wp-text)]"
              />
            </label>
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Field Workaround
              <textarea
                rows={2}
                value={workaround}
                onChange={(e) => setWorkaround(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-xs text-[var(--wp-text)]"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--wp-text)]">
              Client / Superintendent Comment (Verbatim)
              <textarea
                rows={2}
                data-tour="issue-client-comment"
                value={clientFeedback}
                onChange={(e) => setClientFeedback(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] px-3 py-2 text-xs text-[var(--wp-text)]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--wp-border)] pt-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-md border border-[var(--wp-border)] px-4 py-2 text-xs font-medium text-[var(--wp-text)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              data-tour="save-issue-btn"
              className="min-h-[40px] rounded-md bg-[var(--wp-nominal)] px-4 py-2 text-xs font-semibold text-[#081014]"
            >
              Save Issue ({nextIssueId})
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
