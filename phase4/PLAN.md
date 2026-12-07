# Phase4 E05 — Rule engine

Bắt đầu sau scoped headless Phase3 closure293tests/independent isolated QA tại phase3/completion/results/checkpoint.json, theo ADR013. Native providers disabled/gate riêng, không Phase5/workflow/UI/release.

Milestone đầu: headless deterministic rule versions/hash, scope selection global/project/role/workflow/task, immutable effective preview/pin, conflict blocking không last-write-wins, mandatory constraints không override, least-privilege permission declarations. Rule instructions là text, không code; không natural-language safety inference. ApprovalRef là trusted caller provenance, không approval service.

Không tự sửa AGENTS/CLAUDE/repo files hoặc thực thi commands/network/merge từ rules. Persistence repository, UI authoring và execution admission integration sẽ theo milestone sau trongPhase4; milestone đầu không được gọi toànPhase4hoàn tất. SDK/core/journal không importproviderimpl hoặc bypass sandbox. Tests positive/negative + independent isolated QA/checkpoint bắtbuộc.
