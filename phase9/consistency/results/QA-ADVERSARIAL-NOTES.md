# Independent adversarial findings

Ngày2026-12-09 (Asia/Saigon), `/root/phase92c_qa`. QA chỉ sửa test, script/evidence và báo cáo; production fix do root thực hiện. Release BLOCKED/native+mergeOFF.

## DC16 — actual evidence drift defect

Initial `qa-adversarial-initial.log`:14/16 PASS,2 FAIL. Một FAIL là fixture scanner dùng `/var` alias; FAIL còn lại là defect thật. Sau canonical fixture correction, `qa-adversarial-canonical-fixture.log` đạt15/16, chỉ DC16 FAIL với `Missing expected exception`.

Tái hiện: evidence verifier trả verdict hợp lệ cho cell đầu; trong callback cell thứ hai, thay backing evidence của cell đầu. Các cell tiếp theo vẫn hợp lệ và inventory không đổi. Gate cũ chỉ rescan inventory ở cuối, không kiểm lại evidence đã xác minh, nên phát hành global PASS.

Root sửa bằng second pass reverify mọi eligible cell, yêu cầu status và verifierRef không đổi, rồi final inventory rescan. Sau sửa `qa-adversarial-final-v2.log`:16/16 PASS. Đây là bounded consistency check trong trusted callback contract; không atomic external evidence snapshot hoặc bảo vệ trước arbitrary malicious host có thể thay đổi qua lại có chủ đích. Main verifier phải enforce immutable evidence/project grants ngoài model.

## Fixture/typecheck corrections

DC15 ban đầu dùng Node tmpdir alias `/var/...`; scanner chặn `SCAN_ROOT` đúng yêu cầu canonical root. Fixture đổi sang realpath của private synthetic temp directory; không nới scanner.

Khi root thêm declaration `.d.mts`, QA bỏ stale `@ts-expect-error`; TypeScript sau đó phát hiện `.find` possibly undefined. Test có assertion nguồn fixture xác định nên thêm non-null proof tại lookup. `qa-typecheck-final-v2.log` rỗng/exit0. Không bỏ case, không đổi timeout/skip/assertion để che defect.

## Frozen focused scope

16 cases: attributable frozen report/nested consumers; project/generation/source pins; nested/mapping coverage; orphan/app coverage; matrix exactness; evidence/verdict; NOT_RUN/BLOCKED/FAIL; approved N/A; app pins/migration; options/getters/Promise capture; reentry; inventory drift; strict contract data; exact handoff report/identity/requirements; actual AST scanner unsupported/symlink; evidence drift.

Focused16 nằm trong full suite, không cộng lặp. Actual scanner kiểm static ECMAScript module convention trong configured roots, không tự nhận diện mọi semantic clone hoặc chứng minh mọi runtime branch/UX. SSR fixture update có hai consumer và nested variant; actual app graph source audit không thay state-by-state visual/accessibility checks của toàn app. Migration/rollback contract không tự thực hiện upgrade/deploy/rollback hoặc xác minh signed owner identity.

## Supplemental new guard probes

Root bổ sung static unsupported loader/CSS import detection, derived view-file screen coverage và unmapped multi-screen JSX source gate trước freeze. Independent manual `qa-extra-guards.mjs` kiểm ngoài16frozen cases: omission đồng thời scan screen/contract/matrix vẫn bị SCREEN_INVENTORY; shared JSX source thứ hai dùng ở cả hai screen nhưng thiếu master mapping bị UNMAPPED_SHARED_COMPONENT. `qa-extra-guards.log` hai scenario PASS, không cộng vào1004.

Root propagation fixture nay thực hiện source1→source2→source1 với actual build và hai SSR consumers mỗi lần; đây là controlled source restore/rollback evidence, không deployed app migration hoặc every-state visual qualification.
