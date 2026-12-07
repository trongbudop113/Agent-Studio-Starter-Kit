# Phase 6 — Quyết định phân tích và preview recovery

Tiếp checkpoint Git startup672/77 trên nhánh codex/phase-6-development-studio. Owner cho tiếp tục hoàn thiện Phase6; ADR016 giữ nguyên. Không Phase7/native/merge/deploy/tài khoản thật.

1. Fixed IPC cho approve/reject proposal phân tích chính xác; renderer chỉ gửi request ID/run/revision/proposal/artifact/decision. Main xác nhận exact plan, dùng synchronous trusted authorization hook; default unavailable. Không suy native dialog/hook thành human owner hoặc artifact proof.
2. Journal CAS và durable idempotency, kiểm body/hash/historical node/purpose/target/transition của receipt, kể cả retry sau restart. Không mutation merge proposal, không tự launch.
3. Current root/project/document/frame/generation/deadline/single-flight và one-use prepared plan; final synchronous check sát transaction. Hook phải trả boolean đồng bộ; Promise không được chờ hoặc cấp quyền.
4. Recovery preview chỉ từ bounded current journal candidates và planRecovery thật. Hiện hashes/stage hoặc blocked, không raw readback/profile/receipt; không API mutation recovery khi chưa có trusted supervision/readback/effects qualification.
5. Kiểm thử âm, persistence, actual Electron, regression và independent QA/checkpoint. Hạn chế và failures giữ nguyên; không gọi scoped sign-off là toàn Phase6.
