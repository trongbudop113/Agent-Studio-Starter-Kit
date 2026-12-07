# Phase5 — Controlled workflow/core và typed handoff

Owner yêu cầu nối workflow/core, handoff có kiểm soát, independent QA; native/merge giữ tắt. Predecessor persistence checkpoint436, không Phase6/UI/release.

Schema15: sticky controlled-run mode, immutable step reservation duy nhất mỗi run revision, admitted ceiling, cleanup và handoff receipts. Existing metadata runs giữ API cũ; controlled work nodes không thể raw advance thay handoff. Parent execution cấm; child task deterministic mỗi visit, worker role/agent selection từ current registry và actual binding/account ready.

Full parent memory được copy sang scoped child (requirements/decisions/taskstate giữ nguyên; chỉ identity/currentworker rulehash/workflow thay), parent source/hash/revision và provenance bind step. Core fresh preparation; journal begin sau capabilities await recheck run visit/step hash/exact prepared bytes/context/rules/worker role+binding+account revision/controls/trust và workflowEnforcement support. Ceiling rules AND node tới adapter/gateway và persisted action ledger. Native adapters reject explicit workflow; chỉ fake opt-in fixtures qualified.

Child tasks dùng chung root task effect namespace trong ledger để không reset dedupe qua node/QA loops; root unresolved gates và actual child active-state reconciliation fences giữ nguyên. No automatic replay hoặc retry step ID mới cùng visit, no account rotation.

Coordinator explicit execute một step, không tự schedulegraph. Chỉ sau terminal và bounded provider local-idle confirmation mới ghi cleanup receipt. Handoff explicit bounded metadata (requirements hash, changes/tests refs+hashes, blockers/nextActions IDs) và terminal sequence/run revision, decision completed/qa-failed/conflict cho completedexecution; error/quota/auth/cancel route chỉ derive journal. Handoff+XState/event+finish receipt commitatomic; exact retry returns oldresult. Previoushandoff đi vào requestasdata step kế; không tự sửa approved parent memory.

Tests: role changes giữa nodes, full context/provenance, admission races/caller forgery, parent/child bypasses, unsupportedcaps/native disabled, workflowceiling, rootdedupe, cleanupfalse, childquota/cancel/error, handoff mismatch/SQLrollback/reopen/crash. Independent same reviewer sourcecopy4deps, no model/auth/network/command thật/coldnpmci claim.
