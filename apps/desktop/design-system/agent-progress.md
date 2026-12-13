# Agent progress — existing shared component mapping v2

Implementation: AgentProgressView, reused by OfficeView and RegistryView through imports.
This records the existing approved Phase8 layout; it does not approve a new visual baseline.

Props: exact agentId, disabled, onTask, onPendingChange, showOperations (default true).
Variants: with operations / history only. Registry uses history only, Office permits operations.
States: loading, read error, no profile/evaluation, history, pending operation and unknown outcome.
Refresh is a keyboard-accessible button. Loading and pending disable refresh; errors lock actions.
Unknown operation outcome requires journal reconciliation; no automatic retry or Agent switch.
Use existing style.css tokens, wrapped hashes and compact layout, Vietnamese/English translations.
Recorded evidence and measured benchmark levels never imply a live worker or general capability.
Native and merge remain disabled. Test matrix must specify relevant variants, states and targets;
this mapping alone does not assert visual/accessibility QA for every state or screen.

Owner-approved 2026-12-12: warm light foundation from style.css semantic tokens. Canvas ivory #f5f0e3, surface #fffaf0, dark warm text, visible focus and semantic status colors. No detached per-consumer palette.
