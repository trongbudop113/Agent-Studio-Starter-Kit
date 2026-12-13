# QA độc lập — Phase 9.2B bàn giao nội dung và readback

Ngày 2026-12-09 (Asia/Ho_Chi_Minh). Reviewer `/root/phase92b_qa`. **Verdict: PASS — H01–H08 trong phạm vi headless host-attested schema28.** Independent clean-copy, toàn bộ 982 Node tests và 21 GUI regression modes đã đạt trên source đóng băng. Không còn blocker cho scoped milestone; whole Phase9.2 và Phase9 chưa hoàn tất. Release BLOCKED, native OFF, merge OFF.

## Phạm vi và authority

Headless opt-in schema28: fresh declaration, full canonical acceptance criteria, actual bounded artifacts, verifier verdicts, immutable offer/accept/reject receipts, current branch recipient và business admission. Structured readback được trusted main chứng thực bằng exact actor/hash/revision. Module chưa launch restricted model readback session; không tuyên bố model thực sự đọc/hiểu, owner có chữ ký, general business evaluator hoặc filesystem snapshot atomic. Artifact/criterion callback và project/credential/OS isolation là trách nhiệm host.

Không nghiệm thu master component consumer/consistency verifier, report/UI 9.3 hoặc whole Phase 9.2. Default desktop/managed22/devsolo25 và legacy26/27 không tự bật schema28.

## Focused và supplemental review

Reviewer chỉ sửa `tests/qa-verified-handoff.test.ts` và scripts/logs/report QA; production fix do root thực hiện. 16 focused cases kiểm strict data, actual content/false PASS/evidence kind, direct/private bypass/replay, actor/revision/readback, actual design rejection route, missing declaration/policy/offer/receipt, bounds/options capture, callback drift/reentry, schema corruption, after-admission decision fencing và text safety. Final focused16 PASS tại `results/qa-adversarial-final-v3.log`; các cases nằm trong full suite, không cộng lặp.

Supplemental ngoài test manifest tái hiện trusted composition API ghi orphan enrollment với undeclared legacy historical run; sau fix actual revision và durable declaration đều fail closed, rows0. Xem `results/repro-enroll-composition.mjs`, các log before/after-fix và `results/QA-ADVERSARIAL-NOTES.md`. Đây là consistency defect trong trusted composition contract, không phải external security exploit.

## Acceptance H01–H08

| ID | Bằng chứng dự kiến/đã kiểm | Trạng thái |
|---|---|---|
| H01 | Root canonical full coverage/design gate; VH01/07; supplemental actual revision và declaration guard | PASS scoped |
| H02 | VH01/02/07/14/15: bounded actual content, false PASS, refs/kind/project/hash, unsafe text, missing/async verifier | PASS scoped |
| H03 | Root source proofs và atomic SQL rollback; VH03/16 private/direct finish/replay; existing cleanup/core gates | PASS scoped |
| H04 | Root four-role chain/review binding/QA fail→Developer; VH04/05 recipient/revision/objective và Designer retry | PASS scoped |
| H05 | Root drift after capability await/no launch và accepted compiled input; VH06/11 missing receipts/after-admission fencing | PASS scoped |
| H06 | Root offer/decision SQL rollback/reject limit/idempotence; VH09/12/13 callback reentry/drift/SQL isolation; supplemental composition | PASS scoped |
| H07 | Root schema28 reopen/older reader byte refusal; VH08/10/15 options/default deny/trigger corruption | PASS scoped |
| H08 | Full982 + focused16 + fresh renderer/preload +21 legacy GUI và frozen source/dependency audit | PASS scoped |

## Final qualification

Harness `results/qa-isolated-final/run.py` đã chạy thành công trong `/private/tmp/agent-studio-qa-phase92b-handoff-gb_xolwy/source`, copy 431 source/config/driver files và 30 installed pinned dependency trees; SHA256/size/mode/link giữ nguyên ở root và copy trước/sau. Không cold npm ci, independent dependency download hoặc publisher-signature qualification mới. Node/default check → focused16 → fresh renderer/preload build →21GUI chạy tuần tự trong private HOME và môi trường giới hạn; không overlap Node/GUI.

Runner hai shard tuần tự sorted-index modulo2, exact disjoint union của 121 test files, concurrency4, cap90s/shard, tổng180s; không thay product timeout hoặc skip/quarantine/retry để tìm PASS. Root cũng hoàn tất full982 và21GUI trước lượt independent, source runtime/tests/driver không đổi.

| Kiểm tra | Kết quả và bằng chứng |
|---|---|
| Build/helper/typecheck | PASS; `results/qa-isolated-final/check/summary.json` và helper manifest |
| Full Node | 982/982 PASS, 0 fail/cancel/skip/TODO; shards513+469, tổng107.829 giây, dưới budget180 giây |
| Exact coverage | 121 files, sorted modulo2, union đầy đủ/disjoint, mỗi file một lần; `check/test-manifest.json` |
| Focused độc lập | 16/16 PASS tại `focused-handoff.log`, nằm trong982, không cộng lặp |
| Fresh renderer/preload | PASS; `build-desktop.log` |
| Electron legacy regression | 21 modes/177 checks PASS; `electron/summary.json` |
| Source/dependency integrity | 431 frozen files/30 dependency trees giữ nguyên SHA256/size/mode/link ở root/copy; `reproduction.json` và `final-audit.json` |
| Visual review | Đã trực tiếp xem `electron/office/office-compact-en.png` và `electron/agent-progress/agent-progress.png`: compact text/hash wrap đọc được, refresh focus rõ, office recorded state/liveness-unverified và native/merge OFF |

Actual Electron evidence chỉ regression UI schema22/25, không nghiệm thu UI28, provider/model readback session hoặc component consumer propagation. Final audit status PASS, reproduction SHA256 `ec07b252c491eb322596372bd06d8bb24c30840017b341e29d85fee896c7f72a`.

## Findings và giới hạn giữ nguyên

VH12 phát hiện reader có thể thay artifact đã đọc trước đó ngay trong callback; root thêm reread sau verifier và authority revalidation. Supplemental API phát hiện enrollment historical undeclared legacy; root kiểm actual durable run/declaration trước ghi. Mọi FAIL logs và fixture/typecheck corrections giữ nguyên, không ghi đè bằng PASS. Hai expectation fixture ban đầu sửa theo error precedence/actual graph; SQL competing mutation được transaction chặn trước authority guard, test xác nhận trạng thái không đổi.

P9-04 chỉ được ánh xạ phần host-attested readback enforcement; chưa gọi whole criterion/model comprehension hoặc full Phase9.2 PASS. Legacy CLI availability, managed rollout, real provider/auth, OS credential/process supervision, signing/notarization/release gates chưa được giải quyết bởi fake-provider QA. Không automatic execution/account rotation hoặc merge.

**Kết luận: H01–H08 PASS trong phạm vi 9.2B headless đã nêu.** Có thể chốt milestone này và tiếp tục phần master consumer/consistency verifier; không gọi whole9.2/Phase9 COMPLETE. Release tiếp tục BLOCKED, native và merge OFF.
