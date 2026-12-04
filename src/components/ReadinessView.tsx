import React from 'react';
import { AudienceMode, DeploymentSite, ReadinessItem } from '../types';
import { TRAVEL_ID_RECORDS } from '../data/deployments';
import { CheckSquare, Square, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';

interface ReadinessViewProps {
  site: DeploymentSite;
  allSites: DeploymentSite[];
  onSelectSite: (siteId: string) => void;
  items: ReadinessItem[];
  onToggleItem: (id: string) => void;
  onLaunchMission: () => void;
  audienceMode: AudienceMode;
}

const CATEGORIES: ReadinessItem['category'][] = [
  'Site Access',
  'Connectivity & Compute',
  'Calibration',
  'Authorization',
  'Equipment Manifest',
  'Travel Packet',
];

export const ReadinessView: React.FC<ReadinessViewProps> = ({
  site,
  allSites,
  onSelectSite,
  items,
  onToggleItem,
  onLaunchMission,
  audienceMode,
}) => {
  const checkedCount = items.filter((i) => i.checked).length;
  const pct = Math.round((checkedCount / Math.max(1, items.length)) * 100);
  const isReady = pct === 100;

  // Ring geometry
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  // Platform selection reasoning based on site traits
  const recommendations = [
    {
      robot: 'SPOT-07 (Quadruped)',
      fit: 'Primary Inspector',
      reason: site.siteTraits.hasStairs
        ? 'Selected for concrete stair cores, uneven slab curing zones, and dynamic traction adaptation.'
        : 'Selected for stable ground traversal across gravel/concrete bays with 360° LiDAR.',
    },
    {
      robot: 'AERO-03 (Quadrotor)',
      fit: site.siteTraits.overheadExposure ? 'Roof & Canopy' : 'Standby',
      reason: site.siteTraits.overheadExposure
        ? 'Selected for roof deck, parapet elevations, and overhead structural clearance without lift staging.'
        : 'Held in staging case; enclosed bore geometry favors ground locomotion.',
    },
    {
      robot: 'HUM-01 (Humanoid)',
      fit: site.siteTraits.longDwellPanelChecks ? 'Panel & Switchgear' : 'Standby',
      reason: site.siteTraits.longDwellPanelChecks
        ? 'Selected for generator yard breaker checks requiring eye-level optics and articulated wrist angles.'
        : 'Not required for this site profile; assigned to Phoenix & Ashburn builds.',
    },
  ];

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6">
      {/* Header + Site Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--wp-border)] pb-5">
        <div className="space-y-1.5">
          <div className="text-xs font-medium tracking-wider uppercase text-[var(--wp-text-muted)]">
            Pre-Deployment Readiness · {site.customer}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--wp-text)]">
            {site.siteName} ({site.city}, {site.state})
          </h1>
          <p className="text-sm text-[var(--wp-text-muted)]">
            {audienceMode === 'engineer'
              ? 'Verify site access, sensor extrinsics, on-edge compute offline boot, Pelican manifest, and travel ID compliance before launch.'
              : 'Interactive pre-flight checklist ensuring every robot, safety briefing, and field kit item is verified before tonight’s autonomous walk.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-xs text-[var(--wp-text-muted)]">
            Site
            <select
              value={site.id}
              onChange={(e) => onSelectSite(e.target.value)}
              className="ml-2 min-h-[40px] rounded-md border border-[var(--wp-border)] bg-[var(--wp-panel)] px-3 py-1.5 text-sm text-[var(--wp-text)]"
            >
              {allSites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.city}, {s.state} — {s.siteName}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            data-tour="launch-mission-btn"
            onClick={onLaunchMission}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isReady
                ? 'bg-[var(--wp-nominal)] text-[#081014]'
                : 'border border-[var(--wp-nominal)] bg-[var(--wp-nominal-bg)] text-[var(--wp-nominal)] hover:bg-[var(--wp-nominal)] hover:text-[#081014]'
            }`}
          >
            <span>{isReady ? 'Launch Overnight Mission' : 'Proceed to Mission Control'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Grid: Readiness Ring + Platform Selection + Travel ID Check */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Readiness Ring Card */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-6 text-center lg:col-span-3">
          <div className="relative flex items-center justify-center">
            <svg width="148" height="148" viewBox="0 0 148 148">
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke="var(--wp-border)"
                strokeWidth="10"
              />
              <circle
                cx="74"
                cy="74"
                r={radius}
                fill="none"
                stroke={isReady ? 'var(--wp-nominal)' : 'var(--wp-caution)'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                transform="rotate(-90 74 74)"
                style={{ transition: 'stroke-dashoffset 220ms ease, stroke 220ms ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold text-[var(--wp-text)]">
                {pct}%
              </span>
              <span
                className="font-mono text-xs font-semibold"
                style={{
                  color: isReady ? 'var(--wp-nominal)' : 'var(--wp-caution)',
                }}
              >
                {isReady ? '● FIELD-READY' : '▲ PENDING'}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <div className="font-mono text-sm font-medium text-[var(--wp-text)]">
              {checkedCount} / {items.length} checks verified
            </div>
            <p className="text-xs text-[var(--wp-text-muted)]">
              {isReady
                ? 'All gates cleared. Fleet authorized for autonomous overnight deployment.'
                : 'Check remaining items below to turn readiness nominal (100%).'}
            </p>
          </div>
        </div>

        {/* Robot Platform Selection Rationale */}
        <div className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--wp-text)]">
              Heterogeneous Fleet Selection Rationale
            </h2>
            <span className="font-mono text-xs text-[var(--wp-text-muted)]">
              {site.siteTraits.gpsDenied ? 'GPS-Denied' : 'GNSS Available'} ·{' '}
              {site.siteTraits.hasStairs ? 'Stairs Present' : 'Flat Grade'}
            </span>
          </div>

          <div className="divide-y divide-[var(--wp-border)]">
            {recommendations.map((rec) => (
              <div key={rec.robot} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--wp-text)]">
                    {rec.robot}
                  </span>
                  <span className="font-mono text-xs text-[var(--wp-nominal)]">
                    {rec.fit}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[var(--wp-text-muted)]">
                  {rec.reason}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Travel ID & Credential Check */}
        <div className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-5 lg:col-span-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--wp-text)]">
              FAE Travel Packet & ID Compliance
            </h2>
            <span className="font-mono text-xs text-[var(--wp-nominal)]">
              ● Domestic & Fed Ready
            </span>
          </div>

          <div className="divide-y divide-[var(--wp-border)]">
            {TRAVEL_ID_RECORDS.map((rec) => {
              const ok = rec.status === 'Verified';
              return (
                <div key={rec.id} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--wp-text)]">
                      {rec.document}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-mono text-xs font-semibold"
                      style={{
                        color: ok ? 'var(--wp-nominal)' : 'var(--wp-caution)',
                      }}
                    >
                      {ok ? (
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {rec.status}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between font-mono text-[11px] text-[var(--wp-text-muted)]">
                    <span>{rec.numberMasked}</span>
                    <span>Exp: {rec.expiry}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--wp-text-muted)]">
                    {rec.note}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Checklist Categories */}
      <div
        data-tour="readiness-checklist"
        className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
      >
        {CATEGORIES.map((category) => {
          const catItems = items.filter((i) => i.category === category);
          const catDone = catItems.filter((i) => i.checked).length;
          return (
            <section
              key={category}
              className="rounded-lg border border-[var(--wp-border)] bg-[var(--wp-panel)] p-4"
            >
              <div className="mb-3 flex items-center justify-between border-b border-[var(--wp-border)] pb-2">
                <h3 className="text-sm font-semibold text-[var(--wp-text)]">
                  {category}
                </h3>
                <span
                  className="font-mono text-xs font-semibold"
                  style={{
                    color:
                      catDone === catItems.length
                        ? 'var(--wp-nominal)'
                        : 'var(--wp-caution)',
                  }}
                >
                  {catDone}/{catItems.length}
                </span>
              </div>

              <div className="space-y-2.5">
                {catItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleItem(item.id)}
                    className="flex w-full items-start gap-2.5 rounded-md p-2 text-left transition-colors hover:bg-[var(--wp-panel-2)] focus-visible:outline-2 focus-visible:outline-[var(--wp-nominal)]"
                  >
                    {item.checked ? (
                      <CheckSquare
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--wp-nominal)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Square
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--wp-caution)]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-medium ${
                          item.checked
                            ? 'text-[var(--wp-text)]'
                            : 'text-[var(--wp-caution)]'
                        }`}
                      >
                        {item.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[var(--wp-text-muted)]">
                        {item.detail}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
