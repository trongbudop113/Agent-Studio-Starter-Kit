# Phase 9.3B — Read-only báo cáo task / Agent / Office

Ngày 2026-12-11. Parent: ../reports/results/checkpoint.json (9.3A).

Triển khai service main gắn project đang mở; IPC cố định chỉ đọc, request/response có correlation và kiểm scope.
Agent index dùng identity source thật, phân trang history/version; run index và owner summary truy ngược detail.
Một master React component trong Task, Registry Agent và Office; keyboard/loading/error/empty/late/stale rõ.
UI tách Agent claims, host evidence hiện tại, snapshot lịch sử, quality và owner record. Không đọc artifact path,
execute command metadata, publish reports hoặc cấp quyền từ renderer. Không tự mở schema29/migration/dispatch.
Default22/dev25 giữ nguyên; host explicit29 và project grant mới có báo cáo, còn lại hiển thị chưa khả dụng.

QA: scoped/cross-project/Agent/run/hash, malformed/oversized payload, revoked authority, navigation/frame,
immutable history/reopen/current drift, UI actual preload/main + keyboard/error/empty/identity switch.
Build/typecheck/full Node/legacy GUI regression và QA độc lập, source/evidence checkpoint. Không ghi PASS trước chạy.
Release BLOCKED; native và merge OFF. Selector/handoff write UI và report-dependent control là phần 9.4 còn lại.
