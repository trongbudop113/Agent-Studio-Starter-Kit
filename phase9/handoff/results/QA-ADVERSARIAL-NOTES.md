# Kiểm tra độc lập 9.2B — focused adversarial

Ngày báo cáo: 2026-12-09 (Asia/Ho_Chi_Minh). Đây là QA focused trên workspace phát triển, chưa thay thế reproduction trên bản sao source đóng băng hoặc QA toàn milestone. Release BLOCKED, native OFF, merge OFF.

## Kết quả

Lệnh `node --test --test-concurrency=1 tests/qa-verified-handoff.test.ts` đạt **16/16 PASS**, không skip/cancel/todo, 9.183 giây. Bằng chứng cuối: `qa-adversarial-final-v3.log`. Typecheck `node node_modules/typescript/lib/tsc.js -p tsconfig.tests.json --noEmit` exit 0 tại `qa-adversarial-typecheck-final.log`; lượt này bao gồm VH01–15, VH16 được thêm sau và sử dụng các kiểu có sẵn. `git diff --check` exit 0. Không chạy full Node hoặc Electron từ agent QA trong lượt này.

| Nhóm | Kiểm chứng |
|---|---|
| VH01–02 | Proxy/accessor không được đọc; duplicate refs/criteria, thiếu hoặc sai criterion, false PASS, sai loại evidence/project/revision/hash bị chặn |
| VH03,16 | Repository riêng không thể bỏ verifier; replay offer và direct workflow finish đều kiểm lại actual artifact |
| VH04–05 | Sai actor, revision, objective bị chặn; design-review reject giao lại đúng Designer, không mặc định Developer |
| VH06 | Mất declaration/policy/offer/acceptance không chuyển sang legacy admission |
| VH07–08 | Giới hạn content, đầy đủ policy criteria và QA stage; options chống accessor và snapshot callback |
| VH09,12–13 | Chặn nested mutation; drift trong callback bị phát hiện; transaction preview chặn competing connection đổi member authority |
| VH10–11 | Schema trigger bị sửa bị từ chối trước mutation; sau recipient admission không nhận decision mới |
| VH14–15 | Chặn text control/bidi/surrogate và credential marker tổng hợp; callback async hoặc thiếu authority không thành chứng cứ hợp lệ |

## Failure và correction được giữ lại

`qa-adversarial-initial.log`: 9/12 PASS. Hai expectation fixture chưa đúng: empty criteria gặp chặn mạnh hơn `HANDOFF_UNMAPPED_ARTIFACT`; analysis-review rejection theo graph hiện hành đi owner pause, không trở lại Analyst. Test được sửa để chấp nhận đúng error precedence và kiểm design-review rejection có tuyến retry Designer thực tế. Không đổi production để làm hợp các expectation này.

VH12 phát hiện defect thực: reader đọc artifact A, rồi callback đọc B thay đổi A; preview trả snapshot cũ mà không kiểm lại actual A. `qa-adversarial-corrected.log` tái hiện 11/12 PASS với duy nhất failure này. Root sửa production để kiểm lại content sau callback/verifier và revalidate authority; VH12 PASS trong mọi log cuối. Giới hạn vẫn là bounded opaque immutable-revision host contract, không chứng nhận atomic filesystem snapshot hoặc host callback độc hại tùy ý.

`qa-adversarial-extended.log`: 14/15 PASS; VH13 kỳ vọng mutation được authority guard phát hiện, nhưng transaction đã ngăn competing write trước bằng `database is locked`. Fixture được sửa dùng competing SQLite connection với busy_timeout=0; xác nhận write bị chặn, role giữ nguyên, admission vẫn yêu cầu readback. Không đổi production để làm hợp expectation này.

`qa-adversarial-typecheck.log` giữ lỗi TypeScript fixture absent-authority dùng explicit undefined không phù hợp exactOptionalPropertyTypes. Fixture sửa thành omit optional key; typecheck cuối exit 0. Các log final/v2 và single VH16 được giữ, không ghi đè FAIL.

## Giới hạn và bước tiếp

Main callback là authority xác minh actor và readback receipt; chưa chạy một model readback session thực hoặc chứng nhận khả năng hiểu ngữ nghĩa. Không có provider/account thật, OS credential/process sandbox, signed owner authority hoặc release verification từ các test này. Chưa xác minh master component consumer consistency; chưa có handoff UI hoặc QA đóng toàn Phase 9.

Root cần chạy suite đầy đủ, fresh build và regression UI theo quy trình; independent reproduction/checkpoint trên source đóng băng vẫn còn trước kết luận milestone. File QA thay đổi: `tests/qa-verified-handoff.test.ts`, các log và tài liệu trong `phase9/handoff/results/` nêu trên. Agent QA không sửa production.

## Supplemental composition API trước freeze

Manual script ngoài bộ 16 tests: `repro-enroll-composition.mjs`. Qua supported `TeamRouteAuthority` callback khi tạo route khác, gọi public composition `enrollRoute` với legacy route không khai báo handoff và historical run revision 0 trong transaction hiện hành. `enroll-composition-before-fix.log` chứng minh actual revision 1 nhưng method trả thành công và ghi một orphan `handoff_runs` row. Không dùng SQL sửa giả authority; SQLite connection quan sát chỉ SELECT. Đây là consistency defect trong trusted composition contract, không phải chứng nhận vượt security boundary từ bên ngoài.

Root sửa kiểm actual current run/revision, exact durable declaration và callback/busy guard trước ghi. Hai lần chạy script `--expect-deny` sau sửa exit 0: historical run bị `HANDOFF_ENROLL_REVISION` (`enroll-composition-after-fix.log`), fresh legacy revision 0 bị `HANDOFF_DECLARATION_REQUIRED` (`enroll-composition-fresh-after-fix.log`); cả hai không ghi row. Policy callback ban đầu đã bị `HANDOFF_CALLBACK_REENTRY` chặn đúng; log probe giữ riêng. Một probe fresh sau khi dist đã sửa nhưng expectation script còn cũ thất bại assertion vì method đã từ chối đúng; giữ rõ tên `enroll-composition-fresh-postfix-old-expectation.log`.
