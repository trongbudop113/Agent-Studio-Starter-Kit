# Agent reports — shared master v2

Consumers: TaskView (run summary + version history), Registry Agent (actual worker history), Office selected Agent.
One ReportsView implementation; no detached copies. Uses shared warm light palette, borders/radii and16px panel padding.
Compact layout wraps identity/hash/commands, buttons have normal document keyboard order and visible globalfocus.
Read only; no download/openpath/execute/publish/owner approve. A narrative may contain code-like text; React renders text.

States: loading, unavailable(default22/dev25), failed, empty, current history, paged history, detail, stale(15s),
late identity response ignored; source current-evidence valid/terminal-only/unavailable. Refresh removes prior current
payload while fetching, focus returns only if user did not move away; closing detail returns to originating button.
Role outputs stay claims. Host tests/criteria are historical publication facts with current evidence status shown separately.
Owner summary separates output/QA/recorded owner decision; no signed identity or merge entitlement.
Vietnamese/English labels; raw user text/IDs/status codes remain literal.

QA: actual3consumer preload/main integration, compact820px English and desktop Vietnamese; keyboard Enter/focus,
Agent-switch delayed response, errors/recovery/history paging/drift. Full accessibility/17view/allOS certification not claimed.
Changing this master requires all3consumers regression; AgentProgress is a sibling and gets inherited4target regression.

Owner-approved 2026-12-12: warm light foundation from style.css semantic tokens. Canvas ivory #f5f0e3, surface #fffaf0, dark warm text, visible focus and semantic status colors. No detached per-consumer palette.
