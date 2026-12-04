import React from 'react';
import {
  AudienceMode,
  DeploymentSite,
  ScreenId,
  ThemeMode,
} from '../types';
import { Command, Sun, Moon, Presentation } from 'lucide-react';

interface HeaderChromeProps {
  activeScreen: ScreenId;
  onSelectScreen: (screen: ScreenId) => void;
  activeSite: DeploymentSite;
  clockTime: string;
  linkBanner: string;
  syncPending: boolean;
  audienceMode: AudienceMode;
  onToggleAudience: (mode: AudienceMode) => void;
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  demoMode: boolean;
  onToggleDemoMode: () => void;
  onOpenCommandPalette: () => void;
  issueCount: number;
}

const NAV_ITEMS: Array<{ id: ScreenId; label: string }> = [
  { id: 'deployments', label: 'Deployments' },
  { id: 'readiness', label: 'Readiness' },
  { id: 'mission', label: 'Mission Control' },
  { id: 'issues', label: 'Issues & Report' },
  { id: 'triage', label: 'Diagnostics' },
];

export const HeaderChrome: React.FC<HeaderChromeProps> = ({
  activeScreen,
  onSelectScreen,
  activeSite,
  clockTime,
  linkBanner,
  syncPending,
  audienceMode,
  onToggleAudience,
  themeMode,
  onToggleTheme,
  demoMode,
  onToggleDemoMode,
  onOpenCommandPalette,
  issueCount,
}) => {
  return (
    <div className="no-print sticky top-0 z-30 border-b border-[var(--wp-border)] bg-[var(--wp-panel)]">
      {/* 3-Zone Top Bar Contract */}
      <header className="mx-auto flex max-w-[1600px] items-center justify-between gap-8 px-4 py-2.5 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectScreen('deployments')}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wp-nominal)]"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect
              x="2"
              y="2"
              width="20"
              height="20"
              rx="3"
              stroke="var(--wp-nominal)"
              strokeWidth="1.75"
            />
            <path
              d="M6.5 8.5L10 15.5L12 11.5L14 15.5L17.5 8.5"
              stroke="var(--wp-text)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="6.2" r="1.3" fill="var(--wp-nominal)" />
          </svg>
          <span className="text-base font-semibold tracking-tight text-[var(--wp-text)]">
            Waypoint
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.filter((item) =>
            demoMode ? item.id !== 'triage' : true
          ).map((item) => {
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectScreen(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wp-nominal)] ${
                  isActive
                    ? 'text-[var(--wp-nominal)]'
                    : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                }`}
              >
                {item.label}
                {item.id === 'issues' && issueCount > 0 ? (
                  <span className="ml-1.5 font-mono text-xs text-[var(--wp-text-muted)]">
                    ({issueCount})
                  </span>
                ) : null}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] h-[2px] bg-[var(--wp-nominal)]"
                  />
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleDemoMode}
            data-tour="demo-mode-btn"
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-md border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wp-nominal)] ${
              demoMode
                ? 'border-[var(--wp-nominal)] bg-[var(--wp-nominal)] text-[#081014]'
                : 'border-[var(--wp-border)] bg-[var(--wp-panel-2)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]'
            }`}
          >
            <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{demoMode ? 'Exit Demo Mode' : 'Client Demo Mode'}</span>
            <kbd className="hidden sm:inline font-mono text-[11px] opacity-75">
              D
            </kbd>
          </button>
        </div>
      </header>

      {/* Mobile Navigation Row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-[var(--wp-border)] px-4 py-1.5"
      >
        {NAV_ITEMS.filter((item) =>
          demoMode ? item.id !== 'triage' : true
        ).map((item) => {
          const isActive = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScreen(item.id)}
              className={`min-h-[36px] text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-[var(--wp-nominal)] underline underline-offset-4'
                  : 'text-[var(--wp-text-muted)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Operational Telemetry Context Strip */}
      <div className="border-t border-[var(--wp-border)] bg-[var(--wp-bg)] px-4 py-1.5 sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
          {/* Left: Site, 24h Local Clock, Operator, Link State */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--wp-text-muted)]">
            <span className="font-medium text-[var(--wp-text)]">
              {activeSite.siteName}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {activeSite.city}, {activeSite.state}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[var(--wp-text)]">{clockTime}</span>
            <span aria-hidden="true">·</span>
            <span>FAE on duty: James G. Real</span>
            <span aria-hidden="true">·</span>
            <span
              className={`font-mono ${
                syncPending
                  ? 'text-[var(--wp-caution)]'
                  : 'text-[var(--wp-nominal)]'
              }`}
            >
              {syncPending ? '▲ ' : '● '}
              {linkBanner}
            </span>
          </div>

          {/* Right: Engineer / Stakeholder Toggle, Sunlight Toggle, Cmd+K */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Engineer / Stakeholder Voice Switch */}
            <div
              role="group"
              aria-label="Communication register"
              data-tour="audience-toggle"
              className="inline-flex items-center rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] p-0.5"
            >
              <button
                type="button"
                disabled={demoMode}
                onClick={() => onToggleAudience('engineer')}
                className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  audienceMode === 'engineer'
                    ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                    : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                } ${demoMode ? 'opacity-45 cursor-not-allowed' : ''}`}
              >
                Engineer View
              </button>
              <button
                type="button"
                onClick={() => onToggleAudience('stakeholder')}
                className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  audienceMode === 'stakeholder'
                    ? 'bg-[var(--wp-nominal)] text-[#081014]'
                    : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                }`}
              >
                Stakeholder View
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              title="Toggle Night-Ops / Sunlight high-contrast theme"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2.5 py-1 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)] whitespace-nowrap shrink-0"
            >
              {themeMode === 'night' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-[var(--wp-caution)]" aria-hidden="true" />
                  <span>Sunlight</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-[var(--wp-belief)]" aria-hidden="true" />
                  <span>Night-Ops</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Open Command Palette (Ctrl/Cmd + K)"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] px-2.5 py-1 text-xs font-medium text-[var(--wp-text-muted)] hover:text-[var(--wp-text)] hover:border-[var(--wp-nominal)] whitespace-nowrap shrink-0"
            >
              <Command className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-mono">K</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
