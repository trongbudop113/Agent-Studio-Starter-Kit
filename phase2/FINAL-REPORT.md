# Chốt Phase 2 — Headless registry, provider candidates và lifecycle

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Nhánh `codex/phase-2-registry`. Owner yêu cầu “tiếp tục QA phần auth fencing còn lại rồi chốt Phase 2”. Scope chuyển Phase 2 theo ADR-010 và mở rộng candidate/lifecycle theo ADR-011 được giữ nguyên. Không bắt đầu Phase 3.

## Kết luận gate

**Đóng Phase 2 trong phạm vi headless đã duyệt**, gồm registry account/role/agent, binding transactional/history, managed execution admission, Claude/Gemini candidate/managed host, stale auth recovery và local shutdown lifecycle. Independent QA auth fencing đã kiểm đúng source cuối và không còn finding mở trong phạm vi kiểm thử này. Đây không phải bật real providers, sign-off release hoặc hoàn tất toàn bộ AC sản phẩm.

## Kết quả theo từng nhóm

| Nhóm | Implementation / evidence |
|---|---|
| Registry và binding | UUID độc lập provider/account/role/agent; optimistic revision/archive; active binding CAS/exclusive account, transaction cùng journal; role snapshot, history/rebind approval refs. Báo cáo `REPORT.md`, QA `QA-REPORT.md`. |
| Persistence và guards | SQLite schema v3 giữ history/migrations; managed flag bền; block rebind khi running/expired chưa reconcile, quota không được bypass qua restart/task/account mới. |
| Claude/Gemini candidate | JSONL parser/transport + managed host pin binary/version/help/profile/settings, cross-instance file lock, local cleanup attestation; kiểm qua process fixture. Báo cáo `providers/REPORT.md`, `hosts/REPORT.md`. |
| Recovery/lifecycle | Recovery cần owner/policy refs + stopped-worker evidence, exact operation/revision CAS, status unknown và revision fencing; tracked local callbacks/streams và host idle quyết định safe-to-close. |
| Auth fencing cuối | Sau provider lookup và authenticate đều kiểm closing/revision/exact reservation trước native step kế tiếp; old finally không xóa reservation mới; luồng bình thường commit một lần. QA mới `hosts/AUTH-FENCING-QA.md`. |

## Kiểm thử chốt

Build, typecheck và **173 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** trong lượt independent QA và developer cuối. Tổng suite gồm regression trước và năm QA auth-fencing cases mới so với developer168; không coi 173 là số AC hoặc 173 test account thật. Không thay đổi business code trong đợt QA/chốt này; chỉ thêm independent tests/docs/checkpoint.

| Check | Evidence |
|---|---|
| Independent QA auth fencing + full regression | `hosts/results/qa-auth-fence-final/summary.json`, compiler/typecheck/tests logs và source-hashes.json |
| Developer full regression sau QA cases | `results/closure-developer/summary.json` và logs |
| Fresh copy + pinned npm ci --offline --ignore-scripts + check | `results/closure-repro/summary.json`, check logs; không copy node_modules/dist/tsbuildinfo, không user/global npm auth config |
| Demo regression | `results/closure-repro/demo-complete.log`, demo-quota.log, demo-cancel.log; synthetic only |

Environment Node v24.22.3 / macOS arm64. Checkpoint cuối `results/final-checkpoint.json` ghi actual counts, hash source/evidence và previous checkpoint. Trước đóng phải đối chiếu hash source QA với current source; không dùng git diff trống vì repo chưa có initial commit.

## QA auth fencing và lịch sử

Cùng reviewer đã trở lại và chạy được trong sandbox mặc định; không elevation, đổi account/reviewer hoặc workaround usage limit. So với QA167, chỉ implementation AccountManager thay đổi; reviewer đã đọc và chạy lại guard cuối cùng cùng full suite. Năm cases riêng kiểm held authenticate bị recovery/shutdown/exact-operation replacement chặn status, reservation mới giữ nguyên, normal auth/status commit một lần và auth exception được sanitize.

Developer testcase trước đó giữ riêng trường hợp provider capabilities đang await: recovery/shutdown xảy ra trước lookup xong thì zero authenticate/status calls. Bổ sung test held authenticate bao phủ boundary thứ hai, không chỉ lặp implementation assertion. Không có lỗi mới cần sửa business code từ QA lần này.

Historical checkpoint `hosts/results/checkpoint.json` vẫn ghi awaiting QA tại thời điểm đó, report cũ/Developer addendum và usage-limit observation được giữ nguyên. Báo cáo chốt này cùng QA mới supersede blocker availability, không sửa lịch sử thành PASS. H04 status-cleanup FAIL trước đó đã có evidence/retest ở hosts/QA-REPORT.md, không bị bỏ khỏi lịch sử.

## Giới hạn được giữ khi đóng Phase 2

- Real providers mặc định disabled; Claude/Gemini native installation/account/auth/profile/keychain/effective settings/tool isolation/policy end-to-end chưa xác minh, nên enablement vẫn BLOCKED. Gemini official identity/status probe và quota discriminator chưa hỗ trợ, không đoán từ text hoặc thư mục.
- Supervisor/approval/policy refs là trusted application contracts; chưa UI/IPC ACL, signed approval authority hoặc OS supervisor product flow. Không tự xóa stale file lock/quarantined probe hoặc gỡ quota để chạy tiếp.
- canCloseJournal chỉ xác nhận local lifecycle của journal connection/manager đã quản lý; không remote acknowledgement, rollback/global shutdown hay bảo đảm mọi daemon tách session đã dừng. Shared raw DB/service owners ngoài manager không được trộn trên cùng connection.
- Entry binary hash/version/help không chứng minh publisher/runtime dependency closure; TOCTOU cùng UID và enforcement ngoài model vẫn là công việc bảo mật riêng. Untrusted vẫn chặn do sandbox unknown/null.
- UI/Electron, memory/portable recovery/native-session persistence và workflow thuộc scope sau; không suy rằng AC03/04/09/12/13 toàn sản phẩm đều đạt từ suite fixture.

Không còn blocker QA cho **gate Phase 2 headless/candidate/lifecycle**. Blockers real enablement/release nêu trên được giữ độc lập. Bước tiếp là owner quyết định Phase 3 hoặc cho phép native verification riêng; không tự cài CLI, dùng account/model/API billing, commit, merge hoặc deploy.
