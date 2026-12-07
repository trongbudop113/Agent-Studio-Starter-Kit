# Checkpoint — Workflow foundation

Predecessor phase4/context/results/checkpoint.json400tests, owner conditional Phase5 activation ADR015. Branch codex/phase-5-workflow; unborn repository, không commit/merge/deploy.

Pure package workflow-engine có immutable graph/version/hash, role/agent ID selectors, explicit typed conditions, approval/permission declarations và bounded cycle metadata. Không actual transitions, XState interpreter, DB repository/run pinning hoặc positive approval/merge. Đọc PLAN/REPORT/QA-REPORT/results checkpoint trước tiếp tục.

Giữ actual3negative FAIL logs và retest/source/evidence hashes. Independent candidate418PASS nhưng final isolated QA/sign-off còn thiếu vì reviewer workspace credits hết; developer-isolated không thay independent QA. Chưa mở mốc persistence/XState cho đến khi hoàn tất QA gate. Mốc sau phải enforce counters/approval outside model, giữ action/recovery/quota/rules/context admission fences. Native/merge tắt, không Phase6/UI/release.
