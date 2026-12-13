# Phase9.3A — Durable Agent reports và owner summary

Ngày2026-12-10 (Asia/Saigon), owner “tiếp theo” sau9.2D. Backend milestone trước reportUI9.3B.
Giữ release BLOCKED/native+merge OFF; không install/network/auth/sign/deploy/merge.

Explicit reports schema29 opt-in, requires handoffs28, default22/dev25/28 không auto-enable.
Append-only reportversions perexecution, request-id retry/CAS, hostapproval binds exact immutable source+payload.
Source snapshot từ admitted terminal execution/step/context/rules/skills/role identity; không callerprovided IDs/name/pins.
Verified offer/criteria/test provenance tách Agent narrative/claims. Failure/quota/cancel hoặc chưa offer chỉ terminal-only,
không report-only PASS/N/A. Structured testmetadata chỉ verified khi trusted host check với actual artifact contents.
Commands là dữ liệu, không execute từ report. Text safety/bounds trước persistence; không tokens/hiddenCoT.

Report lưu objective/scope/completed/pending/decisions/assumptions/risks/nextactions, role-specific output/evidence refs,
criteria và admitted pins. Timestamp hostclock, cleanup/pendingeffect observation rõ asof, checkpoint refs scopechecked.
Historical report không overwrite; read giữ snapshot, current verification valid/stale/unavailable tách rõ.

Read/summary cần current main authorization projectscope, no renderer-selected authority. Exact pages/limited flags;
summary thiếu report/active work/truncated coverage/QA evidence không được READY. Giữ failed history và latestQA
coverage riêng; recordedownerapproval không là signedidentity/merge. No automaticdispatch/admission/report-dependentworkflowchange.

R01–R08 xem QA-PLAN.md: source/provenance, immutable persistence, terminal-only statuses, scoped reads,
summary/history/coverage, hostile data/callback/SQLfault, schema compatibility và frozen full regression/QA/checkpoint.
Actual provider/model/OS/managed29 rollout/export/UI29 giữ gate riêng; chưa whole9.3 hoặc Phase9 completion.
