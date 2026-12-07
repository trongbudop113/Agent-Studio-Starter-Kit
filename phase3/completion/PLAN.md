# Phase3 completion — approved headless gate

ADR013: owner explicit chấp nhận native disabled như gate riêng. Hoàn tất2 hạng mục trước Phase4:
1. Cross-provider process fixtures: stableagent/task, approved rebind, portablecontext/readback/policy, quota/cancel/mismatch/one-shot noautoplay.
2. Backup memory adoption vào existing scoped authority: requirements/decisions/rules/workflow/completed/pending phải match target; only knowledge có thể restore dưới new immutable context revision. Exact plan hash CAS, durable receipt, preserve target execution/claims/proofs/policies/pauses/accounts, source claim state unknown. No autoexecution/checkpoint import, no full DB disasterrestore. Barrier yêu cầu execution bắt đầu sauadoption trước publish checkpoint mới. Reject running/paused task và replay same bundle.
3. Independent isolated QA/cleanoffline, checkpoint+scope closure; sau PASS start Phase4 ruleengine theo docs11. Không native install/auth/model/API hoặc physicalpurge.
