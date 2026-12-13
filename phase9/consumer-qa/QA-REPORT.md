# QA độc lập — AgentProgress master ở Office/Registry

Ngày2026-12-09 (Asia/Saigon). Reviewer `/root/phase92d_qa`. **Verdict: PASS — D01–D08 trong phạm vi consumer/targets đã khai báo.** Release BLOCKED; native/merge OFF. Không chốt whole9.2/Phase9, full17views hoặc WCAG certification.

## Phạm vi và ma trận

Actual Electron renderer/React consumers Office+Registry, sandbox preload/main IPC, existing dark theme,
vi/en ×1280×900/820×680. Loading/read-error/empty/history cho cả hai; pending/unknown cho Office.
48logicalrows=40applicable screenshots+8Registry source-unreachable states do showOperations=false.
N/A dựa mapping source hiện có, không invented runtime approval/production consistency exception.
Không runtime consistency enrollment, everydata-cardinality/state-combination, alltheme/allviewport hoặc screen-reader certification.

Main service prototype fault injection tạo delayed/error/empty outcomes; history từ seeded synthetic SQLite DTOs
qua real service/bridge. Pending/unknown là synthetic confirmation+held rejected commit, không provider/effect;
không chứng minh actual unknown worker side effects đã reconciled. Taskcreation lock kế thừa Office progressBusy→
SoloForm disabled wiring/baseline, không mới kiểm causal form-click trong suite này. Pending assertions mới kiểm
operationbuttons/Agentselection/refresh, unknown repeat-click không thêm commit, và final workflow revisions đều0.

## Findings và before/after evidence

14focused cases trong `tests/qa-consumer-matrix.test.ts` kiểm target/cell completeness, N/A scope, exact7current
source hashes, process/worker/commit/confirmation status, keyboard/late-Agent/focus-not-stolen proofs,
PNGbyte/hash/geometry/viewporttile coverage, finite contrast/geometry/typography, locale/theme/labels,
Registryreadonly controls và sharedtoken invariants. Đây là focused cases nằm trong1018, không cộng lặp.

Initial12/14PASS: QA-CM09 tiny100×1PNG được dùng cho declared600×400component vẫn PASS;
QA-CM10 rect.height='bad' cũng PASS. Actual Missingexpectedexception tại `results/qa-validator-initial.log`.
Root sửa finitepositiveheight/x/y và IHDRdimensions so clip±1; bổ sung bounded viewporttileproof.
Latest14/14 và typecheck PASS (`qa-validator-focus-final.log`, `qa-typecheck-focus-final.log`); independent
fullcopy focused14 cũng PASS. Synthetic minimalPNGheaders chỉ kiểm byte/hash/geometry contract, không decoder/CRC/security proof.

Root actual UI tái hiện ba defects: contextCSS padding Office18/Registry20 ghi đè master16; longrunID button
bị nowrap clip ở compact; slowrefresh150ms làm keyboard focus rơi về BODY. Production fixes tương ứng là
`section.agent-progress` shared specificity, shared operationbutton white-space:normal, và bounded refreshfocus
restore chỉ khi BODY/originalbutton (không steal control khác). Before logs/images giữ riêng trong results.
Actual final harness kiểm Tab/ShiftTab/Enter và focus-not-stolen trên cả consumer, late old-Agent response fence.

CDP captureBeyondViewport ban đầu có thể reflow/crop deepconsumer dù dimensions khớp. Final producer dùng
native viewport tiles tại original target size, normalized sang CSScapture dimensions, giữ tilePNGs/hash/coverage.
Old CDP images không được dùng để certify finalappearance. Reviewer đọc producer và đối chiếu exact current source.

## D01–D08

| ID | Bằng chứng | Trạng thái |
|---|---|---|
| D01 | Full4targets/48rows/40PNG+8sourceN/A, current7sourcehashes, validator negatives và independent audit | PASS scoped |
| D02 | Loading/error DOM/status và actual late-Agent-response fence, wrong/stale metadata denied | PASS scoped |
| D03 | Empty no fabricatedprofile/level; recordedhistory/hashwrapping/overflow trên cả consumer | PASS scoped |
| D04 | Office pending selection/action/refresh locks, unknown no duplicate commit; synthetic no-worker scope | PASS scoped |
| D05 | Registry operations absent dù DTO có operations, 4applicable states×4targets | PASS scoped |
| D06 | Tab/ShiftTab/Enter refresh, slowloading focus restore, focus not stolen, labels/status/contrast/geometry | PASS scoped |
| D07 |40realcomponent PNGs/4dark targets, exactshared tokens, normalizedtile composition và visual review | PASS scoped |
| D08 | Independent1018Node/14focused/21legacyGUI177/4matrix, source/config/deps integrity và disclosed QA-onlyfix | PASS scoped |

## Independent reproduction và QA-only bootstrap correction

`results/qa-isolated-final/run.py` tạo clean-copy `/private/tmp/agent-studio-qa-phase92d-consumer-hweosofz/source`.
Build/C helper/typecheck PASS; full1018/1018,0fail/cancel/skip/TODO;124testfiles exactdisjoint2shards494+524,
aggregate106.549s dưới180s, concurrency4/cap90s mỗi shard giữ nguyên. Focused14/14 nằm trong1018.
Fresh renderer/preload và21legacy Electron modes/177checks PASS;4targetmatrix+explicitvalidator40PASS/8sourceN/A PASS.
Commands tuần tự/privateHOME, không network/install/cold npm ci/publisher-signature proof mới.

448originalfrozen source/config/driver files và30installed pinned dependency trees giữ nguyên SHA256/size/mode/link
ở root/copy. Included app-scan.json cho existingNodecase, matrix/legacydrivers, evidencevalidator và originalpixelmodule.

Initial direct Electron ESM pixel-audit entry awaited app.whenReady during bootstrap và hết bounded240s,
không sinh pixelverdict. Failure giữ nguyên tại `reproduction-before-pixel-bootstrap-fix.json`; old orchestrator
bytes ở `run-before-pixel-bootstrap-fix.py`. Không đổi runtime/tests/config/existingcaptured drivers/pixelmodule.
Thêm một QA-only dynamiclauncher sau check, hash/size/mode/copy và addedAfterCheck được ghi riêng trong
`reproduction.json.postCheckToolingFix`; không thay original448hashes hoặc che timeout. `resume-pixel-audit.py`
chạy riêng audit qua launcher, recheck originalsources/deps. HeavyNode/GUI/matrix không lặp vì chỉ QAbootstrap đổi.
Future fresh-copy orchestrator đã copy/hash/invoke launcher; exactbefore/after hashes tại tooling-amendment.json.

NativeImage audit decode40composedPNGs và56retainedviewporttilePNGs; everybitmap slice/width/height/coverage
khớp byte-for-byte, `consumer-matrix/pixel-audit.json` PASS. Launcher chạy0.7s gồm finalmetadata audit.
Đây là exactnormalizedretainedpixels reconstruction, không anti-forgery proof trước maliciousproducer hoặc chứng nhận arbitraryPNG safety.

## Visual review

Reviewer trực tiếp xem12finalcopyimages: compactenOffice cả6states; desktopviRegistry cả4states;
compactviRegistryhistory vàdesktopenOfficehistory. Header/border đầy đủ, longrunID/hash wrap đọc được,
loading refreshdisabled, error/message rõ, empty no defaultlevel, pending/unknown actionsdisabled,
Registry không có operations, title/text/targetlanguage nhất quán. Đây là scoped visual review trên fixeddata;
40cells còn có automated DOM/layout/contrast/token checks và decodedpixelprovenance, không exhaustive UX review mọipossibledata.

Final audit tại `results/qa-isolated-final/final-audit.json`; source/evidence/checkpoint sẽ được readonly audit
sau root đóng mốc. Real restricted-session model readback, provider/OS/credentials/supervisor, managed rollout,
signing/notarization/release,9.3reportsUI và9.4whole-phase acceptance giữ gate riêng.
