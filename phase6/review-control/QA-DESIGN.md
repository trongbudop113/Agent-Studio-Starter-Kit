# QA thiết kế độc lập — analysis approval và recovery readiness

Reviewer: `/root/phase5_gate_review`, ngày 2026-12-02. Chỉ review thiết kế/source, chưa có kết quả kiểm thử implementation mới. Không sửa business code.

Baseline `phase6/git-startup/results/checkpoint.json` được kiểm tra read-only: 30 requirements, 492 source hashes, 149 artifacts và predecessor đều khớp. SHA256 checkpoint: `fe5488c1508c93b7cbd7bafd42f545ec2e700a2347db2c9bd26cf61e9d6a5548`.

## Đối chiếu yêu cầu

Docs/12 yêu cầu analysis review, approval gates và recovery state rõ ràng; docs/06 yêu cầu task approval và thông tin recovery có kiểm chứng. Candidate phù hợp một phần hẹp: approve/reject proposal analysis đang pending và readiness recovery chỉ đọc. Đây chưa phải toàn bộ recovery dialog, owner qualification hoặc hoàn tất Phase 6. Docs/16 AC08 vẫn giữ exact-commit owner gate riêng; không expose merge approval/action.

`WorkflowRepository.advance` hiện có CAS revision, proposal/artifact/commit binding, controlled unresolved-step guard và terminal/recovery guard. Tuy nhiên nhánh event replay hiện chỉ so `payload_hash` rồi trả historical snapshot; service audit mới cần đối chiếu body/event/hash/lineage, không tin hash column đơn độc. `planRecovery` xác minh interrupted source được epoch-fence, không active children/root effects pending, admission/input/rules/parent/cleanup, stage và current catalogs/worker/owner/operations. Readiness phải gọi logic đó; không suy ra đủ điều kiện chỉ từ execution.state.

## Các ràng buộc đề nghị

Fixed IPC chỉ nhận bounded request ID, run ID, exact revision/proposal/artifact hashes và quyết định approve/reject. Project do main giữ; không nhận receipt, owner identity, path, channel hoặc merge purpose từ renderer. Main project/current root được kiểm tra trước chuẩn bị và ngay trước commit. Native dialog là confirmation UX; trusted review authorization hook là capability riêng và mặc định unavailable. Hook phải bound exact normalized request/plan, không chỉ trả bool chung cho mọi run.

Giữ generation, frame/document, expiry, single-flight và abort qua native dialog await. Authorization hook được chốt là synchronous boolean, snapshot function một lần; Promise không được await hoặc chấp nhận, nhưng phải drain rejection để không làm lỗi process. Final guard phải synchronous và ngay trước transaction CAS. Post-commit navigation không đổi committed outcome thành cancelled. Approval chỉ chuyển workflow cursor, không launch, attest artifact/test, nâng quyền, reset quota hoặc merge.

Dedupe exact request trả original authoritative receipt, không gọi dialog/hook lại; conflicting payload phải conflict. Receipt/audit cần kiểm tra immutable event body cùng payload hash, source/target revisions, đúng proposal visit và analysis purpose; current run có thể đã đi tiếp nên không lấy latest proposal thay historical record. Request ID hoặc deterministic approvalRef không phải bằng chứng owner.

Recovery view SQL lọc project/run trước materialization, giới hạn candidate và DTO. Stage derive từ current state; source lấy từ validated workflow step. Plan hash/readiness chỉ là snapshot tạm thời, không supervisor/cleanup/side-effect proof mới. Không trả raw context, input, refs, arbitrary readback strings hoặc nội dung lỗi. Phân biệt không có source, source không đủ điều kiện, unsupported và corrupt; không gắn ready=true cho lỗi. Không expose mutation recovery hoặc renderer receipts.

## Negative QA cần thực hiện

- Cross-project, foreign window/subframe, same-URL reload qua dialog await hoặc bên trong synchronous authorization callback; stale document sau await, shutdown, expiry và đồng thời hai requests.
- Default unavailable trước dialog/hook; native confirm đơn độc không authorize; false/malformed/thrown/async authorization kết quả không nâng quyền; approval/reject đúng plan nhưng permission/root/inode thay đổi phải bị chặn.
- Proposal đổi revision/artifact, sai node/visit, analysis có commit, merge proposal, recovery/terminal/unresolved child; decision approve/reject đúng proposal nhưng rules/roles/current admission guard đổi.
- Lost reply exact retry sau reopen, conflicting request ID/payload, retry sau cursor đi tiếp; tampered event body giữ hash column, sửa payload/hash/lineage/revision hoặc historical approval target; audit corruption phải fail closed.
- SQL fault giữa snapshot và event: rollback toàn bộ, không báo committed; failure sau commit phải đọc lại authoritative outcome, không khẳng định cancelled sai.
- Recovery candidate foreign/corrupt/truncated, interrupted nhưng chưa epoch-fenced, thiếu cleanup, active child, root action unknown, parent/context/rules đổi, enter/resume sai stage, nhiều candidate hoặc finished source; DTO bounded/dense/frozen/correlation, transport extra fields và error redaction.
- Actual Electron phải kiểm tra plaintext approval/recovery states, default unavailable và main-only fixture hook; injected dialog/hook không qualification native human review hoặc owner identity.

Native provider, production operator supervisor và merge giữ tắt. Chỉ đóng mốc sau source freeze, QA độc lập và checkpoint có evidence thực tế; không thay gate/yêu cầu đã duyệt.
