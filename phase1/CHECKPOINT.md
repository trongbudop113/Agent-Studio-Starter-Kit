# Checkpoint Phase 1 — Provider SDK/core foundation (lịch sử)

> Checkpoint mới nhất: [INTEGRATION-REPORT.md](INTEGRATION-REPORT.md), [INTEGRATION-QA.md](INTEGRATION-QA.md) và `results/integration-checkpoint.json`. Mốc adapter trước: [CODEX-REPORT.md](CODEX-REPORT.md) và `results/codex-checkpoint.json`. Foundation + Codex candidate đã có QA fixture PASS; real smoke có evidence riêng. Nội dung bên dưới giữ trạng thái ban đầu, không đại diện phiên bản mới.

Ngày 2026-11-28. Nhánh `codex/phase-1-provider-core`, owner repository chưa có HEAD. Không commit/merge/deploy. ADR-009 ghi quyền chuyển phase và hoãn Claude; ADR-001–008 không đổi.

Đã triển khai SDK, registry, fake adapter, execution service và SQLite journal; build/typecheck/developer 35 tests PASS, demo ba scenario và clean-install verification có evidence trong results/. Không suy các PASS này thành independent QA.

Code thực thi chỉ fake fixture; real Codex/Claude adapters disabled. Không đọc/copy/log token, không dùng real account/profile hay production data trong Phase 1 tests. Account test Codex còn ở ngoài repo từ Phase 0 không được truy cập trong đợt này.

`results/checkpoint.json` là chỉ mục milestone ghi hash source/docs/evidence và authorization. `results/source.diff` là patch file mới so với file rỗng vì repo chưa có initial commit; không dùng `git diff` trống trên untracked files làm bằng chứng. Generated dist/node_modules không được commit hoặc coi là source authority.

Blocker: independent QA Phase 1 chưa chạy do reviewer usage limit. Không tự thay account để né giới hạn. Source/QA evidence Phase 0 vẫn ở poc/; không sửa kết quả lịch sử.

Bước tiếp trong Phase 1: đọc REPORT/QA status, kiểm hash source, independent review + rerun `node scripts/check.mjs <QA-evidence-dir>` khi reviewer khả dụng; sửa finding nếu có. Sau đó mới đóng milestone và tiến tới Codex transport adapter được enforce bằng process sandbox. Không có approval Phase 2/release/merge/deploy từ checkpoint này.
