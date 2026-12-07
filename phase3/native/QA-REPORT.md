# QA độc lập — Native qualification / Claude deny-all

## Kết luận và phạm vi

**Code QA PASS có giới hạn; native qualification còn BLOCKED.** Cùng reviewer `/root/phase0_qa`, không đổi account/reviewer hoặc vượt hạn mức. Không business edits, real CLI/auth/profile/control/token/network/model. Independent execution chỉ dùng synthetic child trong temporary fixture; Codex schema probe là evidence developer được review, không phải probe QA tự chạy. Không đóng toàn Phase3 hoặc tiến Phase4.

## Kiểm thử và evidence

Lệnh: `node scripts/check.mjs phase3/native/results/qa-final`.

Build và typecheck exit0. Full suite **265 PASS / 0 FAIL / 0 skipped**: baseline257 +5 developer +3 QA; count từ TAP thật, không quy thành acceptance criteria. Logs/summary tại `results/qa-final`; source và evidence SHA-256 trong `results/qa-final/source-hashes.json`.

| Negative/contract check | Expected và actual |
|---|---|
| QA-N01 actual child độc lập | Managed host truyền literal `*` cho `--disallowedTools`, empty string cho `--tools`, strict MCP với đúng JSON empty server map; mỗi key đúng một lần. Có restricted/safe-mode/no-session-persistence/no permission prompts; không allowedTools/plugin-dir/agents/skip-permissions. Child kiểm settings disableAllHooks=true. Hoàn tất, local lock idle=true. PASS |
| QA-N02 misleading help | Mỗi flag tools/disallowedTools/strict-mcp-config/mcp-config/permission-prompts bị thay token bằng suffix giả đều chặn create bằng CLI_FLAGS_UNVERIFIED. PASS |
| QA-N03 defaults | Preset frozen; mutation không thay wildcard. Codex, Claude, Gemini vẫn không advertise executionControls; sandbox=null. Không launch. PASS |
| Developer regression | Preset deny-all; actual managed synthetic CLI; missing deny flag, prefix/suffix fake help không qualify. PASS |

Review source xác nhận argv dùng spawn argument array, wildcard không qua shell expansion; strict empty MCP và existing restricted/safe-mode/settings vẫn giữ. Gemini path không nhận Claude argv. Direct native controls guards từ mốc trước còn fail closed và tiếp tục được regression kiểm tra. Không finding implementation cần sửa trong phạm vi kiểm tra này; không có pre-fix FAIL được ghi bởi QA ở mốc này.

## Qualification evidence và blockers

`results/codex-schema-probe.json` ghi developer version `codex-cli 0.171.0-alpha.13.2`, version/schema exit0, emptyProfile/noLoginOrModel=true, binary digest và ba schema digests. Field arrays có model ở thread/turn nhưng không có field direct output-token cap; evidence này không chứng minh nested configuration có/không hỗ trợ cap, request counting, remote enforcement hoặc authenticated execution. QA chỉ kiểm nội dung JSON đã sanitize; không đọc runtime/profile hoặc tự tái chạy binary. Help/token presence chỉ là gate tương thích CLI, không bảo đảm vendor thực thi wildcard trên mọi plugin/MCP path.

Deny-all argv và strict MCP là defense của trusted host candidate; không phải OS isolation hoặc production enablement. Preset helper standalone không tự tạo đủ policy của managed host. Native exact model/config/output enforcement và full request token count vẫn chưa verified; native executionControls không được bật từ docs/help/schema. Không Claude account/model test và không Gemini native quota/status/tokenizer qualification. Không kết luận subscription/API policy áp dụng giống nhau; official docs matrix thuộc evidence nghiên cứu riêng của developer.

Review bổ sung MATRIX/REPORT: wording phân biệt top-level schema, generic config chưa verified, API docs so với CLI và giới hạn output “most requests”; không biến thành native enablement. QA không tái fetch official web pages trong lượt này. Đã đọc ba selected schema snapshots trong repo, đối chiếu SHA-256 và exact property lists với probe JSON: cả ba khớp; TurnStart model có mặt, direct top-level output-cap/toolChoice chưa có trong snapshot. MATRIX/probe/schemas được pin trong hash JSON; REPORT/README/checkpoint mutable không đưa vào source hash.

Final wording-only review: probe limits nay chỉ xác nhận gọi version/schema commands; không có quan sát network-denial hoặc telemetry. Đã refresh SHA-256 của probe JSON trong reviewedDeveloperEvidence; code/tests/schemas/MATRIX không đổi, giữ kết quả265 PASS và không rerun cho chỉnh sửa wording này.
