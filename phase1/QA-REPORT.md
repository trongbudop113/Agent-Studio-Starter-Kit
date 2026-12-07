# QA độc lập — Phase 1 Provider SDK/core

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Cùng reviewer/account Phase 0, không thay account/reviewer để né quota. Lượt mới đã chạy được trong sandbox mặc định; không dùng elevation hay workaround cho lỗi availability của lượt trước. Owner đã duyệt Phase 1 và hoãn Claude theo ADR-009.

## Phạm vi và lịch sử

Đã đọc README, DECISIONS, PLAN, contract/core/fake/database và test hiện có. Independent QA hiện tự đọc code và tự chạy fixture checks, khác với trạng thái NOT RUN trước đó. Không đọc auth/control/private login profiles, không login/model/network. Mỗi test dùng synthetic IDs và disposable temporary workspace/SQLite. QA chỉ sửa QA tests/report/evidence, không sửa implementation.

## Foundation checks ban đầu

Command: `node scripts/check.mjs phase1/results/qa-foundation`.

Build compiler, test typecheck và test runner đều **PASS**, exit 0. Evidence `results/qa-foundation/summary.json`, `build.log`, `typecheck.log`, `tests.log`; environment Node v24.22.3, macOS arm64. Source review hash ban đầu tại `results/qa-foundation/source-initial.json`.

## Independent adversarial checks

Command: `node --test --test-reporter=tap tests/qa-foundation.test.ts`.

Case mới: **8 PASS, 2 FAIL** ban đầu. Evidence `results/qa-foundation/adversarial-initial.log` và `adversarial-initial.json` (exit 1). Hai lỗi đã chuyển Developer trước sửa:

| ID | Expected | Actual ban đầu |
|---|---|---|
| QA-F01 | Journal begin chỉ persist capability schema allowlist | rawDiagnostics synthetic marker trong capabilities được lưu và trả lại qua get |
| QA-F02 | Runtime capabilities malformed bị reject trước commit | `{}` được nhận, có thể tạo record không đọc lại an toàn |

Các case PASS kiểm first-message/repeated-start/wrong-execution/sequence provider protocol; cả external enforcement và capability gate cho untrusted; quota pause qua restart không bypass bằng account/provider mới; lease giả không append cross-task; provider sửa terminal event gốc không đổi snapshot đã emit/persist.

## Kiểm tra lại foundation sau sửa

Developer bổ sung `normalizeCapabilities(source: unknown)` dùng allowlist runtime; journal.begin normalize trước transaction và chỉ persist copy an toàn. QA không sửa implementation. Missing capability fields vẫn có thể là unknown/null theo contract; test đã loại `{authModes:[]}` khỏi nhóm malformed vì trường hợp này hợp lệ, không yêu cầu mọi capability phải known.

Command: `node scripts/check.mjs phase1/results/qa-foundation-final`.

**Build PASS, typecheck PASS, 45 tests PASS / 0 FAIL**, gồm 10 independent adversarial cases. QA-F01/F02 đã qua kiểm tra lại; metadata lạ không được persist, malformed authModes/value bị reject trước commit. Evidence tại `results/qa-foundation-final/summary.json`, các log tương ứng và `source-hashes.json`. Evidence hai lỗi ban đầu được giữ nguyên.

## Codex App Server adapter — kiểm tra độc lập

Đã đọc `packages/providers/codex/src/{transport,factory,index}.ts`, JSON-RPC process fixture, adapter tests và script smoke ở mức source. QA **không chạy smoke, CLI Codex thật, login/model** và không đọc profile/control/auth thật. Các executable dùng trong test ManagedFactory là shell fixture do QA tạo mới, không giả rằng đó là binary chính thức đã được kiểm chứng.

Lượt đầu `node scripts/check.mjs phase1/results/qa-codex-initial` build/typecheck/test PASS (62 case thời điểm đó). QA bổ sung `tests/qa-codex.test.ts` và phát hiện các vấn đề đã dẫn đến sửa:

| ID | Expected | Observation trước sửa / kiểm tra lại |
|---|---|---|
| QA-C01 | Binary pin phải kiểm nội dung, không chỉ stat | Same-size/inode tamper + khôi phục mtime từng được launch; nay hash recheck từ chối |
| QA-C02 | Workspace parent trusted không cho người khác ghi | Mode 0777 từng được nhận; nay mode 0022 bị từ chối |
| QA-C03 | Hai authenticate cùng profile không chạy đồng thời | Từng cùng thành công; nay admission dùng chung status/auth/execute |
| QA-C04 | Caller sửa profile ref không được mở khóa peer | Built artifact cũ từng release nhầm B sau khi source A→B; full rebuild mới dùng frozen profile snapshot và test PASS |
| QA-C05 | Executable đổi mode writable sau create phải bị reject | Từng chỉ kiểm hash/stat nội dung; nay lặp file/mode/owner checks ở open |
| QA-C06 | Hai ManagedFactory cùng profile phối hợp lock | Second open bị chặn; close xác nhận hoàn tất mới cho open lại — PASS |

Provenance: ba FAIL QA-C01/C02/C03 đầu thấy trong tool output trước fixes; lúc ghi log lượt tiếp theo, Developer đã cập nhật source/dist, nên file tên `results/qa-codex/adversarial-initial.log` thực tế chứa **post-fix 3 PASS**. Không giả lập TAP pre-fix. Chi tiết phân biệt ở `observed-findings.json`; QA-C04/C05 có log failure riêng `profile-mutation-check.log`/`executable-mode-check.log`. Full final check luôn build lại trước chạy, không dùng stale dist để kết luận source cuối FAIL.

Command cuối: `node scripts/check.mjs phase1/results/qa-codex-final`.

**Build PASS, typecheck PASS, 71 tests PASS / 0 FAIL**, gồm foundation và các case đối kháng QA mới. Evidence `results/qa-codex-final/summary.json`, `build.log`, `typecheck.log`, `tests.log`; source/test/script hashes tại `source-hashes.json`. Không cộng số case thành số AC hoặc test account thật.

Các boundary được review/chạy bằng fixture: response correlation, invalid JSON/line/queue bounds, timeout/abort, server approval request bị deny, process-group shutdown với descendant, native-managed login URL/callback lỗi/timeout, anonymous status, provenance/approval gate trước turn, scoped notifications, quota mapping không giữ raw diagnostics, tool metadata bỏ args/output, scoped cancel và native resume. Factory probe dùng profile ephemeral rỗng; admission binary owner/mode/hash và overlap path được kiểm ở source; không chứng thực publisher/code-signature từ tên version do fixture tự báo.

## Review script và evidence lifecycle Codex thật

QA đọc source `scripts/codex-smoke.mjs` sau khi bổ sung lifecycle và evidence đã ẩn danh `results/codex-live/lifecycle-test-b.json`. **Không chạy CLI/model thật, không đọc control/profile/auth thật.** Đây là independent source/evidence review của lượt Developer chạy, không phải QA tự thực thi real-account test.

| Phần evidence | Quan sát được | Kết luận giới hạn |
|---|---|---|
| Stream ban đầu | completed=true, markerMatched=true, started/messages/completed, không tool event | Hỗ trợ streaming synthetic thực tế của adapter |
| Native resume | Marker trước đó được trả đúng, stream kết thúc completed, không tool event | Hỗ trợ native session continuation qua adapter; không portable cross-provider recovery |
| Cancel | started → message → error; cancelRequested=true, terminalCode=CANCELLED, failure=REQUEST_CANCELLED | **Local cancellation sau delta đầu**, không chứng minh remote interrupt acknowledgement |
| Auth/capability | Chỉ boolean/status, không account identifier; sandbox=null; default registry disabled | Không enable provider/untrusted workload từ smoke PASS |

Source mới yêu cầu `--lifecycle` đi cùng `--run-model`, chỉ chọn một profile test explicit và không fallback account; default không lấy control profile thật. Evidence path bị giới hạn dưới phase1/results và chặn symlink. Review không thấy token/auth-store read trực tiếp hay raw model/account output persistence; script chỉ giữ marker comparison/event types và fixed failure categories.

Trong review đã bổ sung fail-closed verdict: exception ở lifecycle sau initial PASS phải đưa status về BLOCKED; tool_request/tool_result ở resume/cancel cũng BLOCKED. Real evidence trên được Developer tạo **trước các guard verdict bổ sung**; QA không giả rằng đã chạy lại live bằng source mới. Các event/marker thực tế được ghi không có tool ở các leg này, nên không mâu thuẫn với guard mới; source revision vẫn được phân biệt rõ.

QA tạo `tests/qa-smoke.test.ts` với Node module hooks thay cả provider package lẫn CLI discovery; chỉ control/profile fixture mới, không account thật. Ba negative scenarios **PASS**: thiếu session sau initial success, tool ở resume, tool ở cancel đều trả BLOCKED/exit 2. Các file `synthetic-*.json` dưới QA evidence là fake/stub, không phải model result thật.

Command cuối: `node scripts/check.mjs phase1/results/qa-codex-live-review` — **build PASS, typecheck PASS, 74 tests PASS / 0 FAIL**. Source/evidence review tại `results/qa-codex-live-review/source-evidence-review.json` xác nhận toàn bộ package source giữ nguyên so với qa-codex-final. SHA-256 smoke mới: `f76a61890df2ac33e4573d4f03fc94c5defc06e868ac49a5aab156043a891f69`; hash test và sanitized live evidence cũng được ghi tại đó.

## Verdict và giới hạn hiện tại

**PASS cho milestone foundation và Codex adapter candidate trong phạm vi code/fixture đã kiểm; sanitized live lifecycle evidence có tính nhất quán trong scope stream/native-resume/local-cancel đã nêu.** Không có FAIL còn lại trong suite 74 tests cuối; không phải sign-off release, full remote cancellation hay real-account test QA đã tự chạy. Phase 0 account evidence không tự áp dụng cho implementation TypeScript này.

- SDK `sandbox=null`, core vẫn chặn untrusted request; composition root không tự bật registry provider thật. Không đổi thành true dựa trên permission-profile ID hoặc fake server reply.
- Binary hash là pin executable được chọn; path/mtime/hash checks còn TOCTOU với actor ngoài sandbox có quyền sửa file. Workspace preflight và profile lock không thay OS permissions. Path disjointness được kiểm trong danh sách profile cấu hình mỗi factory; không phải registry global của mọi factory tùy ý.
- Same-profile lock cross-instance chỉ release sau confirmed close; stale lock không tự xóa. Cần owner/operator resolution cho cleanup fail, không dùng auto-retry/rotation để vượt limit.
- Process-group fixture không chứng minh mọi daemon/descendant chủ động tách session, mọi OS hay physical power-cut. Journal chưa là account/role manager hoặc workflow production.
- Login callbacks/remote server nội bộ là trusted integration boundary; QA không đọc hoặc xuất credential. Script và sanitized live evidence đã được review, kết quả live vẫn do primary thu thập; chỉ negative smoke fixtures do QA tự chạy.
- Claude hoãn/disabled theo ADR-009; không cài/auth/API chi phí hoặc scope Phase 2 mới từ sign-off này. Không merge/deploy/production-ready.

Lịch sử reviewer: automatic approval review từng không thực thi lượt elevated legacy Phase 0 regression vì usage limit; QA đã dừng lúc đó. Lượt đó vẫn là NOT RUN, không sửa thành PASS hoặc lỗi code Phase 1. Các check sandbox mặc định mới ở trên là lượt thực thi độc lập khác, evidence Phase 0 không áp dụng tự động cho source mới.
