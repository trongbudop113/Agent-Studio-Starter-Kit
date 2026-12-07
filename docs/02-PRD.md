# PRD
P0: Dashboard, Provider, Account, Agent, Role, Project, Memory, Checkpoint, Rules, Task, Workflow, Audit. P1: Chat Room, Kanban, Git, Code Review, Test Center, Visual Workflow Builder. P2: Analytics, provider plugin distribution.
User journey: create project → connect authorized account → assign role → configure rules → create task → review analysis → implement → test → approve merge.
Requirements: add Designer without code changes; preserve running workflow versions; rebind authorized account after interruption without changing agent ID; retain approved decisions and artifacts. No quota bypass. Non-goals: cloud team sync, arbitrary plugin execution, guaranteed identical reasoning, unsupported OAuth.
