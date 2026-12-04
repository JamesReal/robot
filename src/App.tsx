import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudienceMode,
  DiagnosticResultRecord,
  FieldIssue,
  IssueStatus,
  MissionEvent,
  RobotState,
  ScreenId,
  SimulationSnapshot,
  ThemeMode,
} from './types';
import {
  DEPLOYMENT_SITES,
  INITIAL_READINESS_ITEMS,
} from './data/deployments';
import { SCENARIOS } from './data/scenarios';
import { INITIAL_ISSUES } from './data/diagnostics';
import { MissionSimulation } from './engine/simulation';
import { HeaderChrome } from './components/HeaderChrome';
import { DeploymentsView } from './components/DeploymentsView';
import { ReadinessView } from './components/ReadinessView';
import { MissionControlView } from './components/MissionControlView';
import { IssuesReportView } from './components/IssuesReportView';
import { IssueCaptureModal } from './components/IssueCaptureModal';
import { TriageView } from './components/TriageView';
import { CommandItem, CommandPalette } from './components/CommandPalette';
import { TOUR_STEPS, TourOverlay } from './components/TourOverlay';

function readPref<T extends string>(key: string, fallback: T): T {
  try {
    const val = window.localStorage.getItem(key);
    return (val as T) || fallback;
  } catch {
    return fallback;
  }
}

function writePref(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage errors in restricted iframes
  }
}

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('deployments');
  const [activeSiteId, setActiveSiteId] = useState<string>('phx-meridian');
  const [scenarioId, setScenarioId] = useState<string>('phoenix-construction');

  const [themeMode, setThemeMode] = useState<ThemeMode>(() =>
    readPref<ThemeMode>('wp_theme', 'night')
  );
  const [audienceMode, setAudienceMode] = useState<AudienceMode>('engineer');
  const [demoMode, setDemoMode] = useState<boolean>(false);

  const [seed, setSeed] = useState<number>(() => {
    const saved = readPref('wp_seed', '4207');
    const parsed = Number(saved);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 4207;
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [simSpeed, setSimSpeed] = useState<1 | 4 | 16>(4);
  const [selectedRobotId, setSelectedRobotId] = useState<string>('SPOT-07');
  const [decompTriggerKey, setDecompTriggerKey] = useState<number>(0);

  const [readinessItems, setReadinessItems] = useState(INITIAL_READINESS_ITEMS);
  const [issues, setIssues] = useState<FieldIssue[]>(INITIAL_ISSUES);
  const [issuesTab, setIssuesTab] = useState<'log' | 'board' | 'report'>('report');
  const [savedDiagnostics, setSavedDiagnostics] = useState<DiagnosticResultRecord[]>([]);
  const [issueDraft, setIssueDraft] = useState<Partial<FieldIssue> | null>(null);

  const [commandOpen, setCommandOpen] = useState<boolean>(false);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const activeScenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) || SCENARIOS[0],
    [scenarioId]
  );

  const simRef = useRef<MissionSimulation | null>(null);
  if (!simRef.current) {
    simRef.current = new MissionSimulation(activeScenario, seed);
  }

  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(() =>
    simRef.current!.cloneSnapshot()
  );

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Apply .dark class for Tailwind & CSS tokens
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'night') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    writePref('wp_theme', themeMode);
  }, [themeMode]);

  // Re-initialize simulation when scenario or seed changes
  const resetSimulation = useCallback(
    (nextScenarioId: string, nextSeed: number) => {
      const sc = SCENARIOS.find((s) => s.id === nextScenarioId) || SCENARIOS[0];
      simRef.current = new MissionSimulation(sc, nextSeed);
      setSnapshot(simRef.current.cloneSnapshot());
      setSelectedRobotId(sc.robots[0]?.id || 'SPOT-07');
      setDecompTriggerKey((k) => k + 1);
    },
    []
  );

  // Fixed-step 10Hz simulation loop
  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = simSpeed === 1 ? 100 : simSpeed === 4 ? 45 : 22;
    const stepsPerInterval = simSpeed === 16 ? 3 : simSpeed === 4 ? 2 : 1;

    const id = window.setInterval(() => {
      const sim = simRef.current;
      if (!sim) return;
      let snap = sim.cloneSnapshot();
      for (let i = 0; i < stepsPerInterval; i++) {
        snap = sim.step();
      }
      setSnapshot(snap);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [isPlaying, simSpeed]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, D for Demo Mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((v) => !v);
        return;
      }

      if (!isTyping && !issueDraft && !commandOpen && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDemoMode((prev) => {
          const next = !prev;
          if (next) setAudienceMode('stakeholder');
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [issueDraft, commandOpen]);

  const activeSite = useMemo(
    () =>
      DEPLOYMENT_SITES.find((s) => s.id === activeSiteId) || DEPLOYMENT_SITES[0],
    [activeSiteId]
  );

  const handleOpenSiteReadiness = (siteId: string) => {
    setActiveSiteId(siteId);
    const site = DEPLOYMENT_SITES.find((s) => s.id === siteId);
    if (site?.scenarioId && site.scenarioId !== scenarioId) {
      setScenarioId(site.scenarioId);
      resetSimulation(site.scenarioId, seed);
    }
    setScreen('readiness');
  };

  const handleOpenSiteMission = (siteId: string) => {
    setActiveSiteId(siteId);
    const site = DEPLOYMENT_SITES.find((s) => s.id === siteId);
    if (site?.scenarioId && site.scenarioId !== scenarioId) {
      setScenarioId(site.scenarioId);
      resetSimulation(site.scenarioId, seed);
    }
    setScreen('mission');
  };

  const handleSwitchScenario = (nextId: string) => {
    setScenarioId(nextId);
    const sc = SCENARIOS.find((s) => s.id === nextId);
    if (sc) setActiveSiteId(sc.siteId);
    resetSimulation(nextId, seed);
  };

  const handleToggleDemoMode = () => {
    setDemoMode((prev) => {
      const next = !prev;
      if (next) {
        setAudienceMode('stakeholder');
        if (screen === 'triage') setScreen('mission');
        notify('Client Demo Mode enabled (Stakeholder voice locked on).');
      } else {
        notify('Returned to FAE Operations Mode.');
      }
      return next;
    });
  };

  const handleOpenIssueFromEvent = (
    ev: MissionEvent,
    snapshotDataUrl?: string
  ) => {
    const lvl = activeScenario.levels[ev.level] || activeScenario.levels[0];
    const robot = snapshot.robots.find((r) => r.id === ev.robotId);
    setIssueDraft({
      eventId: ev.id,
      createdAt: `2026-12-03 ${ev.timestamp}`,
      siteId: activeScenario.siteId,
      siteName: activeScenario.siteName,
      title: ev.titleEngineer,
      severity: ev.severity,
      robotId: ev.robotId,
      firmware: robot?.firmware || '4.2.1-fa',
      cell: ev.cell,
      levelName: lvl.shortName,
      telemetrySnapshot: ev.bodyEngineer,
      clientImpact: ev.scheduleImpact,
      snapshotDataUrl,
    });
  };

  const handleOpenIssueFromRobot = (
    robot: RobotState,
    snapshotDataUrl?: string
  ) => {
    const lvl = activeScenario.levels[robot.level] || activeScenario.levels[0];
    setIssueDraft({
      createdAt: `2026-12-03 ${snapshot.clockTime}`,
      siteId: activeScenario.siteId,
      siteName: activeScenario.siteName,
      title: `${robot.id} field check · ${robot.lastCommand}`,
      severity: robot.riskLevel > 45 ? 'Caution' : 'Advisory',
      robotId: robot.id,
      firmware: robot.firmware,
      cell: { x: Math.round(robot.pos.x), y: Math.round(robot.pos.y) },
      levelName: lvl.shortName,
      telemetrySnapshot: `Batt ${Math.round(robot.battery)}% · Risk ${robot.riskLevel}% · μ=${robot.tractionEstimate.toFixed(2)}`,
      snapshotDataUrl,
    });
  };

  const nextIssueId = `FLD-${2042 + (issues.length - INITIAL_ISSUES.length)}`;

  // 90-second Guided Tour step executor
  const handleAdvanceTour = () => {
    if (tourStep === null) return;
    const next = tourStep + 1;
    if (next >= TOUR_STEPS.length) {
      setTourStep(null);
      return;
    }

    if (tourStep === 0) {
      // 0:00 -> 0:10 Open Phoenix Readiness
      handleOpenSiteReadiness('phx-meridian');
    } else if (tourStep === 1) {
      // 0:10 -> 0:20 Complete readiness items & launch Mission Control
      setReadinessItems((prev) => prev.map((i) => ({ ...i, checked: true })));
      setScenarioId('phoenix-construction');
      resetSimulation('phoenix-construction', seed);
      setSimSpeed(4);
      setIsPlaying(true);
      setScreen('mission');
    } else if (tourStep === 2) {
      // 0:20 -> 0:40 Fast-forward simulation past Wet Slab event (~110 ticks)
      const sim = simRef.current;
      if (sim) {
        while (sim.tick < 110) {
          sim.step();
        }
        setSnapshot(sim.cloneSnapshot());
      }
    } else if (tourStep === 3) {
      // 0:40 -> 0:55 Toggle Stakeholder View
      setAudienceMode('stakeholder');
    } else if (tourStep === 4) {
      // 0:55 -> 1:10 Open Issue pre-filled from Wet Slab event
      const wetEvt = snapshot.events.find((e) => e.id === 'evt-wet-slab') || snapshot.events[0];
      if (wetEvt) {
        handleOpenIssueFromEvent(wetEvt);
      }
    } else if (tourStep === 5) {
      // 1:10 -> 1:25 Close modal if open, enter Demo Mode
      setIssueDraft(null);
      setDemoMode(true);
      setAudienceMode('stakeholder');
      setScreen('mission');
    } else if (tourStep === 6) {
      // 1:25 -> End Generate Field Report
      setIssuesTab('report');
      setScreen('issues');
    }

    setTourStep(next);
  };

  const commands: CommandItem[] = [
    {
      id: 'nav-deployments',
      group: 'Screen',
      label: 'Go to Deployments Map',
      action: () => setScreen('deployments'),
    },
    {
      id: 'nav-readiness',
      group: 'Screen',
      label: 'Go to Pre-Deployment Readiness',
      action: () => setScreen('readiness'),
    },
    {
      id: 'nav-mission',
      group: 'Screen',
      label: 'Go to Mission Control',
      action: () => setScreen('mission'),
    },
    {
      id: 'nav-report',
      group: 'Screen',
      label: 'Generate / View Field Report',
      action: () => {
        setIssuesTab('report');
        setScreen('issues');
      },
    },
    {
      id: 'nav-board',
      group: 'Screen',
      label: 'Open Engineering Feedback Board',
      action: () => {
        setIssuesTab('board');
        setScreen('issues');
      },
    },
    {
      id: 'nav-triage',
      group: 'Screen',
      label: 'Open Triage Runbooks & Python Diagnostics',
      action: () => {
        setDemoMode(false);
        setScreen('triage');
      },
    },
    {
      id: 'act-demo',
      group: 'Mode',
      label: demoMode ? 'Exit Client Demo Mode' : 'Enter Client Demo Mode',
      shortcut: 'D',
      action: handleToggleDemoMode,
    },
    {
      id: 'act-voice',
      group: 'Voice',
      label:
        audienceMode === 'engineer'
          ? 'Switch to Stakeholder View'
          : 'Switch to Engineer View',
      action: () =>
        setAudienceMode((m) => (m === 'engineer' ? 'stakeholder' : 'engineer')),
    },
    {
      id: 'act-theme',
      group: 'Theme',
      label:
        themeMode === 'night'
          ? 'Enable Sunlight High-Contrast Mode'
          : 'Switch to Night-Ops Dark Mode',
      action: () =>
        setThemeMode((t) => (t === 'night' ? 'sunlight' : 'night')),
    },
    ...snapshot.robots.map((r) => ({
      id: `robot-${r.id}`,
      group: 'Robot',
      label: `Inspect ${r.id} (${r.platform})`,
      action: () => {
        setSelectedRobotId(r.id);
        setScreen('mission');
      },
    })),
    ...SCENARIOS.map((sc) => ({
      id: `sc-${sc.id}`,
      group: 'Scenario',
      label: `Load ${sc.cityState}: ${sc.siteName}`,
      action: () => {
        handleSwitchScenario(sc.id);
        setScreen('mission');
      },
    })),
  ];

  const effectiveAudience: AudienceMode = demoMode ? 'stakeholder' : audienceMode;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--wp-bg)] text-[var(--wp-text)]">
      <HeaderChrome
        activeScreen={screen}
        onSelectScreen={setScreen}
        activeSite={activeSite}
        clockTime={snapshot.clockTime}
        linkBanner={snapshot.linkBanner}
        syncPending={snapshot.syncPending}
        audienceMode={effectiveAudience}
        onToggleAudience={(m) => {
          if (!demoMode) setAudienceMode(m);
        }}
        themeMode={themeMode}
        onToggleTheme={() =>
          setThemeMode((t) => (t === 'night' ? 'sunlight' : 'night'))
        }
        demoMode={demoMode}
        onToggleDemoMode={handleToggleDemoMode}
        onOpenCommandPalette={() => setCommandOpen(true)}
        issueCount={issues.length}
      />

      <main className="flex-1">
        {screen === 'deployments' ? (
          <DeploymentsView
            sites={DEPLOYMENT_SITES}
            activeSiteId={activeSiteId}
            audienceMode={effectiveAudience}
            onOpenReadiness={handleOpenSiteReadiness}
            onOpenMission={handleOpenSiteMission}
            onStartTour={() => {
              setScreen('deployments');
              setTourStep(0);
            }}
          />
        ) : null}

        {screen === 'readiness' ? (
          <ReadinessView
            site={activeSite}
            allSites={DEPLOYMENT_SITES}
            onSelectSite={(id) => setActiveSiteId(id)}
            items={readinessItems}
            onToggleItem={(id) =>
              setReadinessItems((prev) =>
                prev.map((item) =>
                  item.id === id ? { ...item, checked: !item.checked } : item
                )
              )
            }
            onLaunchMission={() => handleOpenSiteMission(activeSiteId)}
            audienceMode={effectiveAudience}
          />
        ) : null}

        {screen === 'mission' ? (
          <MissionControlView
            scenario={activeScenario}
            allScenarios={SCENARIOS}
            onSwitchScenario={handleSwitchScenario}
            snapshot={snapshot}
            history={simRef.current?.history || [snapshot]}
            isPlaying={isPlaying}
            onTogglePlay={() => {
              const next = !isPlaying;
              setIsPlaying(next);
              if (simRef.current) {
                if (next) simRef.current.resumeAll();
                else simRef.current.pauseAll();
                setSnapshot(simRef.current.cloneSnapshot());
              }
            }}
            simSpeed={simSpeed}
            onChangeSpeed={setSimSpeed}
            seed={seed}
            onNewSeed={() => {
              const nextSeed = Math.floor(1000 + Math.random() * 8999);
              setSeed(nextSeed);
              writePref('wp_seed', String(nextSeed));
              resetSimulation(scenarioId, nextSeed);
              notify(`Simulation re-seeded (${nextSeed}).`);
            }}
            onRestartMission={() => resetSimulation(scenarioId, seed)}
            audienceMode={effectiveAudience}
            themeMode={themeMode}
            demoMode={demoMode}
            selectedRobotId={selectedRobotId}
            onSelectRobot={setSelectedRobotId}
            onRerouteRobot={(robotId, level, cell) => {
              if (simRef.current) {
                simRef.current.rerouteRobot(robotId, level, cell);
                setSnapshot(simRef.current.cloneSnapshot());
                notify(`Waypoint assigned to ${robotId} at (${cell.x}, ${cell.y}).`);
              }
            }}
            onReturnToDock={(robotId) => {
              if (simRef.current) {
                simRef.current.returnToDock(robotId);
                setSnapshot(simRef.current.cloneSnapshot());
                notify(`${robotId || 'Fleet'} returning to staging dock.`);
              }
            }}
            onManualNudge={(robotId, dx, dy) => {
              if (simRef.current) {
                simRef.current.manualNudge(robotId, dx, dy);
                setSnapshot(simRef.current.cloneSnapshot());
              }
            }}
            onEnterManualOverride={(robotId) => {
              if (simRef.current) {
                simRef.current.logManualOverrideEntry(robotId);
                setSnapshot(simRef.current.cloneSnapshot());
              }
            }}
            onAckEvent={(eventId) => {
              if (simRef.current) {
                simRef.current.acknowledgeEvent(eventId);
                setSnapshot(simRef.current.cloneSnapshot());
              }
            }}
            onToggleEventTranslation={(eventId) => {
              if (simRef.current) {
                simRef.current.toggleEventTranslation(eventId);
                setSnapshot(simRef.current.cloneSnapshot());
              }
            }}
            onResolveHitl={(eventId, decision) => {
              if (simRef.current) {
                simRef.current.resolveHitl(eventId, decision);
                setSnapshot(simRef.current.cloneSnapshot());
                notify(
                  decision === 'confirmed'
                    ? 'Panel reading confirmed. HUM-01 resumed.'
                    : 'Wrist camera retake completed (OCR conf 0.94). HUM-01 resumed.'
                );
              }
            }}
            onOpenIssueFromEvent={handleOpenIssueFromEvent}
            onOpenIssueFromRobot={handleOpenIssueFromRobot}
            issueCount={issues.length}
            onGenerateReport={() => {
              setIssuesTab('report');
              setScreen('issues');
            }}
            decompTriggerKey={decompTriggerKey}
          />
        ) : null}

        {screen === 'issues' ? (
          <IssuesReportView
            issues={issues}
            onMoveIssueStatus={(issueId, nextStatus: IssueStatus) => {
              setIssues((prev) =>
                prev.map((iss) =>
                  iss.id === issueId
                    ? {
                        ...iss,
                        status: nextStatus,
                        verificationNote:
                          nextStatus === 'Verified in Field'
                            ? 'Verified on active site walk by FAE on duty.'
                            : iss.verificationNote,
                      }
                    : iss
                )
              );
              notify(`${issueId} moved to ${nextStatus}.`);
            }}
            scenario={activeScenario}
            snapshot={snapshot}
            savedDiagnostics={savedDiagnostics}
            audienceMode={effectiveAudience}
            initialTab={issuesTab}
            onNotify={notify}
          />
        ) : null}

        {screen === 'triage' ? (
          <TriageView
            snapshot={snapshot}
            onSaveDiagnosticToReport={(rec) => {
              setSavedDiagnostics((prev) => [rec, ...prev]);
              notify(`Saved ${rec.title} to Field Report.`);
            }}
          />
        ) : null}
      </main>

      {/* Required Independence Disclaimer Footer on every screen */}
      <footer className="no-print mt-8 border-t border-[var(--wp-border)] bg-[var(--wp-panel)] px-4 py-3 text-xs text-[var(--wp-text-muted)] sm:px-6">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <span>
            Independent portfolio demo by James G. Real. Simulated data. Not
            affiliated with or endorsed by Field AI.
          </span>
          <span className="font-mono">
            Press Ctrl/Cmd+K for quick actions · Press D for Client Demo Mode
          </span>
        </div>
      </footer>

      {/* Modals & Overlays */}
      {issueDraft ? (
        <IssueCaptureModal
          draft={issueDraft}
          nextIssueId={nextIssueId}
          onSave={(record) => {
            setIssues((prev) => [record, ...prev]);
            setIssueDraft(null);
            notify(`Saved ${record.id} to Issue Log & Field Report.`);
          }}
          onClose={() => setIssueDraft(null)}
        />
      ) : null}

      <CommandPalette
        open={commandOpen}
        commands={commands}
        onClose={() => setCommandOpen(false)}
      />

      <TourOverlay
        stepIndex={tourStep}
        onAdvance={handleAdvanceTour}
        onClose={() => setTourStep(null)}
      />

      {/* In-app Toast */}
      {toast ? (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 left-4 z-50 rounded-md border border-[var(--wp-nominal)] bg-[var(--wp-panel)] px-4 py-2.5 text-xs font-medium text-[var(--wp-text)] shadow-lg"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
