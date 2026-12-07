# Phase 8.3A — Pixel office và giao task đúng Agent

Owner chọn pixel art phòng làm việc. Đã nối dev dashboard vào registry/journal và solo task create có native confirmation. Release BLOCKED; native/merge OFF.

## Hành vi và dữ liệu

Mỗi nhân vật là stable Agent ID, màu nhận diện deterministic theoID, không theo role/account/provider; avatar/bàn CSS pixel tĩnh, có name/role/ID và room/list. Không fake animation làm việc hoặc phần trăm. Role/name/account thay đổi vẫn cùng Agent; historical role của task/execution được giữ riêng. Registry global được ghi rõ, hoạt động chỉ thuộc project hiện tại.

Projection office đọc một transaction, phân trang24Agent gồm archived (disabled giao mới). Counts dùng toàn bộ bounded set, list12 có limited flags; không lấy status từ một last row rồi giấu quota/auth. Phân biệt solo assignment, team run owner và actual worker execution; owner không được gán trạng thái “đang làm” của worker khác.

Reserved là chưalaunch; running là ghi nhận journal, luôn worker liveness unverified. Lease hết hạn có label nhưng không tự recover/fence/mutate. Completed/cancelled/error/quota/auth/interrupted là durable states; cancellation request không được biến thành terminal cancelled nếu chưa có event. Host snapshot time tách provider event time, future provider timestamp vẫn không là heartbeat proof.

UI poll10s, timeout5s, stale15s theo monotonic receipt clock; lỗi giữ snapshot cũ có nhãn và khóa giao mới. Generation/unmount/serial fence response đến muộn. Main read kiểm actual sender/frame/URL và project pre/post authority; SQL chỉ materialize project data, không trả account/profile/auth/private authority/raw output.

Chọn nhân vật mở form locked role/Agent, không lấy Agent đầu tiên cùng role. Current approved catalog và native review/server SQL guard vẫn enforce đúng request. Đồng bộ blockedRef/inFlight ngăn chuyển người hoặc double-submit cùng JS turn khi dialog pending. Unknown response giữ exact request và chặn chọn người khác tới khi đối soát. Chỉ tạo metadata assignment/context; không gọi provider.execute, không auto fallback/rotation hoặc dispatch từ polling/animation.

## Findings và sửa lỗi

Developer initial0/5: query nhầm s.agent_id (workflow_steps lưu agentId trong body_json), đã sửa source; test đổi role sau quota bị registry chặn đúng REGISTRY_QUOTA_PAUSED, đổi fixture để kiểm role history trước quota và cập nhật catalog token đúng revision. Không nới quota guard. Final5developer và8independent focused PASS.

QA actual finding: archived=2 trong corrupted registry bị phép ===1 coi làfalse/active. Đã strict raw UUID/name/revision/archived0-or-1/role flag trước projection; corrupted metadata fail closed, không hiển thị giả active. Before-fix log qa-archived-before-fix.log giữ nguyên. Không coi SQLite hash/trigger là boundary trước arbitrary host/SQL/filesystem owner.

Initial Electron2/10 rồi keyboard timeout do fixture thiếu char event cho Enter; đúng keyDown+char carriage return+keyUp đã chọn bằng keyboard, không sửa UI thành pointer workaround. Sau đó6/10 và lỗi fixture performance.now trả Performance object không serialize qua executeJavaScript; IIFE trảprimitive sửa fixture. Log initial/Enter/keyboard đều giữ nguyên. Cuối10/10 actual focused PASS, gồm race doubleclick+otherAvatar cùng JSturn, không thêm dialog hoặc đổi target.

## Qualification

Combined13focused và build/typecheck PASS; focused cases nằm trong full suite, không cộng hai lần. Actual office focused10 PASS, PNG room/assignment/compactEN đã kiểm tra. Full controlled build/helper/typecheck **891/891Node PASS**, command83.332s/cap90/concurrency4, source401code files giữ nguyên trước/sau. Developer fresh build exit0 rồi **20mode/168Electron assertions PASS**. Independent fresh-copy **891/891Node PASS** command83.370s/cap90/concurrency4, focused8/8, fresh build và **20mode/168Electron PASS**. 407source/30installed dependency trees giữ nguyên hash/mode/link trước/sau. Các stage Node/GUI chạy tuần tự, không chồng tải, không thay cap hoặc assertion. Actual PNG room/assignment/compactEN đã inspect, pixel tĩnh/IDs/labels/unknown state đọc được và không tràn ngang.

Recipe kiểm soát HOME/TMPDIR/PATH từ lượt full đầu, same scripts/check.mjs cap90/concurrency4 và production timeout/assertions. Hai full CLI availability failures ở8.2A vẫn là inherited risk chưa rõ nguyên nhân, không coi đã sửa hoặc bỏ gate trước enablement. Không cold npm-ci/new publisher verification.

## Giới hạn

Dev opt-in25 dùng app room, default22/managed22 giữ nguyên. Không worker probe configured nên không có liveStatusVerified:true; trạng thái là recorded data có provenance, không SLA liveness/remote shutdown guarantee. Hoạt động mới chỉ assign metadata, chưa UI execute/recovery/handoff; skill preview dùng approved catalog, chưa measured level/evaluation/test-blocker history panel. Không claim toànPhase8/EXT02 đã đóng.

No real provider/accounts/credential/OS sandbox/production supervisor qualification; không installation/network/deploy/sign/release/merge. Managed migration/backup/update/rollback25, Office operational controls và skill/level/history integrations tiếp tục riêng.

## Chốt mốc

8.3A **SCOPED_COMPLETE — dev pixel office/recorded-state/exact-Agent metadata assignment trong môi trường kiểm soát**. Checkpoint nối8.2B; 30requirement hashes và parent artifacts giữ nguyên, all findings/fixture failures được giữ. Không còn blocker chức năng trong scope đã kiểm chứng. WholePhase8 vẫn IN_PROGRESS; operational UI, measured skill/level/history panels và managed/runtime/release qualification còn riêng. Release BLOCKED; native/merge OFF.
