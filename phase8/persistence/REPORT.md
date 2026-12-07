# Phase 8.1B — Persistence và admission

Mục tiêu: durable instruction-only skill catalog/profile/enrollment/step và execution pins cho controlled headless workflow. Release BLOCKED; native và merge OFF. Không chốt toàn Phase8.

## Thiết kế và hành vi

SQLite schema23 opt-in, sáu bảng append-only với immutable update/delete triggers. Catalog publish dùng CAS và global skill(id,version) hash chống đổi nội dung dưới cùng version. Profile gắn exact catalog/profile refs. Synchronous trusted host callback duyệt publication và enrollment; không callback thì default deny. Native Promise hoặc accessor/Proxy trong config bị từ chối; không coi instruction/hash là approval.

Run chỉ enrollment khi controlled/revision0/chưa reservation, có authoritative parent task context. Enrollment giữ project/run/root task/requirements/workflow hashes và selected profile/skill refs. Profile/catalog mới không sửa run cũ. Planning chọn stable Agent và actual role, pin child task, compile literal instruction JSON vào request trước fresh-context input hash và byte budget; reservation nằm cùng workflow transaction.

Admission kiểm lại live registry, rules/ceiling, workflow/input/context và skill snapshot; run đã enrollment không được bỏ skill ref để fallback. Ghi execution, epoch, workflow/rules/memory/identity và skill snapshot cùng journal transaction trước provider execute. SQL fault rollback toàn admission; retry phải qua checks hiện hành. Quota/cancel không đổi pin hoặc tự chuyển account. Skill text không mở thêm quyền/tool.

## Compatibility và giới hạn

Default constructor, desktop và managed installer protocol1 vẫn schema22. Database23 yêu cầu explicit skills option; default từ chối trước PRAGMA ghi. Existing23 phải có exact skill table/trigger SQL trước mở. Không sửa managed22 gate hoặc migration policy. Chưa enable skills trong packaged desktop: cần ABI/migration/update/rollback qualification riêng; không hạ user_version bằng tay.

Authority callback chỉ do trusted host cung cấp; không expose cho model/renderer. Append-only trigger/hash không chống arbitrary SQL/filesystem owner. Instruction selection không thực thi skill/plugin hoặc chứng minh model tuân thủ text; tests dùng FakeProvider và local fixtures, không provider/account thật. Byte budget không là tokenizer enforcement. Chưa XP/level/evaluation, solo-role UI hoặc office dashboard.

## Kiểm thử và finding

Developer focused: 10/10 PASS, gồm reopen trước admission và subprocess Node readback sau completion; old run giữ profile1/new run chọn profile2; omitted/forged pin provider opens0; SQL fault rollback+retry; default22 refuse23 không đổi journal mode; quota/cancel+terminal routing+reopen; reservation SQL rollback/retry, root requirements change/retrofit deny và actual managed-state protocol reject23 không đổi journal mode.

Initial focused5case có1FAIL do fixture shutdown journal đã đóng; lifecycle có2FAIL do test gọi raw finishStep thiếu normalize qua coordinator. Sửa tests, giữ logs. Sandbox C compiler không tạo được file tạm trong hai lần fullcheck đầu; fullcheck ngoài sandbox đã build/helper/typecheck và822/822Node PASS. Lượt này chưa gồm QA cases và constructor fix cuối, không dùng thay qualification cuối.

QA độc lập tái hiện getter config thay authorize giữa validation và capture (qa-authority-before-fix.log FAIL). Đã sửa descriptor validation/capture một lần trước filesystem: accessor/symbol/proxy/unknown fields bị từ chối. Không kết luận callback là security boundary trước host code tùy ý.

Lượt qualification trước: developer834/834Node PASS và independent isolated834/834Node+9focused PASS. Tuy nhiên fresh desktop build FAIL do SDK index thêm Node util qua transitive import vào browser preload. Root đã gọi tiếp Electron driver sau build FAIL vì shell không chặn lệnh sau;148 assertions ở developer-electron-final dùng bundle cũ, **không là qualification bản build mới**. Initial independent reproduction FAIL/build-desktop.log và root developer-desktop-build.log giữ nguyên; không dùng các con số Node/Electron đó để chốt source mới.

Đã tách normalizeSkillAdmission có util.types.isProxy vào host-only SDK subpath `./skill-admission`; browser-safe SDK index chỉ giữ SkillAdmission type. Không externalize Node hoặc đổi preload platform để né sandbox. Fresh build-desktop-fixed và combined19focused PASS. Bản sửa này đã qua full build/helper/typecheck và **834/834 Node PASS**, command72.002s/concurrency4/cap90s. Fresh desktop build được chạy bằng lời gọi riêng và exit0 (developer-desktop-build-qualified.log) trước khi khởi động hồi quy Electron. Electron bản build mới **18 mode/148 assertion PASS** (developer-electron-qualified), cap mỗi luồng50s giữ nguyên. Independent fresh-copy cuối: **834/834 Node PASS** command74.076s/cap90s, **9/9 focused PASS**, fresh desktop build PASS, **18 mode/148 Electron assertion PASS**. 378 source và30 installed dependency trees không đổi hash trước/sau. Không cold npm ci hoặc xác minh publisher signature mới. Sau hai finding đã sửa, không còn blocker trong phạm vi headless8.1B; xem QA-REPORT.md.

## API host và thay đổi

Host headless mở journal với `{skills:{authorize}}`, gọi `journal.skills.publishCatalog(...)` → `publishProfile(...)` → `enrollRun(...)` trước khi advance run; sau đó coordinator plan/execute tiếp tục dùng workflow APIs hiện có. Reopen để thực thi historical pin dùng `{skills:{}}`, không cần cung cấp quyền publication. Không truyền option là đường legacy22, không tự tạo enrollment.

Thay đổi runtime: provider-sdk thêm validated SkillAdmission ref; account-manager chụp ref trước async boundary; agent-core yêu cầu journal hỗ trợ skill admission; database thêm repository và schema opt-in, nối workflow reservation/input và atomic execution pin; runtime coordinator truyền exact pin. Foundation module không đổi. Tests helper mới tái sử dụng synthetic role/account/provider fixtures; không đọc credential. Danh sách file thay đổi có hash ở results/checkpoint.json và changed-files.txt khi milestone chốt.

## Chốt mốc và gate còn lại

**8.1B SCOPED_COMPLETE** ở phạm vi controlled headless tổng hợp đã kiểm chứng. Checkpoint mới nối foundation; mọi log FAIL được giữ và phân loại, không đổi baseline30 hoặc timeout để đạt. Không chốt toàn Phase8, không phát hành hoặc merge.

Gate còn lại trước packaged skill enablement: managed ABI/schema23 migration/backup/update/rollback qualification. Phase8 còn evaluation/evidence/level policy, solo-role workflow, office dashboard và integration/owner review. Provider/account thật, native/OS/production supervisor và Developer ID/notarization chưa được qualification trong mốc này. Release BLOCKED; native/merge OFF.
