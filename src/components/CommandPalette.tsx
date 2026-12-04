import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

export interface CommandItem {
  id: string;
  group: string;
  label: string;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  commands: CommandItem[];
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  commands,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  if (!open) return null;

  const filtered = commands.filter(
    (c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.group.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-20"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-[var(--wp-border)] px-3.5 py-2.5">
          <Search className="h-4 w-4 text-[var(--wp-text-muted)]" aria-hidden="true" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to screen, robot, scenario, or action..."
            className="flex-1 bg-transparent text-sm text-[var(--wp-text)] outline-none placeholder:text-[var(--wp-text-muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded p-1 text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--wp-border)]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--wp-text-muted)]">
              No matching commands found.
            </div>
          ) : (
            filtered.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  cmd.action();
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-[var(--wp-panel-2)]"
              >
                <div>
                  <span className="font-mono text-[11px] text-[var(--wp-text-muted)] mr-2">
                    {cmd.group}
                  </span>
                  <span className="text-xs font-medium text-[var(--wp-text)]">
                    {cmd.label}
                  </span>
                </div>
                {cmd.shortcut ? (
                  <kbd className="rounded border border-[var(--wp-border)] bg-[var(--wp-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--wp-text-muted)]">
                    {cmd.shortcut}
                  </kbd>
                ) : null}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
