import React, { useState } from 'react';
import { AudienceMode, DeploymentSite, DeploymentStatus } from '../types';
import { TRAVEL_SEQUENCE_IDS } from '../data/deployments';
import { ArrowRight, Compass, Play, CheckCircle2, Clock, Plane } from 'lucide-react';

interface DeploymentsViewProps {
  sites: DeploymentSite[];
  activeSiteId: string;
  audienceMode: AudienceMode;
  onOpenReadiness: (siteId: string) => void;
  onOpenMission: (siteId: string) => void;
  onStartTour: () => void;
}

const US_OUTLINE_PATH =
  'M 95 92 L 220 78 L 365 82 L 515 86 L 620 112 L 710 118 L 800 105 L 875 76 L 915 112 L 892 162 L 858 195 L 840 245 L 812 292 L 785 335 L 775 398 L 758 438 L 732 418 L 712 365 L 655 375 L 598 392 L 555 415 L 505 442 L 455 405 L 405 412 L 352 385 L 282 378 L 210 355 L 145 315 L 105 245 L 88 165 Z';

function statusMeta(status: DeploymentStatus) {
  switch (status) {
    case 'On-site':
      return {
        color: 'var(--wp-nominal)',
        prefix: '●',
        label: 'On-site · Live',
      };
    case 'Travel':
      return {
        color: 'var(--wp-caution)',
        prefix: '▲',
        label: 'Travel Leg',
      };
    case 'Planning':
      return {
        color: 'var(--wp-belief)',
        prefix: '◆',
        label: 'Planning',
      };
    case 'Complete':
      return {
        color: 'var(--wp-text-muted)',
        prefix: '✓',
        label: 'Complete',
      };
  }
}

export const DeploymentsView: React.FC<DeploymentsViewProps> = ({
  sites,
  activeSiteId,
  audienceMode,
  onOpenReadiness,
  onOpenMission,
  onStartTour,
}) => {
  const [verticalFilter, setVerticalFilter] = useState<string>('All');
  const [hoveredSiteId, setHoveredSiteId] = useState<string | null>(null);

  const filteredSites =
    verticalFilter === 'All'
      ? sites
      : sites.filter((s) => s.vertical === verticalFilter);

  const travelSites = TRAVEL_SEQUENCE_IDS.map((id) =>
    sites.find((s) => s.id === id)
  ).filter((s): s is DeploymentSite => Boolean(s));

  const routePathD = travelSites
    .map((s, idx) =>
      `${idx === 0 ? 'M' : 'L'} ${s.coordinates.x} ${s.coordinates.y}`
    )
    .join(' ');

  const liveSite = sites.find((s) => s.status === 'On-site') || sites[0];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6">
      {/* Top Intro & Action Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-border)] pb-5">
        <div className="max-w-2xl space-y-1.5">
          <div className="text-xs font-medium tracking-wider uppercase text-[var(--wp-text-muted)]">
            Field Operations Overview · U.S. Deployment Network
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--wp-text)] sm:text-3xl text-balance">
            {audienceMode === 'engineer'
              ? 'Active Fleet Deployments & Travel Sequence'
              : 'Active Customer Sites & Overnight Inspection Schedule'}
          </h1>
          <p className="text-sm text-[var(--wp-text-muted)]">
            {audienceMode === 'engineer'
              ? 'Select a deployment site to inspect pre-deployment readiness, or enter live Mission Control for Phoenix Tower B.'
              : 'Six U.S. project sites across construction, energy, and underground infrastructure. Tonight’s live autonomous walk is active in Phoenix.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onStartTour}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] px-4 py-2 text-sm font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)] whitespace-nowrap shrink-0"
          >
            <Compass className="h-4 w-4 text-[var(--wp-nominal)]" aria-hidden="true" />
            <span>Take the 90s Tour</span>
          </button>

          <button
            type="button"
            data-tour="launch-live-site"
            onClick={() => onOpenMission(liveSite.id)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-md bg-[var(--wp-nominal)] px-4 py-2 text-sm font-semibold text-[#081014] hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Open Live Mission ({liveSite.city}, {liveSite.state})</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: U.S. Vector Map + Right Deployment List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Left: Simplified SVG U.S. Map */}
        <section
          aria-label="U.S. Deployment Map"
          className="flex flex-col justify-between rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4 lg:col-span-7"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--wp-text)]">
                Continental Travel Corridor & Site Status
              </h2>
              <p className="text-xs text-[var(--wp-text-muted)]">
                Route sequence: PHX (On-site) → PIT (Thu) → CMH (Mon) → IAD (Dec 14)
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--wp-text-muted)]">
              <span className="font-mono text-[var(--wp-nominal)]">● On-site</span>
              <span className="font-mono text-[var(--wp-caution)]">▲ Travel</span>
              <span className="font-mono text-[var(--wp-belief)]">◆ Planning</span>
              <span className="font-mono">✓ Complete</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-md border border-[var(--wp-border)] bg-[var(--wp-canvas-bg)]">
            <svg
              viewBox="0 0 1000 500"
              className="h-auto w-full select-none"
              role="img"
              aria-label="Map of six U.S. robotics deployment sites and FAE travel route"
            >
              {/* Coordinate Grid */}
              <defs>
                <pattern
                  id="us-grid"
                  width="50"
                  height="50"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 50 0 L 0 0 0 50"
                    fill="none"
                    stroke="var(--wp-border)"
                    strokeWidth="0.6"
                    opacity="0.55"
                  />
                </pattern>
                <pattern
                  id="us-dots"
                  width="16"
                  height="16"
                  patternUnits="userSpaceOnUse"
                >
                  <circle
                    cx="8"
                    cy="8"
                    r="1.2"
                    fill="var(--wp-text-muted)"
                    opacity="0.22"
                  />
                </pattern>
              </defs>

              <rect width="1000" height="500" fill="url(#us-grid)" />

              {/* Simplified U.S. landmass polygon + dot matrix fill */}
              <path
                d={US_OUTLINE_PATH}
                fill="var(--wp-panel)"
                stroke="var(--wp-border)"
                strokeWidth="2"
              />
              <path d={US_OUTLINE_PATH} fill="url(#us-dots)" />

              {/* Travel sequence dashed route line */}
              <path
                d={routePathD}
                fill="none"
                stroke="var(--wp-caution)"
                strokeWidth="2.2"
                strokeDasharray="7 6"
                opacity="0.85"
              />

              {/* Site Pins */}
              {sites.map((site) => {
                const meta = statusMeta(site.status);
                const isSelected = site.id === activeSiteId;
                const isHovered = site.id === hoveredSiteId;
                const isLive = site.status === 'On-site';

                return (
                  <g
                    key={site.id}
                    transform={`translate(${site.coordinates.x}, ${site.coordinates.y})`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredSiteId(site.id)}
                    onMouseLeave={() => setHoveredSiteId(null)}
                    onClick={() =>
                      isLive ? onOpenMission(site.id) : onOpenReadiness(site.id)
                    }
                  >
                    {isLive ? (
                      <circle
                        r="18"
                        fill="none"
                        stroke="var(--wp-nominal)"
                        strokeWidth="1.5"
                        opacity="0.45"
                      />
                    ) : null}

                    <circle
                      r={isSelected || isHovered ? 10 : 7.5}
                      fill={meta.color}
                      stroke="var(--wp-bg)"
                      strokeWidth="2.5"
                    />

                    {/* Crisp City/Site Label */}
                    <g transform="translate(14, -6)">
                      <rect
                        x="-4"
                        y="-12"
                        width={site.city.length * 7.2 + 46}
                        height="22"
                        rx="3"
                        fill="var(--wp-panel)"
                        stroke={
                          isSelected || isHovered
                            ? meta.color
                            : 'var(--wp-border)'
                        }
                        strokeWidth="1"
                        opacity="0.95"
                      />
                      <text
                        x="3"
                        y="3"
                        fill="var(--wp-text)"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="600"
                      >
                        {site.city}, {site.state}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Bottom Summary Metrics Row */}
          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[var(--wp-border)] pt-3 sm:grid-cols-4">
            <div>
              <div className="text-xs text-[var(--wp-text-muted)]">Active Sites</div>
              <div className="font-mono text-lg font-semibold text-[var(--wp-text)]">
                6 U.S.
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--wp-text-muted)]">Fleet Assigned</div>
              <div className="font-mono text-lg font-semibold text-[var(--wp-text)]">
                3 Platforms
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--wp-text-muted)]">Travel ID Check</div>
              <div className="font-mono text-lg font-semibold text-[var(--wp-nominal)]">
                ✓ REAL ID + PP
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--wp-text-muted)]">Next Leg</div>
              <div className="font-mono text-lg font-semibold text-[var(--wp-text)]">
                PHX → PIT
              </div>
            </div>
          </div>
        </section>

        {/* Right: Deployment List */}
        <section
          aria-label="Deployment sites list"
          className="flex flex-col rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4 lg:col-span-5"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--wp-text)]">
              Deployment Queue ({filteredSites.length})
            </h2>
            <div className="flex items-center gap-1 rounded-md border border-[var(--wp-border)] bg-[var(--wp-bg)] p-0.5">
              {['All', 'Construction', 'Energy', 'Underground'].map((vert) => (
                <button
                  key={vert}
                  type="button"
                  onClick={() => setVerticalFilter(vert)}
                  className={`min-h-[30px] rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    verticalFilter === vert
                      ? 'bg-[var(--wp-panel-2)] text-[var(--wp-text)]'
                      : 'text-[var(--wp-text-muted)] hover:text-[var(--wp-text)]'
                  }`}
                >
                  {vert}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 divide-y divide-[var(--wp-border)]">
            {filteredSites.map((site) => {
              const meta = statusMeta(site.status);
              const isLive = site.status === 'On-site';
              return (
                <div
                  key={site.id}
                  onMouseEnter={() => setHoveredSiteId(site.id)}
                  onMouseLeave={() => setHoveredSiteId(null)}
                  className="py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wp-text-muted)]">
                        <span
                          className="font-mono font-semibold"
                          style={{ color: meta.color }}
                        >
                          {meta.prefix} {meta.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{site.vertical}</span>
                        <span aria-hidden="true">·</span>
                        <span>{site.customer}</span>
                      </div>

                      <h3 className="text-sm font-semibold text-[var(--wp-text)]">
                        {site.siteName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--wp-text-muted)]">
                        <span>
                          {site.city}, {site.state}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[var(--wp-text)]">
                          {site.fleet.join(' / ')}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--wp-text-muted)]">
                        {site.nextMilestone}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <div className="text-right">
                        <div className="font-mono text-sm font-semibold text-[var(--wp-text)]">
                          {site.readiness}%
                        </div>
                        <div className="text-[11px] text-[var(--wp-text-muted)]">
                          Readiness
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenReadiness(site.id)}
                          data-tour={isLive ? 'phoenix-readiness-btn' : undefined}
                          className="min-h-[34px] rounded border border-[var(--wp-border)] bg-[var(--wp-panel-2)] px-2.5 py-1 text-xs font-medium text-[var(--wp-text)] hover:border-[var(--wp-nominal)] whitespace-nowrap"
                        >
                          Readiness
                        </button>
                        {site.scenarioId ? (
                          <button
                            type="button"
                            onClick={() => onOpenMission(site.id)}
                            className={`inline-flex min-h-[34px] items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                              isLive
                                ? 'bg-[var(--wp-nominal)] text-[#081014]'
                                : 'border border-[var(--wp-border)] bg-[var(--wp-panel)] text-[var(--wp-text)] hover:border-[var(--wp-nominal)]'
                            }`}
                          >
                            <span>{isLive ? 'Mission' : 'Sim'}</span>
                            <ArrowRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--wp-border)] pt-3 text-xs text-[var(--wp-text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Plane className="h-3.5 w-3.5 text-[var(--wp-caution)]" aria-hidden="true" />
              Next flight: PHX → PIT · Dec 05
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Window: {liveSite.window}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--wp-nominal)]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              On-edge ready
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};
