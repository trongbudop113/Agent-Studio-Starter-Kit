# Phase 8.1C — Evaluation và level riêng cho Agent

Owner duyệt cơ chế policy cấu hình có phiên bản, chưa đặt ngưỡng mặc định. Triển khai headless dựa trên stable Agent ID; release BLOCKED, native/merge OFF. Không mặc định fine-tuning hoặc chứng minh Agent thông minh hơn sau mỗi task.

## Hành vi

Host duyệt benchmark synthetic exact-utf8-v1 (role/version/cases/prompt/expected) và level policy có minimumEvaluated, minimumScoreBps, minimumPassed theo từng level. Publication append-only/CAS; không có policy/benchmark/default threshold sản phẩm. Ngưỡng trong test chỉ là fixture. Điểm = floor(số case đạt phân biệt *10000 / tổng số case trong benchmark); không bỏ các case chưa làm khỏi mẫu số. Level null khi thiếu bằng chứng; đủ mẫu nhưng không đạt threshold thì0. Level không sửa permission, registry, skills hoặc QA/merge gate.

Attempt đăng ký trước launch, pin exact benchmark/policy/skill/step/input và Agent/role; request hash phải bằng prompt benchmark case. Output do core nhận từ provider đã qua event validation được chuyển trực tiếp vào cùng transaction journal append. Caller không gửi answer/điểm để tạo kết quả. Chỉ completed có thể đạt; wrong output fail, quota/cancel/error/interrupted không tăng level. Kết quả gắn terminal sequence và fragment proof. Không lưu raw output trong audit hoặc evaluation store: fragment lưu hash/length/match và proof metadata; expected là dữ liệu synthetic do host duyệt.

Mỗi Agent+historical role+benchmarkHash+case có tối đa một attempt, kể cả execution mới hoặc policy mới; không farm XP bằng chạy lại. Retest cần benchmark version/campaign mới được host duyệt và có track mới, không cộng dồn XP hoặc tự thay score cũ. Các phiên bản không được hiểu như cùng bài đo so sánh trực tiếp. Hai Agent cùng role giữ tiến trình riêng, account/provider không nằm trong progress identity. Đổi role giữ lịch sử role cũ và không chuyển level sang role mới. Progress là derived read từ durable immutable evidence, không là bộ đếm tùy ý.

Exact output có giới hạn4096UTF8bytes/128messages, overflow không đạt. Mỗi message được encodeUTF8 riêng, không trim/normalize và không hứa bất biến khi provider cắt đôi cặp UTF16 surrogate. Đây là evaluator synthetic nhỏ; chưa có bộ benchmark năng lực Analyst/Developer/QA ngoài đời hoặc calibrated/generalized skill claim.

## Persistence và compatibility

Schema24 chỉ bật khi truyền explicit `{skills:{},evaluation:{authorize}}`; reopen enforcement với `{skills:{},evaluation:{}}` không cấp publication/attempt authority. Default22, skills23 và managed protocol1/schema22 từ chối24 trước PRAGMA ghi. Không nâng ABI managed hoặc auto migrate production. Definitions/attempts/fragments/results append-only trong journal; terminal event/result ghi cùng transaction. Public observer yêu cầu journal transaction; trusted host API không phải boundary trước arbitrary SQL/filesystem owner hoặc host code đã bị kiểm soát.

Trước packaged enablement cần migration/backup/update/rollback23/24 và supervisor/provider/OS qualifications riêng. Chưa có UI level/training runner, tự chọn bài học hoặc tự cập nhật playbook/skills. Không real account/provider/network/install/fine-tune/release/sign/deploy/merge ở mốc này.

## Findings và kiểm thử

Developer initial3/4: fixture giữ registry của journal đã đóng; sửa helper, không business regression. Typecheck phát hiện helper return type thiếu export và generator.return cần đối số; đã sửa. SQL fault test cố ý chèn terminal qua journal khi iterator core đang treo; rollback/retry/idempotence đạt, cleanup conflict do external append được assert rõ; không dùng unit này để giả actual provider completion. First end-to-end case chạy core/provider thật tổng hợp.

QA độc lập tái hiện hai lỗi có log trước sửa: (1) rehash attempt.expected khác benchmark khiến output sai được chấm đúng; (2) rehash matched/bytes/result nhưng giữ digest của output sai khiến progress tin cờ match. Đã thêm reconstruction liên kết benchmark/case/policy/step/input/skill/Agent/role và indexed columns; đọc definitions dùng cùng validator publication. Proof kiểm lại expected byte slice/digest/offset, metadata hash, audit message sequence/bounds và terminal state. Đây là defensive consistency, không là tamperproof trước chủ SQLite tùy ý.

Developer6focused PASS; independent10focused PASS. Bao gồm core output đúng/sai, null/level0/boundarylevel1→2, duplicate cùng sample khác execution/policy, historic version/role/Agent isolation, schema preflight, default deny/accessor rejection/invalid policies, SQL rollback, fragmented output và semantic corruption. Tất cả case nằm trong full suite, không cộng hai lần.

Developer full build/helper/typecheck **850/850 Node PASS**, test command74.965s/concurrency4/cap90s giữ nguyên. Fresh desktop build (lời gọi riêng exit0 trước GUI) và **18 mode/148 Electron assertion PASS**. Independent fresh-copy cuối **850/850 Node PASS**, command77.594s, focused10/10, fresh build PASS và **18 mode/148 Electron assertion PASS**. 382 source và30 installed dependency trees giữ nguyên hash/mode/link trước/sau; không cold npm ci hoặc publisher verification mới. Không dùng focused counts để cộng thêm vào850.

## Chốt mốc

8.1C **SCOPED_COMPLETE** ở phạm vi configurable synthetic evaluation/level headless; Phase8 vẫn IN_PROGRESS. Checkpoint mới nối8.1B, ghi rõ owner-approved policy mechanism/no defaults, initial findings và all final evidence. Không còn blocker chức năng trong phạm vi này. Trước rollout vẫn cần managed migration23/24, benchmark calibration thực tế, level UI/training lifecycle và các qualifications provider/native/release riêng. Release BLOCKED; native/merge OFF.
