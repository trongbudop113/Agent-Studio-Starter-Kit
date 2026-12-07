# Phase 3 — Native qualification và Claude deny-all

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Owner TIẾP THEO tiếp ADR012 trên branch codex/phase-3-memory-recovery. Scope theo PLAN.md, predecessor ../controls/results/checkpoint.json giữ nguyên; không thay approved requirements hoặc chuyển Phase4.

## Findings và quyết định

Đọc official docs và probe installed Codex trong empty temporary profile bằng --version/generate-json-schema, không mở App Server conversation, auth, account hoặc model. CLI0.171.0-alpha.13.2 và SHA e1c3d034b7fd295d160d6ab412357f9c54241c8ed7a2a861f4730b8a4dd88ddb khớp historical version evidence. Selected schema snapshots/hash/properties ở results/. Thread/turn có model; direct TurnStartParams không có output cap/toolChoice. Schema hiện diện không chứng minh runtime enforcement; generic config không bị kết luận là không thể hỗ trợ. Không mở profile/control thật hoặc đọc credentials.

Matrix và liên kết chính thức ở MATRIX.md phân biệt REST API token count/config với CLI request context. Chưa đủ evidence model/output/tool/tokenizer để bật native controls cho Codex, Claude hay Gemini. Đây là **BLOCKED cho native enablement**, không biến thành PASS vì compiler/fixture đạt. Không dùng API counting service, không cài tokenizer/CLI, không có account/model test/billing hoặc thay approved integration route.

Review tài liệu Claude nhấn mạnh --tools '' giới hạn built-ins; managed host vốn đã strict empty MCP và safe-mode/restricted/no-prompts, nhưng bổ sung --disallowedTools '*' để deny-all rõ ràng ngoài prompt. Host create yêu cầu exact --disallowedTools trong help, không nhận --not-disallowedTools/--disallowedTools-extra thay thế. claudePrintArguments preset cập nhật tương ứng. Giữ hash/version/private profile/lock/settings guards hiện có; không gắn executionControls support chỉ vì có flag.

Actual child fixture bây giờ kiểm --tools empty, deny wildcard và strict empty MCP trước emit stream. Đây là bằng chứng argv/process composition, không official CLI obeyed flags, OS isolation hoặc managed policy precedence proof. Gemini host/settings không đổi. Native adapters vẫn reject explicit controls trước open; no account rotation/fallback.

## Tests và checkpoint

Developer tests kiểm frozen preset, actual child deny args/cleanup và misleading/missing deny flag. Các regression/independent negative QA, clean-copy/demos và SHA-256 verification ghi trong QA-REPORT.md/results/checkpoint.json. Kết quả fixture và native qualification được báo riêng. Log/evidence milestone257 trước giữ nguyên; source.diff so rỗng do repo chưa commit.

## Blockers và bước tiếp

Cần verified tokenizer/effective full request context, exact native model/output/tool mapping/runtime receipts, authorized provider account và policy/isolation evidence trước native enablement. Remote counting API hoặc integration route mới chưa được owner phê duyệt; không tự thêm API key/OAuth/token plumbing. Claude real-account test vẫn deferred; Gemini identity chưa verified. Không claim full Phase3 done, production release, merge/deploy hoặc Phase4 từ mốc này. Các phần offline đã làm rõ đường nào có tài liệu, đường nào thiếu bằng chứng; không tạo thêm adapter giả để che gap thật.

## Kết quả cuối

**Build PASS, typecheck PASS, 265 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final, QA độc lập qa-final và cài sạch offline repro-final/check. Tổng265 =257 baseline +5 developer +3 QA. npm ci offline --ignore-scripts và demo readback trên bản sạch PASS; durableProof/stableAgent/stableTask/canCloseJournal=true, recoveredState=completed (synthetic).

Code sign-off là PASS có giới hạn; **native qualification vẫn BLOCKED**. QA review probe JSON + ba schema snapshots/hash/property lists, không tự chạy CLI hoặc refetch web. Source/evidence/requirements/predecessor và clean-copy hashes kiểm tại results/verification.json; không lấy265 tests làm bằng chứng native tokenizer hoặc account enforcement. Probe chỉ gọi version/schema; không có network-denial hoặc telemetry monitoring để chứng minh CLI tuyệt đối không outbound.
