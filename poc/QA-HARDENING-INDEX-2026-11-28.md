# Chỉ mục QA milestone hardening

Ngày 2026-11-28. **File này do primary agent tổng hợp, không phải báo cáo reviewer độc lập mới.** Không thay thế sign-off cuối còn thiếu.

## Cách ly credential

Reviewer độc lập đã tự chạy elevated fixture, source review và preflight adversarial; chỉ dùng marker giả. Báo cáo thật: [ISOLATION-AUDIT.md](results/hardening-2026-11-28/qa/ISOLATION-AUDIT.md).

Kết quả được reviewer ghi: sandbox PASS/worker exit 0; 19 checks, preflight 5 PASS. Không đọc auth/control/runtime thật, không query Keychain item. Source hash: `qa/source-isolation-final.json`.

## Độ bền checkpoint

Reviewer độc lập đã chạy regression và tự viết case đối kháng; hai bug có reproducer được sửa và kiểm tra lại. Báo cáo thật: [DURABILITY-AUDIT.md](results/hardening-2026-11-28/qa/DURABILITY-AUDIT.md).

Kết quả: regression 14 PASS (tám SIGKILL stages), adversarial 6 PASS. Chỉ kết luận trong phạm vi process-crash candidate, không physical power loss. Source hash: `qa/source-durability-final.json`.

## Claude và gate tổng

Artifact `qa/claude-scope.json` chứa bảy fixture PASS từ lượt QA; không có Claude CLI/account/runtime trong các case đó. Báo cáo review tổng chưa được reviewer hoàn tất: turn tiếp theo trả usage-limit error. Primary không nhận quyền tự ký kết luận QA độc lập, không chuyển account hoặc tạo reviewer mới để né quota.

Legacy host regression 21 PASS và RPC error controls 3 PASS là kết quả developer mới; không gán chúng thành independently rerun khi chưa có evidence.

**Final independent gate review: PENDING/BLOCKED. Phase 1 chưa bắt đầu.** Cần hoàn tất kiểm chứng Claude trong scope owner cho phép và review tổng sau khi reviewer khả dụng; báo cáo hiện có vẫn được giữ nguyên.
