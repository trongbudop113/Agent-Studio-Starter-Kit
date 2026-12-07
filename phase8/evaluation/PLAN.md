# Phase 8.1C — Evaluation và level theo Agent

Owner yêu cầu triển khai và QA độc lập, đồng thời duyệt “cơ chế policy cấu hình; chưa đặt ngưỡng mặc định”. Kế thừa checkpoint8.1B 3d178eaedbd07e9896e2ed8b6e4fa988e46301f5c88309f93e23477a8ae785b8. Release BLOCKED; native/merge OFF.

Triển khai benchmark synthetic exact-utf8-v1 có version/role/case/prompt/expected; policy version gồm minimumEvaluated và ngưỡng level/điểm/số bài đạt do trusted host duyệt. Không tạo benchmark/policy/ngưỡng mặc định. Dữ liệu test có ngưỡng tổng hợp để kiểm boundary, không là policy sản phẩm.

Attempt phải được host duyệt trước execution, pin benchmark+policy và actual workflow step/input/skill/Agent/role; prompt phải bằng benchmarkcase request. Grading từ message stream đã validate do core chuyển trực tiếp vào cùng transaction journal append; không chấp nhận answer/score caller gửi sau execution. Lưu fragment hash/length/match, không rawoutput; completed mới được tính, quota/error/cancel/interrupted không cấp level. Giới hạn4096UTF8bytes/128messages, vượt là không đạt; không normalize/trim output. Mỗi message được mã hóa UTF8 riêng; không hứa bất biến khi provider tách cặp UTF16 surrogate giữa hai message (hai replacement sequences không bằng expected nguyên ký tự).

Progress theo stable Agent+historical role+benchmarkHash+policyHash, không theo account/provider. Score basis points = floor(distinct passed *10000 / toàn bộ số case), case chưa làm không được tính như PASS. Level unavailable/null khi chưa đủ minimumEvaluated; khi đủ nhưng chưa đạt ngưỡng thì0. Threshold phải tăng, minimumPassed không giảm; không XP. One attempt cho mỗi Agent/role/benchmark/case, kể cả failed, chống chạy lặp farm level. Retest đòi benchmark/campaign version mới được duyệt, progress track mới, không cộng dồn XP hoặc tự đổi kết quả cũ. Không claim general skill improvement từ synthetic exact output.

SQLite24 explicit evaluation+skills opt-in. Default22/skills23/managed22 giữ nguyên guard, không mở24 hoặc tự migrate production. Bảng definitions/attempts/fragments/results append-only; scoring và terminal event nguyên tử. Progress là derived view có evidence hashes, không sửa registry/permissions/skill profile. Managed migration/backup/update/rollback24 và UI là gate riêng.

QA: bounds/thresholds/zero evidence, source output giả/partial/quota/cancel, duplicates/version pinning/otherAgent/role+rebind, transaction fault rollback, schema preflight và browser build, fresh-copy Node/Electron QA độc lập. Không provider thật/fine-tune/install/network/deploy/merge.
