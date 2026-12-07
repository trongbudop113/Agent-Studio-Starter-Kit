# Phase5 — Persistence/run pinning và XState

Owner yêu cầu chỉ sau independent foundation QA đạt; checkpoint foundation-completion418 đã chốt. Scope: durable metadata orchestration, không tự gọi provider/command/network/Git hoặc merge; native vẫn tắt.

SQLite schema14 immutable versions/CAS, authoritative live role/agent catalog; exact workflow version/hash pin trên run. Append-only revisions/events/approval proposals, expectedRevision CAS, durable event ID/payload idempotency. Không silent latest-upgrade, resume hoặc đổi workflow graph trên active run.

XState5.33.4 pinned registry integrity, không install scripts/user npm configs. Compile stable aliased states; actor không invokes/timers/external effects. Restore persisted snapshot trong transaction, send typed event, persist snapshot + run revision + event atomically. Retry counters monotonic, global QA failures: lần thứ3 pause owner, không quota/account fallback. Pauses terminal trong milestone này, không quota reset service.

Approval cần proposal exact artifact hash và merge exact commit hash; owner refs là trusted application contract, chưa authentication/signature hoặc Git service. Các proposal/approval receipts chỉ metadata, no raw prompt/artifact content. Transition event không trusted model payload; coordinator/API phải enforce auth ngoài model trong future integration.

Task/rule workflow scope consistency, active execution/unresolved action/quota/auth gates không bị workflow metadata reset. Run cursor chưa tự launch execution; core integration/handoff đầy đủ là milestone tiếp. Test rollback/CAS/concurrentevents, actorrestore/reopen/crash, pinnednewversion/Designer, retries/rejections/quota/cancel, approval mismatch/oldproposal; independent isolated QA dùng4deps vớiXState treehash, không coldnpmci claim.
