# Waypoint: Demo App Spec for Field AI (Field Application Engineer)

Built for: James G. Real, applying to Field AI's Field Application Engineer role. Hand this whole document to the AI that will build the app.

## 0. Instructions to the builder AI

Build the app described below as a polished, deployable demo. It must look like real internal tooling used by a field engineer on a live robotics deployment, not a marketing page and not a tutorial toy. Everything runs on simulated data, but the simulation should be convincing: realistic telemetry, timestamps, IDs, edge cases, and a few things going wrong on purpose.

Priorities, in order:

1. The first 60 seconds must be impressive without any instructions.
2. Every feature must map to a bullet in the job posting (Section 2).
3. It must feel real: dense but organized UI, live-updating numbers, believable domain language.
4. It must be honest: clearly labeled as an independent portfolio demo with simulated data (Section 13).

If the full scope is too big for one build, ship Tier 1 completely and well (Section 11) before touching Tier 2 or 3.

## 1. The concept in one paragraph

**Waypoint** is the field engineer's console for a multi-robot deployment. It follows one Field Application Engineer through the full job: getting ready to travel to a site, deploying a mixed fleet (a drone, a quadruped, and a humanoid), supervising an autonomous mission as it unfolds, handling the moments where the environment surprises the robots, explaining what is happening to a non-technical client in real time, and turning the day's events into a clean field report that engineering can act on. The central idea is that the FAE is the human bridge between robots, engineers, and customers, and Waypoint shows what that bridge looks like when it is run well.

## 2. Why this app: mapping to the job posting

- **Deploy and operate robotic systems in the field, support testing and data collection.** Mission Control with a live multi-robot simulation, plus Pre-Deployment Readiness.
- **Supervise remote operations and assist during client presentations and demos.** Supervisory controls on Mission Control, plus Client Demo Mode.
- **Facilitate clear communication between engineers and non-technical stakeholders.** The Engineer / Stakeholder translation toggle on every event, plus client Q&A cards.
- **Document technical issues, test results, and client feedback in detail.** One-click issue capture and the auto-generated Field Report.
- **Troubleshoot hardware and software issues and improve workflow.** Triage Runbooks with a sensor-health panel and a Python diagnostics console.
- **Collaborate with cross-functional teams.** The Engineering Feedback Board that closes the loop from field issue to verified fix.
- **Travel to project sites around the U.S.; passport and REAL ID preferred.** The Deployments map and a Travel Readiness checklist (including ID status).
- **Basic coding and scripting (Python).** Visible, runnable-looking Python diagnostic scripts inside the app.
- **Familiarity with basic electronics, sensors, and robotic subsystems.** Sensor health panel (LiDAR, camera, radar, IMU, edge compute, battery, motors).

## 3. Field AI research brief (use for vocabulary and realism)

All of this comes from public sources. Use the language, not the logos. Do not present anything here as insider knowledge.

**Company**

- Robotics autonomy software company based in Irvine, California, founded in 2023 by Ali Agha (former NASA JPL, principal investigator on DARPA robotics programs including SubT and RACER, creator of the NeBula autonomy stack) and Ali Omidshafiei (former Google DeepMind researcher, multi-agent reinforcement learning), with other co-founders including a former JPL aerial mobility researcher.
- Raised $405M announced in August 2025 across two rounds (investors reported to include Bezos Expeditions, NVentures, Khosla Ventures, and Temasek). One aggregator reports more than $100M in revenue and contracts from 30+ customers as of June 2026; treat that as reported, not confirmed.
- Headcount is reported inconsistently (roughly 180 to 250+); say "a few hundred and growing" if needed, or leave it out.

**Core technology: Field Foundation Models (FFMs)**

- Positioned as a universal "brain" for robots that is embodiment-agnostic, uncertainty-aware, and risk-aware. Robots navigate unstructured, unmapped, GPS-denied environments without pre-built maps, GPS, or environment-specific retraining.
- Described as "physics first": built to handle uncertainty, risk, and physical constraints rather than being a general vision-language model adapted for robots.
- Three layers on the company's technology page: **Dynamics Foundation Models** (stability, locomotion, manipulation; the one layer specific to a body type), **Field Foundation Models** (risk-aware missions, memory, reasoning, long-horizon tasks integrated into customer workflows), and **Multiagent Foundation Models** (fleets of different robots splitting one mission based on each platform's capabilities).
- Analyst write-ups describe a **Belief World Model** as the predictive engine, plus a safety and risk-awareness layer. Sensors cited include cameras, LiDAR, radar, and IMU.
- Can run fully on-edge with no cloud connection, which matters for remote sites. Fleet learning is described as federated: each deployment improves the shared models.
- Hardware-agnostic: it sits on top of robots customers already own, across quadrupeds, humanoids, wheeled vehicles, and more.

**Market and proof points**

- Heaviest traction in construction (autonomous inspection, mapping, progress monitoring), with energy, mining, security, manufacturing, logistics, and federal applications expanding.
- Partnership with Boston Dynamics announced March 12, 2026: FFMs on Spot for construction sites, with deployments across Asia, Europe, and North America. Publicly claimed results include inspection and documentation time cut by more than 90 percent versus manual processes.
- Reported customer and partner activity in 2026: Big-D Construction expanding after more than two years of pilots, a Certis Group security rollout in Singapore, an NVIDIA Omniverse integration for digital twins, an Ouster sensing collaboration, and a Caterpillar partnership announced in early September 2026 covering autonomous inspection, digital twins, situational awareness, and manufacturing optimization. Earlier case studies mention DPR Construction.
- Typical construction use: scheduled (including overnight) site walks capturing 360-degree scans and photos, comparing as-built conditions to the BIM model, and flagging deviations before the next trade covers the work.

**Words and ideas to weave into the UI copy** unstructured environments; no maps, no GPS; belief map; uncertainty; risk-aware; embodiment-agnostic; heterogeneous fleet; long-horizon mission; on-edge; field-ready; deviation from BIM; as-built; progress capture; mission replay.

**Do not**

- Copy Field AI's logo, wordmark, colors, or website layout.
- Use real customer names (DPR, Big-D, Caterpillar, Certis) as if they were Waypoint's clients. Use fictional customers.
- Claim internal knowledge of Field AI's actual tools or processes. Waypoint is the candidate's own idea of what a good FAE tool looks like.

## 4. Fictional world (seed data)

Use invented, plausible data throughout. Suggested:

- **Customer:** Halvorsen Builders (fictional general contractor).
- **Active site:** Meridian Medical Campus, Tower B, a 9-story concrete-and-steel hospital build, Phoenix, AZ. Mission window: overnight, 9:40 PM to 1:10 AM local.
- **Other sites (for the map):** a substation upgrade in Columbus, OH (energy); an underground utility tunnel in Pittsburgh, PA (GPS-denied); a distribution warehouse fit-out in Reno, NV; a data center shell in Ashburn, VA; a quarry haul-road survey in Salt Lake City, UT.
- **Fleet:** SPOT-07 (quadruped, primary inspector), AERO-03 (quadrotor drone, exterior and roof), HUM-01 (humanoid, station and panel checks). Use fictional serials, firmware strings, and sensor lists.
- **Operator:** the user, shown as "FAE on duty", with a remote engineering contact ("Priya, Autonomy Eng") and a client contact ("Dale, VP Preconstruction"). Fictional names only.

## 5. Screens and features

### 5.1 Deployments (landing screen)

A dark, dense overview of all active and upcoming field deployments.

- A simplified U.S. map drawn with inline SVG or a dot-matrix grid (no remote map tiles; they will not load). Site pins colored by state: Planning, Travel, On-site, Complete.
- A route line showing the FAE's upcoming travel sequence between sites.
- A right-hand list of deployments with customer, site, vertical (Construction, Energy, Underground), fleet assigned, next milestone, and readiness percentage.
- Clicking a site opens its Readiness view; clicking the live site opens Mission Control.
- Top bar: operator, local time, network status, and a prominent mode badge.

### 5.2 Pre-Deployment Readiness

A checklist-driven view with a large readiness ring that fills as items are completed (interactive; checking items updates the score).

- **Site access:** safety orientation complete, badge issued, PPE verified, escort assigned.
- **Robot selection:** recommend platforms for the mission based on site traits (stairs, GPS availability, overhead exposure, dwell time); show the reasoning in one line each.
- **Connectivity and compute:** on-edge compute check, local network survey, offline-mode test passed.
- **Calibration:** per-robot sensor calibration status with last-calibrated dates.
- **Authorization:** flight authorization and site-rules acknowledgment for the drone (generic wording; do not cite specific regulations).
- **Equipment manifest:** case-by-case packing list with serial numbers and a check-off flow (batteries, chargers, spare sensors, tools, tablet).
- **Travel packet:** flights, lodging, rental, and a **Travel ID check** showing passport and REAL ID status with expiry dates and a green or amber badge. This mirrors the posting's travel requirement and should feel useful, not decorative.

### 5.3 Mission Control (the centerpiece)

This is the screen that has to wow. Layout, desktop and tablet:

- **Left rail: Fleet.** Cards for each robot with name, platform type icon, battery, autonomy state (Idle, Planning, Exploring, Holding, Recovering, Docked), link state, and a small risk meter. Selecting a card highlights its path and opens detail (sensor health, last command, firmware).
- **Center: Site View.** A top-down 2D canvas of the floor plan, starting almost entirely unknown. As robots explore, a **belief map** resolves from fog into structure (walls, columns, stairs, openings), drawn progressively. Toggles: Belief Map, Uncertainty Heatmap (cooler where confident, warmer where uncertain), Hazard Layer, Coverage Layer, Robot Trails. Level switcher for L1, L2, Roof.
- **Right: Event Feed.** Timestamped events with severity chips (Info, Advisory, Caution, Critical), each with a **Stakeholder Translation** toggle (see 5.4) and an **Open Issue** button (see 5.5).
- **Bottom: Mission Timeline.** Mission goals as a horizontal timeline with progress, ETA, coverage percentage, and completed checkpoints. Include simulation speed controls (1x, 4x, 16x), pause, and a scrubber for mission replay.

**Multi-robot mission start.** The operator enters or selects one high-level mission ("Overnight progress capture: L2 slab, stair core, roof deck, and generator yard"). Animate the system decomposing it: task chips fly to each robot with a short rationale (for example, drone gets roof and exterior elevations because of reach; quadruped gets L2 and stair core; humanoid gets the generator yard panel check). This shows the Multiagent idea visibly.

**Operator controls (supervisory, not joystick-driving):** Pause, Hold, Resume, Reroute (click a waypoint on the map), Return to Dock, Acknowledge Event, and a clearly labeled **Manual Override** that opens a simple on-screen teleop pad with a warning and logs the intervention.

**Scripted and random events (deterministic with a seed).** Include at least these, timed through the mission:

1. Wet slab detected: SPOT-07 slip risk rises, gait slows, route shifts to a drier line. Dynamics layer language: "traction estimate below threshold."
2. New scaffold tower appears where the belief map had open floor; the map updates, a path replans.
3. Comms dip to the shop network: robots continue on-edge, data buffers locally, and a "sync pending" badge appears, then clears.
4. Wind gusts at the roof: AERO-03 holds, then resumes at a safer altitude.
5. Worker enters a robot's path: SPOT-07 yields, waits, and resumes; event logged as a human-aware pause.
6. HUM-01 reports an uncertain panel reading and asks for confirmation (human-in-the-loop moment); the operator confirms or retakes.
7. Battery low on AERO-03: remaining roof coverage is reassigned to SPOT-07 or deferred, with the reasoning shown.

Every event updates the map, the feed, and the metrics, so the app feels causal rather than canned.

### 5.4 Engineer / Stakeholder translation

A global toggle (and a per-event toggle) switching the entire UI voice between two registers. This is the signature communication feature.

- **Engineer view:** precise and telemetry-heavy ("Traction estimate 0.31 on cell (14,22); gait derate 35%; replan latency 410 ms").
- **Stakeholder view:** plain language and impact ("The robot noticed the floor was slippery, slowed down, and picked a safer path. No stop needed.").

Pre-write both versions for every scripted event, every metric label, and every robot state. Stakeholder view also swaps charts to simple progress language and adds a one-line "why this matters to your schedule" for each event.

### 5.5 Issue Capture and Field Report

- **One-click issue.** From any event or robot, "Open Issue" creates a record auto-filled with timestamp, location on the map, robot, firmware, a telemetry snapshot, and a screenshot thumbnail of the site view. The FAE adds severity, reproduction steps, client impact, workaround, and client feedback.
- **Issue Log** table: ID (for example FLD-2041), title, severity, robot, status, owner, age.
- **Field Report generator.** At any time, "Generate Field Report" assembles a clean, printable report page: executive summary in plain language, mission scope and results (coverage, issues found, deviations flagged, uptime per robot), a table of test results, issue summaries, verbatim client feedback quotes (fictional), recommendations, and next steps. Include a polished print stylesheet and a "Copy as Markdown" button. The report should look like something a customer would actually be sent.
- **Engineering Feedback Board.** A simple Kanban with columns New, Triaged, In Engineering, Fix Ready, Verified in Field. Issues move across (include a few pre-existing cards from prior deployments) and show the owning team and the field verification note. This visualizes the cross-functional loop.

### 5.6 Client Demo Mode

A single button (also keyboard shortcut D) that reshapes the app for a customer audience.

- Simplified layout, larger type, calmer palette, engineer-only widgets hidden, Stakeholder translation forced on.
- A **KPI strip**: inspection time versus the manual baseline, coverage percentage, issues found, deviations from the model, robot uptime. Label all values as sample data. A 90 percent time reduction can be shown as an illustrative scenario figure, noted as consistent with publicly reported results, not as a customer guarantee.
- **Presenter notes drawer** with talking points for the current moment of the mission.
- **Client Q&A cards** answering the questions customers actually ask, written accurately against public information: What if it loses connection? What if someone steps in front of it? Does it need a map or GPS? Does it work with the robots we already own? How does it get better over time? How do we know it is safe?

### 5.7 Triage Runbooks and Diagnostics Console

- Choose a symptom: Robot not localizing, Drone video lag, Quadruped refuses stairs, Humanoid stops mid-task, Data not syncing.
- A guided decision tree with yes/no checks, the likely causes ranked, and the recommended action. Beside it, a **Sensor Health panel** (LiDAR, camera, radar, IMU, edge compute temperature and load, battery cells, joint motors) with live-looking gauges and an anomaly highlighted for the selected symptom.
- A **Diagnostics Console**: a read-only code panel showing short Python scripts an FAE might use (parse a telemetry log, detect IMU drift, check sync gaps, summarize mission coverage), each with a Run button that streams realistic pre-computed output and a small chart. The code must be correct, readable Python. The point is to show comfortable basic scripting.
- A "Save to Field Report" button on any diagnostic result.

## 6. Simulation engine requirements

- Seeded pseudo-random generator so every run with the same seed is identical, with a "New Seed" option that varies timing and noise.
- Fixed-step tick (about 10 Hz) driving robot positions, battery drain, sensor noise, belief map reveal, and the event schedule. Rendering on requestAnimationFrame.
- Belief map as a grid with per-cell state (unknown, free, occupied, uncertain) and a confidence value; robots reveal cells within a sensor radius; scripted obstacles change cells after the fact so the map visibly corrects itself.
- Simple path following with replanning when cells change. It does not need to be real robotics; it needs to look plausible and never glitch.
- Telemetry streams with believable ranges and drift; no value should look perfectly smooth or perfectly random.
- Pause, speed control, and replay from a recorded event log.
- One scenario fully built (Construction progress capture). Config-driven so two more can be added without code changes: Substation inspection (energy, GPS-denied canopy and switchyard) and Underground utility tunnel (no GPS, limited comms).

## 7. Design system

Direction: **industrial night-ops**. Think flight-line operations console crossed with a modern developer tool: calm, dense, precise, and legible at a glance. It should look like something an engineer would choose to stare at for a six-hour overnight shift.

- **Palette (dark default):** graphite background around #0B0F12, panels around #11171B and #161D22, hairline borders around #222B31. Nominal teal around #2DD4BF, caution amber around #FFB020, critical red around #FF5A4F, belief-map and AI overlays in a restrained blue-violet around #7C8CFF. Use color for state, not decoration.
- **Sunlight mode:** a high-contrast light theme toggle for outdoor tablet use, since field engineers work in glare. Provide it; it is a nice real-world touch.
- **Type:** a clean grotesk for UI (Inter Tight, IBM Plex Sans, or similar) and a monospace for data, IDs, and telemetry (JetBrains Mono or IBM Plex Mono). Tabular numerals everywhere numbers update.
- **Motion:** purposeful only. The belief map resolving, numbers ticking, task chips flying to robots, an event sliding into the feed with a brief highlight. No gratuitous animation; respect reduced-motion settings.
- **Density with hierarchy:** small caps labels, subtle dividers, generous alignment, consistent 8px spacing. It should look dense but never cluttered.
- **Tablet-first responsiveness:** field engineers use tablets. Large tap targets (glove-friendly), nothing that requires hover, and a layout that works at about 1024px wide as well as a large desktop. Provide a reasonable phone layout that degrades gracefully.
- **Own identity:** a simple original Waypoint wordmark and icon. Do not imitate Field AI branding.

## 8. "Feels real" checklist

- Every screen has believable header chrome: site, clock, operator, link state, and mode badge.
- IDs, serials, firmware versions, and timestamps look systematic and consistent across screens (FLD-2041, SPOT-07 fw 4.2.1-fa, ticks in 24-hour local time).
- Event wording sounds like an operations log, not marketing copy.
- A command palette (Cmd/Ctrl+K) to jump to screens, robots, and actions; visible keyboard shortcut hints.
- Toasts, loading skeletons, empty states, and confirmation dialogs built into the page (never browser alert, confirm, or prompt).
- A few imperfections on purpose: a robot occasionally needs a retry, a client comment contradicts an assumption, a sensor reading is borderline. A flawless demo feels fake.
- Numbers reconcile: coverage percentage, issue counts, and uptime in the Field Report match what happened in the simulation.
- A footer on every screen with the independence disclaimer (Section 13).

## 9. Technical requirements

- **Preferred delivery:** a single self-contained HTML file that can be hosted anywhere, with React loaded from a pinned UMD build on cdnjs, canvas or SVG for the site view, and all CSS and JS inline. No backend. No network calls to other sites. No remote images; use SVG and data URIs.
- **Alternative:** a Vite + React + TypeScript static build if a single file becomes unwieldy.
- State lives in memory. Optionally persist small preferences (theme, seed) with try/catch-wrapped localStorage and render correctly if storage is unavailable.
- No dependency on an AI API at runtime. All translations, Q&A, report text, and diagnostic output are pre-written and data-driven. This makes the demo fast, free, and reliable in front of a hiring manager.
- Performance: 60 fps on a mid-range laptop and a recent tablet during the full simulation.
- Accessibility: keyboard navigable, visible focus, sufficient contrast, status never conveyed by color alone.
- Code organization: separate the simulation engine, scenario data, and UI so scenarios can be added by editing data.

## 10. Data model sketch

- **Robot:** id, platform (quadruped, quadrotor, humanoid), name, firmware, battery, state, position, heading, link, riskLevel, sensors\[\] (type, status, value), assignedTasks\[\].
- **Mission:** id, name, siteId, goals\[\] (id, label, assignedRobotId, status, coverage), window, seed.
- **Event:** id, t, severity, robotId, cell, titleEngineer, bodyEngineer, titleStakeholder, bodyStakeholder, scheduleImpact, suggestedActions\[\].
- **Issue:** id, eventId, title, severity, status, owner, repro, clientImpact, workaround, clientFeedback, snapshot.
- **Site:** id, customer, vertical, city, state, status, readiness, fleet\[\].
- **Report:** assembled from mission, events, issues, and metrics at generation time.

## 11. Scope tiers and build order

**Tier 1: must ship, must be excellent**

1. Deployments map as the landing screen.
2. Mission Control with the belief-map simulation, three robots, mission decomposition, and at least five of the seven events.
3. Engineer / Stakeholder translation toggle across the whole app.
4. Issue capture and the printable Field Report.

**Tier 2: strongly recommended** 5. Pre-Deployment Readiness with the Travel ID check and equipment manifest. 6. Triage Runbooks with the Sensor Health panel and Python Diagnostics Console. 7. Client Demo Mode with the KPI strip and presenter notes.

**Tier 3: polish if budget allows** 8. Engineering Feedback Board. 9. Client Q&A cards. 10. Command palette, sunlight mode, second and third scenarios, mission replay scrubber.

Build order: simulation engine and Mission Control first (it is the hardest and most impressive), then translation, then issue and report, then the rest.

## 12. The 90-second guided tour

Include an optional "Take the tour" button on the landing screen that walks through this path with subtle callouts, and make the same path work without the tour:

1. **0:00** Landing map: "Five deployments across the U.S. Tonight's is Phoenix." Click the live site.
2. **0:10** Readiness ring is nearly complete; tick the final items and the ring turns green. Launch the mission.
3. **0:20** Enter the mission; watch it split across the drone, quadruped, and humanoid, and the belief map begin to resolve.
4. **0:40** The wet slab event fires. Toggle Stakeholder view to show the same moment in plain language.
5. **0:55** Click Open Issue; a pre-filled record appears. Add a client comment.
6. **1:10** Hit Demo Mode and show the KPI strip, then Generate Field Report.
7. **1:25** Land on the finished, printable report. End.

The tour should finish with a short closing card: "This is how I would run a deployment: clear to the client, precise for engineering."

## 13. Honesty and disclaimers (required)

- Footer on every screen and in the report: "Independent portfolio demo by James G. Real. Simulated data. Not affiliated with or endorsed by Field AI."
- Customer names, people, serial numbers, and metrics in the app are fictional or illustrative and must be labeled as such where they could be mistaken for real.
- Public claims (such as inspection time reduction) may be referenced only as "publicly reported" and should never be presented as the app's own measurements.
- Do not imply the candidate has hands-on experience with Field AI systems.

## 15. Copy for the resume and outreach (generate after the build)

After building, also produce:

- A one-line resume entry, for example: "Waypoint: interactive field-operations console simulating a multi-robot deployment (drone, quadruped, humanoid), with Engineer/Stakeholder translation, one-click issue capture, and auto-generated field reports."
- A three-sentence description for the hiring team explaining what to click first.
- A short note on what is simulated and what skills it demonstrates.
