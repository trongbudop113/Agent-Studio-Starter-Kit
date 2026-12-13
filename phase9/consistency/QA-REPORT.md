# QA độc lập — Phase9 master component/consumer consistency

Ngày2026-12-09 (Asia/Saigon). Reviewer `/root/phase92c_qa`. **Verdict: PASS — C01–C08 trong phạm vi headless/static được nêu.** Independent clean-copy,1004Node và21legacy GUI đạt; không chốt whole9.2/Phase9 hoặc actual all-state app visual consistency. Release BLOCKED; native và merge OFF.

## Phạm vi

Main-owned verifier đối chiếu contract được host duyệt với current bounded inventory: master/design/code/token pins, direct+nested consumers, app baseline/version và full declared state/variant/target/criterion matrix. Exact report được đưa vào existing schema28 verified handoff để source/recipient dùng cùng evidence; không schema/default/managed enablement mới.

Scanner là build/QA static ECMAScript module analysis theo configured app roots và view-file convention; opaque external boundaries phải do host duyệt. Không autonomous semantic clone detector, arbitrary bundler/plugin/alias/CommonJS/framework qualification, atomic filesystem snapshot hoặc chứng minh mọi runtime branch cùng render master. Actual controlled JSX/SSR propagation fixture và actual app graph audit không thay visual/interaction/accessibility tests cho mọi trạng thái của app.

Evidence verifier/authorization là trusted main contracts, phải kiểm actual evidence, actor và scope ngoài model. Ref/hash hoặc callback tự trả PASS không tự thành truth. Migration/rollback cần approved contract/version/source snapshot mới; module không tự nâng app, sửa active pins, deploy hay rollback side effects.

## Focused và findings

16 focused QA cases đã PASS tại `results/qa-adversarial-final-v2.log`; typecheck PASS `results/qa-typecheck-final-v2.log`. Cases nằm trong full suite, không cộng lặp. Hai supplemental new-guard probes tại `results/qa-extra-guards.log` PASS: omission scan/contract/matrix vẫn bị SCREEN_INVENTORY; shared source hai màn hình thiếu mapping bị UNMAPPED_SHARED_COMPONENT. Không cộng manual vào1004. DC16 phát hiện actual backing evidence thay sau cell đầu được verify nhưng gate từng trả PASS; root thêm second pass status/verifierRef và final source rescan. Before/after logs và fixture corrections được giữ tại `results/QA-ADVERSARIAL-NOTES.md`.

## C01–C08

| ID | Bằng chứng | Trạng thái |
|---|---|---|
| C01 | DC04/15 orphan/nested/reexport/unresolved/dynamic/symlink; root actual scanner | PASS scoped |
| C02 | DC01/03/04 inventory/master mapping/complete declared consumers; root actual repo scan | PASS scoped |
| C03 | DC05/06/07/08 full matrix/evidence/verdict/exception, no missing/extra/duplicate | PASS scoped |
| C04 | DC09 pending app pin/migration,target; root approved contract rollback pins và controlled source1→2→1 rebuild | PASS scoped |
| C05 | DC02/10/11/12/13/16 strict data/capture/reentry/source+evidence drift | PASS scoped |
| C06 | DC14 exact run/execution/project/requirements/current report; root Fake core handoff/reopen | PASS scoped |
| C07 | Root controlled JSX/SSR shared update/restore two screens+nested variant; actual repo graph | PASS scoped |
| C08 | Full1004/16focused/freshbuild/21legacy GUI/frozen source and30deps audit | PASS scoped |

## Final qualification

`results/qa-isolated-final/run.py` đã chạy clean-copy trong `/private/tmp/agent-studio-qa-phase92c-consistency-3q64h8a5/source`: 440 source/config/driver files và30 installed pinned dependency trees giữ nguyên SHA256/size/mode/link ở root và copy. Có copy/hash app-scan.json. Không cold npm ci, network download hoặc publisher-signature proof mới.

Build/C helper/typecheck PASS; full1004/1004,0fail/cancel/skip/TODO,exact123test files/disjoint sortedmodulo2shards524+480; aggregate107.025s dưới180s,concurrency4/cap90s mỗi shard. Focused16/16 PASS, nằm trong1004. Fresh renderer/preload build và21legacy Electron modes/177checks PASS. Node và GUI tuần tự, private HOME/environment giới hạn; không skip/quarantine/nới production caps. Evidence `check/summary.json`, `check/test-manifest.json`, `focused-consistency.log`, `electron/summary.json`, `reproduction.json`.

Independent actual source scanner cũng đối chiếu45files/17views,1registeredmaster với2consumers Office/Registry và exact inventory hash khớp root: `independent-app-impact.json`. Kết luận STATIC_MAPPING_PASS; fullAppVisualMatrix NOT_RUN/runtimeEnrollment NOT_ENROLLED giữ nguyên. Contract/controlled SSR evidence không được suy thành app đã qua mọi visual/interaction/accessibility state.

Đã trực tiếp xem actual PNG `electron/office/office-compact-en.png` và `electron/agent-progress/agent-progress.png`: compact layout và hash wrapping đọc được, focus nút refresh rõ; Office hiển thị recorded/liveness-unverified và Native/Merge Off. Đây chỉ review hai legacy snapshots, không actual all-state matrix.

Final audit nguồn/hash/coverage/dependency provenance và giới hạn tại `final-audit.json`.

Whole9.2/Phase9 và P9-01–22 chưa đóng. UI/report9.3, real restricted-session readback, actual all-state UX/visual coverage, managed rollout, real provider/OS/credentials/supervisor/owner/signing/notarization/release vẫn gate riêng. Giữ mọi availability findings lịch sử. Native và merge OFF.
