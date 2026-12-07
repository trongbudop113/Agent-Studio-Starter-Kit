# Kế hoạch — Rules editor và lifecycle có kiểm soát

Ngày 2026-12-03, branch codex/phase-6-development-studio; owner cho tiếp tục Phase6 theo ADR016. Baseline Rules readonly checkpoint SHA256619fe1e53b13fa09f226f93fac7986a42dc296f9ef89fc9b6ba5a15639bf6354; 30 requirements không đổi. Phase8 planned, native/merge OFF.

1. Reuse RuleRepository để create draft/approve/discard/archive, không viết resolver/lifecycle riêng. Private adapter cùng SQLite connection yêu cầu db.isTransaction; chỉ outer BEGIN IMMEDIATE journal gọi. Schema21 thêm immutable durable receipt; rollback lifecycle+receipt nguyên tử.
2. Exact canonical requests gồm version/baseHash hoặc draftHash/ruleHash. Main derive scope/old body và kiểm ownership SQL trước materialize. Immutable receipt replay kiểm request/plan/result hash cùng draft/version/decision/archive lineage; không đòi current latest còn bằng version lịch sử.
3. Separate trusted main synchronous authorizer mặc định unavailable, không suy ra global/role write từ project grant. Native confirmation có action/scope/old/new content/hash/warning; current project/document/generation/expiry/singleflight và final transactional plan CAS kiểm lại trước ghi. Context migration không nằm action enum.
4. UI form mới/version tiếp, load verified version/hash, scoped draft list/detail và approve/discard/archive. Plaintext, bounded requests/DTOs, stale response clearing, retry đúng request khi outcome chưa rõ, không tự gửi thao tác khác. Main authorizer cấu hình chỉ là host contract, không owner identity proof.
5. Developer/independent negative tests, actual Electron và full regression; giữ trước-fix FAIL/typecheck corrections riêng, không tăng default test90/build60/Electron50s hoặc Git helper budgets. Final QA/checkpoint ràng buộc source/evidence/requirements trước kết luận scoped.

Draft saved không phải published/effective; approve/archive có thể làm next admission stale/context mismatch, không tự migrate memory hoặc sửa historical pin. Core admission/host permissions, provider file writes/auth/quota và native/merge không đổi. ClosingPhase6/release/Phase7/8 giữ gate riêng.
