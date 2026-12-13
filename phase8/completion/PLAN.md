# Chốt Phase 8 — integration, operational UI và QA độc lập

Owner instruction ngày 2026-12-07: hoàn thiện Phase8, kiểm thử QA độc lập; đạt thì chuyển Phase9. Release BLOCKED, native/merge OFF. Nhánh codex/phase-8-completion; không mặc định đóng Phase8 từ các scoped checkpoint cũ.

## Phạm vi hoàn thiện

1. Project-scoped skill/level/evaluation history projection; đọc lại chính catalog/profile/pin và bằng chứng grader hiện có. Không cung cấp raw prompts/answers, tài khoản, profile đăng nhập hoặc approval authority cho renderer.
2. Office detail và Agent detail hiển thị approved role skills, historical execution pins, benchmark/policy provenance và level đo được/chưa đủ bằng chứng. Khi chưa có campaign đã duyệt thì level unavailable; không đặt ngưỡng mặc định hoặc tự fine-tune.
3. Fixed IPC/UI cho solo execute/cancel/recover/handoff. Main sở hữu port/config/permissions/evidence/readback và native confirmation. Default không có operation host nên thao tác unavailable. Injected host thực nối WorkflowCoordinator→AccountManager→core→journal, giữ exact Agent và bounded workflow.
4. Core kiểm lại trusted host authority sau async capability preparation, trước admission/provider launch. Theo dõi pending launch khi shutdown, hủy/fence journal và không cho late success. Bounded core cleanup không tự chứng minh worker/OS đã dừng.
5. Regression, actual Electron, clean-copy independent QA; giữ FAIL gốc, report/checkpoint cuối, đối chiếu toàn EXT01–03 trước thực hiện conditional Phase9 transition.

## Ma trận nghiệm thu

| Yêu cầu Phase8 | Bằng chứng nền | Phần chốt cần xác minh |
|---|---|---|
| EXT01.1 role profiles khác nhau, selection hợp lệ | foundation/persistence tests | current skills UI và host reject ngoài quyền |
| EXT01.2 immutable version pins/rollback | persistence/QA version tests | history qua reopen; profile hiện tại tách historical pins |
| EXT01.3 evaluation/level có bằng chứng, không cấp quyền | evaluation tests | project history/scoring, campaign UI measured và Agent chưa đo unavailable |
| EXT01.4 stable Agent/role progress qua binding/provider | evaluation/registry tests | history theo stable identity, role snapshot, không account data |
| EXT02.1 stable character ID | office tests/Electron | existing room/list/keyboard regression |
| EXT02.2 giao đúng Agent, audit/race | solo-ui/office | native operation+IPC→core→journal, duplicate/pending avatar lock |
| EXT02.3 status thật, pause/stale | office/core | quota/cancel/error/recovery, cleanup không bị suy thành worker liveness |
| EXT02.4 keyboard/list và Agent detail | office Electron | compact capability/history panel, keyboard, no horizontal overflow |
| EXT03.1 chạy một role/exact Agent | solo/core tests | operation host chạy Analyst/Developer/QA, không launch role khác |
| EXT03.2 role permissions và QA/merge boundary | solo/rules/core tests | current ceilings unchanged; output-complete không là independent QA/merge |
| EXT03.3 reopen/recovery/context/pin/pause | solo/recovery tests | enter/resume exact readback, same Agent/skills, unsupported visible |
| EXT03.4 explicit team handoff/no replay | solo transfer tests | native-confirmed actual IPC transfer revision0, no team dispatch, exact retry |

Training lifecycle hiện dùng approved benchmark/policy/attempt→actual graded result→derived progress; retest cần campaign/benchmark version mới, không XP farming. Calibration năng lực thực tế chưa được owner duyệt; không lấy synthetic exact-output để chứng nhận chất lượng công việc tổng quát. Task-aware chọn “tốt nhất”, content/criteria/readback handoff bổ sung và reports thống nhất thuộc Phase9 theo ADR020, không dùng để bỏ các yêu cầu Phase8 ở bảng trên.

## Compatibility và gate tiếp tục giữ

Không schema26 hoặc dependency/install mới. Dev solo25 khởi tạo read-only evaluation repository trên DDL đã có; publisher/attempt authority mặc định từ chối. Default desktop/managed protocol vẫn22; dữ liệu25 bị reader cũ từ chối trước mutation như các tests hiện có. Narrow operation authority chỉ handoff/enroll được trusted main inject; không grant catalog/profile publication.

Managed25 migration/backup/update/rollback và packaged rollout vẫn chưa enable, không là release qualification từ dev-only tests. Native/provider/OS credential isolation/real supervisor/owner authentication/signing/notarization giữ gate hiện hành. CLI fixture availability FAIL gốc ở8.2A giữ risk cần điều tra trước enablement; qualification dùng môi trường HOME/TMPDIR/PATH kiểm soát với production timeouts không đổi. Không provider account thật/network/install/sign/upload/deploy/merge.

## QA

Root focused integration, reviewer adversarial independent tests, full default scripts/check.mjs và 21 actual Electron modes. QA clean-copy giữ source/dependency hashes trước/sau, stages Node/GUI tuần tự. QA report phải kết luận rõ các acceptance ở bảng trên, không chỉ đếm tests. Chỉ sau full evidence và independent closure verdict đạt mới đánh dấu Phase8 complete trong phạm vi local đã kiểm chứng và bắt đầu Phase9 theo conditional owner instruction.

## Tổ chức hồi quy sau khi suite tăng

Lượt full đầu source411 không đổi, build/helper/typecheck PASS nhưng test command cũ chạm cap90s tại871case; không có assertion FAIL trước timeout. Giữ log tại results/developer-unsharded-timeout/. Suite hiện916case. Default scripts/check.mjs chuyển sang hai shard tuần tự chia sorted files theo index chẵn/lẻ; mọi file đúng một lần, không skip/retry/quarantine. Mỗi shard concurrency4/cap90s, tổng test budget tăng minh bạch từ90 lên180s. Manifest và từng command/log được giữ; timeout/fail một shard làm toàn check FAIL. Outer QA harness dùng240s thay120s để chứa hai shard. Không đổi CLI/core/provider timeouts, assertions hoặc acceptance. QA độc lập kiểm union/disjoint và tổng số case; đây là thay đổi runner, không tuyên bố command giống baseline cũ.
