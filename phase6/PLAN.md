> E07 đã hoàn thành ngày2026-12-04; final acceptance/QA/checkpoint tại completion/. Phần dưới là kế hoạch foundation lịch sử. Owner đã yêu cầu tiếp Phase7 sau closing QA; native/merge/release restrictions giữ nguyên.

# Phase6 — Development Studio

Conditional owner transition sau headless Phase5 QA489, ADR016. Branch codex/phase-6-development-studio. Native và merge tắt, không Phase7/release/deploy.

Mốc đầu main/renderer read-only contract: exact bounded request schema, fixed channel, trusted host project scope, minimal serializable workflow summaries từ authoritative journal, no XState/internal snapshot/approval refs/raw context/provider diagnostics. Bridge snapshot/validate cả request và response, không generic invoke arbitrary channel hoặc expose journal/Node. Read errors fixed; cross-project run không visible. Không mutation/native/merge endpoint.

Đây là foundation cho Electron preload/main và React UI theo ADR001, chưa Electron/React app/platform window/contextIsolation verification. Các mốc sau xây desktop shell với contextIsolation=true/nodeIntegration=false, project/worktree registration, actual-state workflow/task views, controlled approval/operator UI và Git read/review tooling. Không silently thêm privileged renderer actions hoặc claim isolation chỉ từ DTO validation.

Tests positive/negative/caller mutation/projection/transport corruption/crossproject/noauthority cùng independent isolated QA/checkpoint. Không external package mới hoặc model/account/network/Git command thật trong mốc contract.
