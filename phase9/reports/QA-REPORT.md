# QA độc lập — Phase9.3A Agent reports / owner summary

Ngày2026-12-10 (Asia/Saigon), reviewer `/root/phase93_qa`.
**Verdict: PASS — R01–R08 trong phạm vi backend và staged qualification nêu dưới.**
Release BLOCKED; native/merge OFF. Chưa reportUI29 hoặc whole9.3/Phase9 completion.

## Phạm vi

Explicit schema29 reports trên handoffs28: immutable attributable report versions, typed role metadata refs,
source/verification observations, authorized bounded get/list và compact owner summary. Main approval/test
verification là trusted host contracts; command metadata không tự là actual command execution, refs không
semantic design/business proof, owner approval record không là signed human identity. Terminal-only failure
reports giữ lịch sử nhưng không thành verified PASS. UI29/managed/provider/OS/readback còn gates riêng.

## R01–R08

| ID | Bằng chứng | Trạng thái |
|---|---|---|
| R01 | Root4-role source pins/identity; AR02/11 actual kind/admitted snapshot versus mutable current label | PASS scoped |
| R02 | AR01/03/06 strict data/text/false PASS/source evidence; typed role refs claims tách host test/criteria proof | PASS scoped |
| R03 | RootCAS/SQLrollback; AR05/07/08 capture/Promise/reentry/drift; AR09 immutable rows; independent strictgrant replay probe | PASS scoped |
| R04 | Rootquota +AR15cancel/auth/error terminal-only history, later cleanup does not fabricate criteria verification | PASS scoped |
| R05 | AR04/09/10 authority/project/corruption/preflight; AR12/16 dynamic128KiB pagination; manualcheckpointscope5 | PASS scoped |
| R06 | AR13missing report, AR14verifiedextraFAIL, AR17actualrepairhistory, AR18derivedsnapshotcontradiction; root owner-review record evidence | PASS scoped |
| R07 | Root29reopen/oldreaderbyte refusal; AR05options/async denial/AR10triggerpreflight | PASS scoped |
| R08 | Actual1042/18focused/21legacyGUI +new4matrix/decodedpixels, recorded single QA-producer amendment and source/deps integrity | PASS staged |

18/18 focused cases tại results/qa-adversarial-final.log; global typecheck PASS qa-typecheck-final.log.
Các cases nằm trong1042, không cộng lặp. Manual5checkpoint corruption probes PASS ở qa-checkpoint-scope.json;
manual strict persisted-body grant/replay PASS qa-replay-grant.json, không cộng vào Node count.

## Defects và lịch sử giữ nguyên

AR14 actual extra regression FAIL từng bị summary bỏ qua khi required criterion PASS. Root readiness nay
kiểm verified tests/typed QA verdict/refs/pending/cleanup. AR18 deliberately rehashed derived criteria từng
được coi currentvalid; root đối chiếu materialized snapshot với actual offer trước current verification.
AR16 đo old oversized output theo budget128KiB mới được chốt; root dynamic list paging/compact summary đạt.
Root late strict-grant replay defect cũng đã fix và probe độc lập xác nhận identical body/grant hash ngay cả
khi artifact drift; get trả currentEvidence unavailable, không renew verification. Đây là data integrity/
trusted host contract checks, không security boundary trước arbitrary SQL/OS owner.

Initial QA setup thiếu destination parent cho inherited matrix driver được sửa trước mọi test.
First qualified-source attempt fullNode/focused đạt nhưng Office50s timeout. Separate logging diagnostic
xác định unbounded screenshot two-rAF wait sau assignment assertions đã đạt; visibility probe sau đó PASS
khi visible/focused. Original occlusion/throttling cause không chứng minh dứt điểm. Root sửa test-only
Office readiness: show/focus/test-window background-throttling off, require two actual frames với main2500ms
deadline; outer50s và functional assertions giữ nguyên. Auth replay product fix khiến root/independent full
Node và legacyGUI phải chạy lại. Original44files và FAIL được lưu tại qa-isolated-before-final-fixes.

## Qualification cuối và amendment minh bạch

Fresh independent copy chạy default check/build/Chelper/typecheck:1042/1042 PASS,0fail/cancel/skip/TODO,
exact126files/disjoint sortedmodulo2shards504+538, aggregate115.590s dưới180s; concurrency4/cap90s mỗi shard.
Focused18/18 và fresh renderer/preload PASS; toàn21legacy Electron modes/177checks PASS, gồm Office đã sửa.

Inherited matrix sau đó phát hiện assertion Tab roundtrip ở Registry trước Enter (desktop-dark-en).
Logging probe xác nhận Registry refresh là last control: native forwardTab wrap tới language selector,
khác Office next in-page button; exact original native/CDP race không tái hiện khi logging. Producer test
trộn native forwardTab/CDP reverse và đi qua document boundary, không phải product refresh-focus failure.
Root chỉ sửa tests/consumer-matrix-desktop-smoke.mjs: same-CDP ShiftTab FIRST rồi Tabforward giữa previous
control/refresh, explicit foreground/test throttling và bounded real paint. Không thay .focus thay navigation,
không đổi assertions/caps, product/backend/Node*.test/legacy21GUI/tools khác không thay.

Toàn453source/config/driver keys được so trước/sau; đúng một producer path thay đổi, SHA256/size/mode ở
producer-amendment.json. Original failed reproduction +producer bytes+matrix được lưu tại
qa-isolated-final/matrix-before-producer-amendment và reproduction-before-producer-amendment.json.
Final reproduction.json cố ý sourceUnchangedAfterRun=false/originalSourcesUnchanged=false;
runtimeAndNodeTestsUnchanged=true/sourceMetadataVerifiedAfterAmendment=true, đầy đủ qualificationAmendments
và commandHistory chứa original failure. Không giả tuyên bố toàn source frozen từ đầu. Các pass1042/18/21GUI
được giữ vì producer không được các stage đó import/chạy và mọi input khác khớp; không blind rerun heavy.

Copy duy nhất producer được duyệt rồi chạy lại TOÀN4targets với fresh private profiles:40applicable PASS,
8Registryoperations source-N/A, strict artifact/source/geometry/tile audit PASS. NativeImage decode40composed
PNGs+56retained CSS-pixel-normalized viewporttile PNGs, each bitmap slice byte-for-byte reconstruct exact
composed pixels PASS. Đây là real retained viewport pixels, không untouched physical-device-pixel promise
hoặc proof trước malicious producer. Final source/copy metadata khớp453keys;30installed pinned dependency
trees khớp SHA256/size/mode/link. Không cold npm ci/network download/publisher signature qualification mới.

## Visual review và giới hạn

Trực tiếp xem12finalcopy images: compactenOffice cả6states, desktopviRegistry cả4states,
compactviRegistryhistory vàdesktopenOfficehistory. Titles/borders/longrefs đọc được, padding16 nhất quán,
loading/pending controls disabled, error/unknown message rõ, empty không fabricatedlevel, readonlyRegistry
không operations.40cells còn có automated DOM/layout/contrast/token/keyboard checks. Đây là inherited
AgentProgress regression trên fixed fault-injection data, không reportUI29, full17views/WCAG/screenreader/
semantic UX certification hoặc mọi dataextreme/provider outcome. N/A không production exception approval.

Final audit results/qa-isolated-final/final-audit.json statusPASS; final source/evidence/checkpoint cần readonly
audit sau root closure. No automatic execution/account rotation/merge; native/merge OFF, release BLOCKED.
Historical CLI availability/managed/OS/credentials/supervisor/owner/signing/notarization/readback gates giữ.
