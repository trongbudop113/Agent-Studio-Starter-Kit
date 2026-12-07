# Phase4 — Rule lifecycle và approved context migration

Ngày2026-11-29, owner tiếp tụcPhase4; baseline325, branch codex/phase-4-rule-engine. Không Phase5/nativeenable.

Append-only draft body/hash, explicit approve/discard một lần, approval bound exact draft hash + expected published version. Publish hiện tại giữ trusted-caller compatibility, không claim signed identity. Optional rule archive có CAS/receipt, mandatory không archive/clear/weaken; archived ID không silently resurrect, active execution pins giữ nguyên.

Migration plan derive workflow từ authoritative memory và current role/rules; pin currentcontext+agent+taskepoch/state+checkpoint/claims/proofs/effectivehash. Apply approved plan trong BEGIN IMMEDIATE, thay duy nhất ruleVersionHashes ở newcontextrevision, immutable receipt và publicationbarrier yêu cầu fresh execution. Block running/quota/authpaused; không rewrite oldcheckpoints/executions/policies hoặc reset claims/pauses.

Independent negative QA+isolated source-copy build/checkpoint. Temp npm cache/reference cũ không còn; không tải mạng/cài CLI, không giả offline npmci nếu không có package tarballs. Nếu dùng copied installed dependencies, hash-tree/provenance ghi rõ và không coi đó là cold install.
