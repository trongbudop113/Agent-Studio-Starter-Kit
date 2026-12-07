# Phase 8.1 — Foundation skill/catalog/profile/pin

Kích hoạt theo owner/ADR019, nhánh codex/phase-8-agent-capabilities. Đây là phần đầu EXT01, chưa phải toànPhase8 hoặc skills chạy trong execution. ReleaseBLOCKED/native+mergeOFF.

Quyết định v1: skill là instruction text có version/sourceRef/hash/role applicability, không executable/plugin/tool. Host sẽ chịu trách nhiệm duyệt catalog/profile và resolve live Agent→Role trước admission tương lai; hash/approval data không tự chứng minh quyền. Foundation hiện chỉ normalize/verify immutable data.

Catalog pin nhiều version, profile role chọn exact id/version/hash, request chọn IDs rõ ràng trong profile. Không auto-latest, auto-install hoặc tự chọn quyền. Pin mang snapshot catalog/profile và project/run/task/taskHash/Agent/Role để kiểm lịch sử độc lập với catalog mới. UTF8 budget, dense plain-data schema và canonical ordering/hash có negative tests. Không provider/account trong identity pin.

Mốc này không đụng journal schema22, existing runs, core launch, IPC/UI hoặc provider. Persistence/durable run pinning/admission đến sau; XP/level formula, evaluation benchmark và office style chưa chốt. Solo mode và office dashboard vẫn là các mốc8.2/8.3 đã duyệt, không bị bỏ khỏiroadmap.

QA: developer focused, fullNode và independent source-copy/focused/fullNode; không cần rerun148Electron cho module mới không import trong desktop. Kiểm hash runtime files không đổi để không suy pure foundation thành E2E/OS proof. Checkpoint mới nối Phase7 closing e5a32c793246140326386189c64b05b21dd79beb04f18f483002c5f09f734ede, giữ mọievidence cũ.
