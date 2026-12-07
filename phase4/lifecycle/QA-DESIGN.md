# QA design review — Rule lifecycle và approved context migration

Cùng reviewer `/root/phase0_qa`, không business edits hoặc real model/auth/network. Đây là pre-implementation audit, chưa test/signoff hoặc thay approved requirements.

## Draft, approval và archive

Draft cần immutable canonical normalized body/hash, không approvalRef và không xuất hiện trong preview hoặc bật rules_required trước approval. Approval/discard là quyết định one-shot trên draft ID + exact body hash. Approval phải atomic published version + decision receipt (draft hash + published rule hash + approval ref), reuse cùng publish validation/CAS mà không tạo nested transaction hoặc partial publish. Approve/discard races chỉ một decision thành công; stale expected version hoặc archived rule ID không được publish. Existing publish vẫn trusted-approved caller convenience, không giả signed/mandatory approval service.

Archive optional-only, expected latest version CAS và immutable audit. Mandatory không archive hoặc clear/weakening qua lifecycle. Archived ID không silently republish qua direct publish hoặc approve draft được tạo trước archive. Old immutable versions/execution pins còn nguyên; only future authoritative preview loại archived rule. Scope/role/context conflict vẫn fail closed, không chọn winner ngầm.

## Context rule migration

Plan derive workflow từ existing authoritative memory; current live role/rules từ repository, không caller override. Pin current context hash/revision, agent/role revisions, task epoch/state/latest execution, checkpoint, claims/proofs, target effective rules hash và existing publication barrier. Recompute trong writer transaction; archive/publish/role/context/claim/task-state races làm stale hoặc ineligible. Block running/quota/authpaused; reject effective conflict và no-op rule-hash migration.

Apply cần exact plan hash và strict approval/supervisor/sideEffects receipt. Atomic insert new memory revision + immutable migration receipt + monotonic barrier. Chỉ đổi ruleVersionHashes; requirements, decisions, knowledge, completed/pending actions, workflow và target ledger/policy/accounts không đổi. Không workflow migration, claim reset hoặc automatic external execution.

Old checkpoint không rewrite hoặc được auto-resume sau context migration: context hash mismatch giữ fail closed. Barrier ngăn terminal execution có trước migration publish context mới; fresh admitted execution là điều kiện cho checkpoint mới. Không giả exactly-once side effects hoặc OS attestation từ receipt boolean/ref.

## Negative checklist

- Draft nested mutation/forged hash/extra approval field; approve/discard duplicate/race; stale publish rollback giữ pending decision.
- Failure giữa publish và receipt rollback cả hai; archive CAS/mandatory/publish-after-archive/approve-old-draft; active pins unchanged.
- Migration stale plan qua rule archive/publish/role/claim/task/context changes; invalid/missing receipt/no authority/no-op; quota/auth/running không được clear.
- Raw SQL ledger snapshots trước/sau, new revision chỉ rule hashes, immutable audit và durable barrier qua reopen/schema migration.
- Transaction fault rollback context/audit/barrier; fresh execution publication succeeds, old publication/old-checkpoint recovery rejects; no model launch.
- Independent isolated source-copy offline install/build/typecheck/full suite, source/evidence hashes; no native/Phase5 claim.

Authority/signed approval, host/OS rule enforcement và workflow graph repository vẫn gate riêng; lifecycle không tự bật native hoặc cấp commands/network/write/merge.
