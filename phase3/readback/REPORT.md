# Phase 3 — Trusted readback và token-budget admission

Ngày 2026-11-28, Asia/Ho_Chi_Minh. Tiếp ADR012 theo owner; nhánh codex/phase-3-memory-recovery. Đây là milestone headless của Phase 3, chưa đóng toàn Phase 3 hoặc bắt đầu Phase 4. Checkpoint trước tại ../backup/results/checkpoint.json được giữ nguyên.

## Triển khai

RecoveryCoordinator nối checkpoint restore, AccountManager, trusted TokenCounter và ReadbackDriver. Snapshot scope, expected context/rules/workflow, receipt và budget trước await; đếm toàn continuation prompt và readback prompt, kiểm provider/model/counter version/input hash, số nguyên dương và input + output reserve + overhead <= context window. Thiếu counter, mismatch hay overflow chặn trước driver/claim; không cắt bỏ requirements/decisions/knowledge để vừa budget.

Driver nhận prompt, frozen binding/account/provider selection, frozen budget (gồm model/configuration/output reserve) và AbortSignal. Trusted host phải thực thi model pin, giới hạn output và readback-only/no tools bên ngoài prompt. Structured readback chỉ nhận năm trường requirementsHash/contextHash/approvedDecisionIds/completedSteps/pendingActions, giới hạn số phần tử và tổng UTF8 nội dung list 1MiB, rồi so khớp context đã pin. Prompt instruction không tạo sandbox hoặc permission boundary.

Sau mỗi async boundary kiểm lại deadline, context/checkpoint/binding; trước claim cần driver xác nhận stop=true. Lỗi counter/driver được thay bằng mã lỗi cố định, không đưa raw provider diagnostics vào journal. Deadline/caller abort/shutdown đều hủy preparation; cleanup chưa xác nhận giữ coordinator blocked và manager.canCloseJournal=false. Pure counter còn pending sau bounded cancellation không được truy cập DB/provider; callback verification có closing/abort fence trước truy cập DB sau await. Đây là trusted host contract, không thể cưỡng chế một hàm JavaScript tùy ý chỉ bằng interface.

SQLite schema6 thêm memory_recovery_admission với allowlisted immutable-by-application proof metadata: binding/account/provider/model/config refs, context/input/readback hashes, token counts và budget. Proof và one-shot claim cùng transaction; execution core hash prompt snapshot thực tế rồi journal.begin kiểm inputHash/binding/account/provider/context cùng latest source execution. Không persist raw prompt trong proof. Claim đã tạo nhưng chưa consume không tự reclaim/retry; cần xử lý authority riêng, không replay side effects. Đường recover byte-budget cũ vẫn giữ tương thích cho trusted callers, chưa trở thành tokenizer-enforced mặc định; dùng RecoveryCoordinator mới để có proof.

## Kiểm chứng và lịch sử

Developer candidate build/typecheck/236 tests PASS tại results/developer-candidate/. Lượt đầu results/developer-first/ giữ FAIL do test kỳ vọng pure-counter cancellation phải giữ canCloseJournal=false; đã sửa kỳ vọng theo bounded pure callback contract và bổ sung kiểm snapshot mutation riêng. Không sửa log cũ để thành PASS.

Independent QA và clean-copy reproduction cuối được ghi trong QA-REPORT.md và results/checkpoint.json. Các logs là bằng chứng thực thi; checkpoint ghi actual counts, source/evidence hashes và changed files so milestone trước. Repo chưa có commit, source.diff là snapshot so rỗng, không phải diff từ commit đã merge.

Demo scripts/phase3-readback-demo.mjs chạy synthetic canceled-task → checkpoint → count/readback/stop → durable proof → managed execution completed, giữ agent/task và safe-close. Counter fixture dùng UTF8 byte làm đơn vị tổng hợp chỉ để kiểm orchestration; KHÔNG phải tokenizer thật hoặc ước tính token dùng production.

## Giới hạn và bước tiếp

Chưa có native tokenizer/model verification hoặc readback backend được enable. maxOutputTokens/overhead là cấu hình trusted caller; SDK/native adapter hiện chưa enforce model/output pin cho continuation. Các proof kiểm metadata và prompt, không chứng minh native provider đã chọn đúng model, tính đúng bill hoặc không chạy tools. Trước enablement phải có model-specific tokenizer, adapter capability/configuration contract và host-side output/tool controls cùng provider policy/account evidence. Real providers vẫn default-disabled.

Không model/account/CLI auth/network thật ở milestone này; không account rotation, đọc credential, deployment, commit hoặc merge. Cleanup là local confirmation, không remote cancellation acknowledgement/exactly-once external side effects. Approval/supervisor refs là trusted application contracts, chưa UI/chữ ký/OS supervisor. Backup live adoption, production authority, native readback/tokenizer và physical retention vẫn là hạng mục tiếp theo cần phạm vi riêng. Không tự chuyển Phase 4.

## Kết quả cuối milestone

**Build PASS, typecheck PASS, 242 tests PASS / 0 FAIL / 0 skipped / 0 cancelled** ở developer-final2, QA độc lập qa-final và clean-copy repro-final/check. Tăng 26 cases so baseline216: 20 developer +6 QA, không phải 242 cases readback mới. Cài sạch offline npm ci --ignore-scripts PASS; demo trên bản sạch completed, durableProof=true, stableAgent/stableTask/canCloseJournal=true. Source và evidence hash được đối chiếu tại results/verification.json.

QA thu FAIL thực tế 4 PASS/1 FAIL ở results/qa-negative-initial do request driver thiếu budget; đã sửa frozen budget và selection, retest PASS. Giới hạn tổng response là finding từ review được gia cố rồi test; concern late DB sau shutdown không xác nhận là bug vì đã có closing fence. Giữ rõ provenance và mọi log lỗi ban đầu. Không còn finding mở trong phạm vi orchestration fixture; native tokenizer/model/output enforcement vẫn là blocker cho real enablement.

Bước tiếp đề xuất trong Phase 3: thống nhất model/output capability contract cho native adapter và tokenizer đã xác minh, rồi chạy provider-specific readback với host kiểm soát tools sau khi có account/policy evidence phù hợp. Không tự bật provider hoặc chuyển Phase 4.
