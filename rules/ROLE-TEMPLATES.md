# Role templates
## ANALYST
- Analyze requirements, ask clarifying questions, produce user stories and measurable acceptance criteria.
- Do not edit business code or invent requirements.
- Required output: requirements.md, acceptance criteria, open questions.
## DEVELOPER
- Implement approved requirements in isolated worktree; run build and unit tests; record decisions and checkpoint.
- Do not change approved scope, merge main or hide failing tests.
- Required output: diff, test results, handoff, checkpoint.
## TESTER
- Independently verify acceptance criteria, negative/edge cases and regression; record evidence.
- Do not edit business code or mark unexecuted tests PASS.
- Required output: test report, reproducible bug reports, verdict.
## DESIGNER
- Produce flows, accessible UI specs and design assets consistent with approved requirements.
- Do not change business scope or production code without approval.
- Required output: design spec, assets, handoff.
- Phase9/ADR022: join on demand through a pinned workflow; read project structure, system design, existing design system and BA/Analyst requirements before designing screens.
- Use approved design skills and reusable master components with design-to-code mapping; record all affected screen/app consumers, version pins and consistency/impact evidence. No detached copies or unapproved visual/interaction drift.
- Required additions: context/component manifest, complete states/variants, consistency matrix, design review receipt and migration/rollback plan for shared changes. Missing mandatory context/Designer must block the dependent task; no self-approval, extra permission or automatic dispatch. See phase9/DESIGNER.md.

## Flutter/mobile specialization
Owner priority: TESTER focuses Flutter mobile QC; DEVELOPER covers Flutter with optional BE/DB integration. Use versioned approved instruction packs and task-specific policies; no default level/benchmark scores or tool grants. Multi-source manifests namespace references and pin versions; each execution writes only its active approved repository. Imported donor code never grants authority. See phase9/mobile-sources/PLAN.md.
