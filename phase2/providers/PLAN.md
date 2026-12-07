# Plan — Claude/Gemini candidates và Phase 2 lifecycle

Owner bổ sung Claude/Gemini và chọn tiếp Phase2 stale auth/lifecycle; ADR011. Không Phase3.

1. Tra official headless schemas/auth/terms, giữ real providers disabled vì chưa có CLI/account/host/policy evidence.
2. Shared JSONL child-process primitive (explicit env/stdin, executable SHA pin, bounds, local process-group shutdown); provider-specific parser/wrappers map vào SDK, official auth qua injected trusted host; không token/private endpoint/API fallback.
3. Tests actual process fixture → adapter/core/managed account manager/journal: stream/end/error/tool rejection, cancellation, malformed/buffer/nonzero/late output. Unknown capabilities false/null; Gemini quota classification unsupported, không đoán bằng error message.
4. DB v3 thêm recovery receipt ledger. Stale operation chỉ reconcile sau owner/policy refs và trusted supervisor stopped receipt, CAS đúng operation/revision; status unknown và revision bump fence late auth; không tự xóa theo tuổi/TTL.
5. Lifecycle shutdown từ chối work mới, cancel/return tracked streams, bounded local cleanup confirmations và pending account-operation count; chỉ cho canCloseJournal khi đủ bằng chứng local. Không remote ack/rollback claim.
6. Independent QA, clean install/regression và checkpoint; không sửa checkpoint lịch sử.
