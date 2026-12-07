# Independent QA — project/worktree registration

Reviewer `/root/phase5_gate_review`, ngày2026-11-29. **SCOPED PASS — main-only directory registration, persistence và read admission.** Không business edits; tests chỉ private synthetic directories, fake workflow và SQLite.

## Findings

QA-P01 captured actual FAIL: bridge project DTO chấp nhận sparse worktree array, trả successful DTO với holes. Evidence `results/qa-negative-initial/tests.log` và summary pin failing source/dist/test/log hashes;5cases khác PASS tại initialrun. Developer sửa dense bounded loop; independent focused retest8/8PASS/typecheckPASS tại results/qa-focused-fixed.log và hash JSON.

Source review finding: project read error đặt project:null/loading:false nhưng ProjectView vẫn hiển thị “Đang đọc thông tin project…”. Developer thêm explicit loading/error props; actual isolated baseline journal-close check và error PNG xác nhận project error thay vì loading. Không claim đã capture pre-fix runtimeFAIL cho finding này.

## Negative coverage

8QA tests: sparse DTO rejection; revoked roots/missing host không downgrade registration; inode replacement/symlink/permissions unavailable và redacted; prefix sibling/ancestor link/credential component/foreign worktree batch denied; exact retry/rebind/duplicate conflicts; DTO path/foreignscope/extras/inconsistentstatus; SQL insert fault rollback và immutable deletion; approvedroot replacement ngay cả host mới. Strict typecheckPASS. Root6 cases chạy trong independent fullsuite: reopen immutable identity/minimalDTO, root revocation, permission/replacement/symlink, batch/scope conflicts, schema17-shaped migration preservation và bridge bounds. Migration fixture tạo logical17 bằng bỏ2newtables/setversion17; không claim migration real user database.

## Independent final evidence

Fresh private source copy188files, fresh internal workspace links/build, không developer dist. Actual **520PASS/0FAIL/0skipped/0cancelled** =506baseline+6developer+8QA; strict build/typecheckPASS và fresh desktop esbuildPASS. Runner results/qa-isolated/run.py chạy fullcheck→desktopbuild→baselineElectron→projectsElectron tuần tự. Source/dependency hashes unchanged trước/sau finalrun.

20installed pinned dependency trees/1113file-or-in-tree-symlink entries được copy/verify lock version+SHA/size/mode/link targets. Reused official-checksum Electron45.5.0 installation, Node24.22.3/macOS arm64; emptyHOME/env allowlist, actualElectron chạy với host execution approval, không --no-sandbox/security overrides. Không network/install/auth stores, không coldnpmci/publisher-signature/independent binary-download proof.

Actual baseline Electron **10/10PASS**, project Electron **5/5PASS**: mainconfig→persistedregistration→IPC→React; renderer không chọnproject/register/root; replacedworktree blocks workflow và clearsstale rows; restore originalinode/reopen giữregistry; currentroot grant revoked vẫn unavailable/nolegacyfallback. Baseline10 tiếp tục verify sandbox/contextIsolation/webSecurity/Nodeabsence, actualforeignsenderIPC denial/CSP/navigation/loading/error/empty; closedjournal projecterror đã kiểm tra.

Đã mở xem7finalPNGs: registered/unavailable/revoked cùng baselineworkflow/loading/error/empty. Trạng thái đúng, không canonicalpaths hoặc fakeprogress; loading/empty có vertical scroll phù hợp nội dung1100×760. No additional visual blocker. Evidence tại results/qa-isolated/runtime-projects và runtime-baseline. Source/evidence hashes tại results/qa-final/source-hashes.json. No remaining blocker trong scope này.

## Scope

Registry immutable metadata; trusted root config main-only; minimal project read DTO không paths/identity proofs. Registered invalid/unapproved không fallback legacy. Legacy unregistered metadata reads không cấp filesystem execution. Directory registration không Git-worktree proof, không OS/TOCTOU/host-owner tamper boundary. Native/merge/provider/auth/Git execution tiếp tục tắt. Không wholePhase6/release qualification.
