# QA độc lập — office dashboard và exact-Agent assignment

**OFFICE DASHBOARD PASS — scoped development UI recorded-status và metadata assignment. Phase 8 IN_PROGRESS; release BLOCKED, native/merge OFF.**

Owner chọn pixel art; implementation dùng CSS character/desk static, màu từ stable Agent ID, không animation giả worker đang sống. Scope: global registry có activity thuộc project đang mở, recorded counts/status và chọn exact Agent để tạo solo task metadata qua luồng grant/confirmation đã có. Không provider dispatch hoặc live worker probe.

## Final qualification thực tế

Fresh isolated copy gồm **407 source files và 30 installed dependency trees**, private HOME/TMP/PATH; không cold npm-ci/network/install. Node/focused/build stage độc lập đạt **891/891** command **83.370 giây**, focused **8/8** và fresh desktop build PASS. Giữ concurrency 4/cap 90 giây, không đổi production cap/assertion. Source/dependency bytes/mode/link hashes khớp trước/sau cả hai stage.

Lịch qualification tránh chồng tải: root Node → independent Node → root 20 GUI → independent 20 GUI. Runner tạm ghi NODE_PASS_WAITING_GUI và giữ bản stage `reproduction-node.json`; sau actual GUI và final hash checks, `reproduction.json` status **PASS**. Không dùng Node PASS để suy GUI PASS hoặc chạy lại full suite khi tách stage.

Actual Electron độc lập **20 mode /168 assertions PASS**: 10 office mới và158 hồi quy cũ. Root controlled full891/891 command83.332 giây và actual20mode168 là evidence riêng. Đây controlled-environment qualification; các CLI availability failures chưa rõ nguyên nhân của milestones trước giữ nguyên. Không tuyên bố universal host reliability.

Office actual checks gồm scoped recorded facts, expired lease vẫn unverified, exact same-role Agent qua keyboard/list, native cancel và same-turn double submit/đổi avatar bị fence, Agent revision đổi sau review, read error/age stale khóa assign, late response sau rời office, durable exact-Agent metadata assignment không launch/rotation, rename/role change/reopen và compact English. Native dialog answers được main-only fixture inject, không proof human owner identity hay human long-text review.

QA xem ba screenshot `office-room.png`, `office-assigned.png`, `office-compact-en.png`: static pixel characters theo Agent ID, room/list và human labels đọc được, worker unverified ghi rõ, form khóa đúng Agent, không thấy horizontal overflow. Không dùng animation để suy công việc đang chạy.

## Finding và focused QA

QA-OF01 actual FAIL: registry archived=2 bị boolean projection `===1` chuyển thành false, hiển thị Agent active. Log qa-archived-before-fix.log giữ0/1. Developer kiểm strict raw IDs/names/revisions/archived flags0or1 trước projection; final focused8/8/typecheck PASS. Đây display truthfulness/corruption coherence, không actual create-authority bypass vì catalog tạo task đã lọc archived=0.

Own matrix còn kiểm full count13 assignments nhưng list12/limited=true; không idle hoặc live status giả; project SQL filter tránh foreign corrupt workflow JSON; future provider timestamp giữ nhãn future, terminal state không bị polling sửa; execution-worker/step mismatch và missing event sequence làm whole read fail; DTO count/liveness/cursor/getter/array forgeries bị reject; project grant bị revoke trong materialization vẫn post-read deny/provider execute0; archived hợp lệ giữ identity/history và không vào creation choices.

## Trạng thái và assignment

Root workflow owner khác actual child worker được biểu diễn khác nhau. Agent cùng role có ID riêng; đổi role/account/provider không đổi stable character identity. Assignment solo được lưu main/DB trước bất kỳ execution; office click chỉ chọn exact Agent và mở form đã lock identity, native confirmation/current choice/grants/rules vẫn enforce. Refresh, chọn nhân vật và CSS không tạo execution hoặc đổi tài khoản để né quota.

ObservedAt là host read time, lastRecordedEventAt từ provider audit event; future/unavailable được hiện rõ. Lease active/expired là recorded local lease fact, không proof process sống hoặc đã dừng. Always liveStatusVerified=false; không worker probe trong scope. Không recorded project activity nghĩa không có hoạt động ghi ở project, không idle/ready. Quota/auth/error/completed counts có thể cùng hiện, không bị last-success che khuất.

Một read transaction giữ snapshot SQL scope trước materialization, full bounded counts và list limits rõ. Service kiểm project root/grant trước/sau; DTOs clone/freeze/dense/primitive. Errors, timeout hoặc stale snapshot khóa assignment tới refresh thành công; late response không thay selection/project mới. Room/list có keyboard alternative, pixel art không là security boundary.

## Giới hạn

Activity full dataset bị cap; vượt cap fail closed, không suy counts từ phần list12. Registry global được ghi scope riêng, không giả Agents chỉ thuộc một project. Provider timestamp không trusted wall-clock/liveness. Archived records hiển thị lịch sử, không đồng nghĩa assignable.

Đây development opt-in schema25 UI, managed22/packaged rollout vẫn blocked; native/merge OFF. Chỉ solo task metadata create qua flow đã qualify, không office execute button hoặc account/provider action. Detail mới có assignments/executions và approved skill preview trong solo form; chưa measured-level/evaluation/test-evidence/blocker history panel riêng. Không chốt toàn EXT02 hoặc Phase8.

Các fixture synthetic, injected native answers không là owner identity hoặc permission OS thật. Không cài dependency/network/real account. Inherited CLI availability risks từ milestones trước giữ nguyên, không kết luận mọi môi trường đều ổn. Before-fix FAIL và final actual qualification/hash sẽ được checkpoint sau docsDONE; requirements và historical artifacts giữ nguyên.

## Fixture corrections được giữ riêng

Developer GUI ban đầu dùng Enter sequence chưa đủ native char event; keyDown Enter + char \r + keyUp đã kích hoạt đúng mà không sửa UI để qua test. Lượt clock injection khác trả về Performance object không serialize được qua executeJavaScript; đổi IIFE trả primitive true, side effect clock chỉ thuộc fixture. Các log FAIL/correction được giữ, không gọi đó business runtime regression. Sau đó thêm synchronous child inFlight/parent blockedRef trước await để chặn same-turn double-submit/chọn Agent khác; final actual GUI kiểm cùng testcase count, không setMaxListeners hoặc nới assertion.
