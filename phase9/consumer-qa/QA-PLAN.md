# QA độc lập — AgentProgressView ở consumer thật

Reviewer `/root/phase92d_qa`, ngày2026-12-09 (Asia/Saigon). Trạng thái PLANNED; chưa có verdict.
Release BLOCKED; native/merge OFF. Không provider/account thật, network, install, sign/deploy/merge.

## Ma trận và phạm vi

Hai consumer thực: Office (with operations) và Registry (history only); dark theme hiện có,
vi/en ×1280×900/820×680. State: loading/read-error/empty/history cho cả hai; pending/unknown chỉ Office.
Tổng48rows logical (2consumer×6state×4targets):40applicable+8Registryoperationstates source-unreachable.
N/A không được suy thành approved production consistency exception hoặc runtime enrollment.

Actual Electron renderer/preload/main IPC dùng prototype-controlled service fault injection;
không thay renderer DOM thành ảnh giả hoặc tự thêm permission/test seam trong production.
Synthetic service data/faults không chứng minh workflow/provider/business outcome.
Không chứng nhận mọi17view, arbitrarytheme/viewport/browser, screen-reader compatibility hoặc full WCAG.

## Acceptance D01–D08

| ID | Kiểm chứng |
|---|---|
| D01 | Exact40applicable+8source-N/A rows; target/consumer/state không thiếu/trùng/extra; actual screenshot/evidence hashes |
| D02 | Loading/error không hiển thị stale Agent data/operations hoặc giả PASS; late-response identity fence |
| D03 | Empty không fabricate profile/level; history hiển thị exact recorded refs và long hashes đọc được |
| D04 | Office pending khóa thao tác/selection/taskcreation/refresh; unknown không tự retry/click launch thêm |
| D05 | Registry không render operations dù response.operations populated; read-only variant không gọi operation IPC |
| D06 | Keyboard Tab/Enter, button names/section labels/status, focus visibility/overflow và measured text contrast |
| D07 | vi/en và desktop/compact actual PNG, computed layout/style audit; review visual độc lập có giới hạn rõ |
| D08 | Frozen full Node+21legacy GUI+4target matrix independent clean-copy; source/config/deps/checkpoint audit |

## Negative checks ưu tiên

- Same Agent concurrent read: response cũ không được overwrite response mới, error không bị late old success xóa.
- Đổi Agent, navigate/reload hoặc unmount trong lúc held read/operation: source cũ không update current detail.
- Error/unknown phải khóa toàn bộ operation button; repeat click không tạo commit/IPC bổ sung.
- Pending giữ đúng Agent identity và khóa Office selection/SoloTask creation/refresh cho đến outcome.
- N/A phải có source reason và không có fake screenshot/verifier PASS; new unsupported states không tự N/A.
- Missing screenshots, hash drift, corrupted matrix/extra targets và incomplete evidence không chốt PASS.

## Evidence và final gate

Chỉ viết QA-owned tests/scripts/reports/evidence; production fix do root thực hiện. Giữ beforeFAIL/afterPASS.
Không chạy heavy trùng root; independent copy installed pinned dependency trees với SHA/size/mode/link,
không cold npm ci hoặc publisher-signature proof. Final verdict chỉ sau actual commands và evidence đầy đủ.
