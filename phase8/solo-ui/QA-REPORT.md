# QA độc lập — chọn role/Agent và tạo solo task

**SOLO UI PASS — scoped development UI metadata creation. Phase8 IN_PROGRESS; release BLOCKED/native+merge OFF.**

Phạm vi: UI chọn role và đúng Agent, xem purpose/skill đã duyệt, native-confirmed metadata creation vào backend solo existing schema25. Chỉ tạo task, không provider execution, publisher mutation hoặc handoff quyền. Default/managed22 không nâng schema; packaged opt-in bị từ chối. Development mode có state directory riêng mặc định, không tự migrate ordinary studio-state; explicit APP_STUDIO_STATE_DIR là main/owner config.

## Final qualification thực tế

Fresh isolated copy **396 source files và 30 installed dependency trees**, private HOME/TMP/PATH, không network/install/cold npm-ci. Source/dependency bytes/mode/link hashes trước/sau giữ nguyên; reproduction.json PASS. Đây là controlled-environment qualification; rủi ro CLI fixture availability ở milestone trước được giữ, không tuyên bố môi trường mặc định bất kỳ luôn đạt.

- Build/helper C/typecheck PASS; default **878/878 Node tests**, 0 fail/cancel/skip, command **82.754 giây**/TAP82.721 giây; concurrency4/cap90 không đổi.
- Own focused **9/9 PASS**, developer4+QA9 là13 focused cases nằm trong full suite.
- Fresh desktop build riêng exit0 trước GUI; **19 actual Electron modes/158 assertions PASS**: 10 solo UI mới và148 hồi quy cũ.
- Root controlled full878/878 command79.852 giây và fresh bundle/19mode158 PASS là bằng chứng riêng. Không có unchanged-suite retest để lấy PASS ở source cuối milestone này.

Own actual solo UI checks: limited preload read/create; chọn role xóa Agent selection và actual Tab keyboard navigation; malformed/cross-window IPC không mở dialog; native cancel không ghi; Agent revision và root inode đổi sau review bị fence; same-URL reload bỏ stale commit; exact UI-created task/criteria/literal detail không provider launch/team dispatch; lost response retry/reopen không cần native confirm lần hai; compact English không overflow. Ba screenshot form/created/compactEN được QA xem, human role/Agent names và requirements literal đọc được.

Bằng chứng tại results/qa-isolated/check, focused-skills.log, build-desktop.log, electron/summary.json với19 records và reproduction.json. Native dialog answers trong actual Electron harness là injected main-only fixture; không chứng nhận human long-text review/production owner identity. Không cộng GUI check count thành node count hoặc provider launch proof.

## Finding và focused QA

QA-SUI05 actual FAIL: browser bridge đọc requestId accessor của transport response trước descriptor snapshot. Getter chạy1 lần thay vì0, rồi response mới bị reject. Log qa-transport-before-fix.log giữ FAIL. Developer snapshot toàn record trước field access, enum type strict và array own-index descriptors. Final focused9/9/typecheck PASS, getter không chạy. Không coi descriptor fix là OS hoặc authority boundary proof.

Initial matrix có3 fixture failures: deny grant trả SKILL_STORE_FIELDS/SOLO_FIELDS thay regex AUTHORITY, và project registry đúng từ chối reuse cùngpath. QA sửa regex nhận đúng deny classification và tạo second project directory riêng. Các log được giữ, không gọi fixture correction thành business bug. Finding accessor thực tế có log riêng.

Chín own cases kiểm canonical request key permutation/lostreply/reopen dù Agent đã rename; hai prepared same request commit một durable assignment; plan single-use; no ambient catalog/profile publication grant; reentrant host.commit BUSY và publisher denied ngay trong active grant; project revocation giữa review/commit/read; SQL fault skill enrollment rollback toàn task rồi fresh retry; request/response accessors/coercible enum/sparse arrays/transport extra authority and exact opaque choice correlation; cancel/reload/busy/native frame guard; retry không cần dialog thứ hai; foreign project scope trả null trước solo materialization; generated solo workflow không clone qua genericteam; packaged flag rejection trước journal creation.

## Durable semantics

Không thêm schema26. Run/task IDs main derives từ projectId+requestId; initial context marker lưu canonical request/hash, choice/profile/purpose/skill selection cùng assignment/workflow/context/enrollment trong một transaction. Lookup đối chiếu immutable history và exact request, không current latest catalog. Canonical criteria/requirements là dữ liệu literal; title/requirements/orderedcriteria phải giữ nguyên. Different payload với cùng requestID conflict, không tạo task mới hoặc đổi người.

Transient grant private main chỉ cho exact Solo.create và skill.enroll plan hash, consume đúng thứ tự, finally clear; không catalog/profile publish hoặc handoff. Role/Agent revisions/profile/catalog/skill/effective-rule/project identity revalidate trong beforeCommit transaction. Native dialog review metadata plan, không tự chứng minh production owner identity hoặc mở permission/provider.

UI feature development opt-in schema25; main dùng app.isPackaged thật. Managed protocol1/schema22 vẫn từ chối state25 và packaged development flag trước open. Existing team task path cần regressions riêng; old preload keys giữ nguyên khi feature off. Solo task detail là recorded metadata, không fake progress/QA PASS/merge approval.

## Giới hạn

UI này chưa có execute button/actual solo launch qua renderer; headless coordinator vẫn scope đã qualify trước. Không evaluation level UI, office dashboard hoặc toàn Phase8; không style/XP mặc định. Adhoc/native/sign/notarize/release gates giữ riêng, không cấp quyền từ skill/catalognames/model. Không đổi30requirements hoặc dùng tài khoản thật/network install. Final checkpoint phải giữ historical source boundaries và mọi FAIL trước sửa.

## Bằng chứng trước final

Developer initial actual UI fixture retry sau inode replacement vô tình lại thay inode trong confirmation; sửa fixture để cancel đúng lượt thứ hai, không gọi đó business bug. Một redundant window.closed listener mới được bỏ vì đã có webContents destroyed và valid window checks; không setMaxListeners để che warning. Final actual GUI source qua lượt kiểm mới, không suy từ candidate cũ. Final choice token response phải khớp request, old preload keys khifeature off vẫn được hồi quy.
