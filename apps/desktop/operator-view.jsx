import { t } from './i18n.mjs';
import React, { useRef, useState } from 'react';
const reasons = { 'project-unregistered': 'Project chưa đăng ký thư mục.', 'supervisor-unavailable': 'Main chưa cấu hình coordinator và trusted supervisor; chỉ xem preview.', 'operation-pending': 'Supervisor của một thao tác trước chưa kết thúc; chờ xác nhận cleanup.', 'not-work-node': 'Node hiện tại không phải bước công việc.', 'no-reservation': 'Revision hiện tại chưa có reservation cần đối soát.', 'not-unlaunched': 'Reservation không thuộc luồng chưa launch; cần handoff/recovery tương ứng.', 'task-busy': 'Task còn lease, quota/auth pause hoặc action chưa đối soát.' };
export function OperatorView({ view, disabled, onRefresh }) {
    const [operation, setOperation] = useState({ busy: false, message: null }), intent = useRef(null);
    if (!view)
        return null;
    async function reconcile() {
        if (disabled || operation.busy || view.status !== 'eligible' || !view.plan)
            return;
        const plan = view.plan, body = { runId: view.runId, executionId: plan.executionId, revision: plan.revision, stepHash: plan.stepHash, planHash: plan.planHash }, signature = JSON.stringify(body);
        if (intent.current?.signature !== signature)
            intent.current = { signature, requestId: crypto.randomUUID() };
        setOperation({ busy: true, message: null });
        const messages = { INVALID_REQUEST: 'Yêu cầu không hợp lệ.', UNAVAILABLE: 'Main chưa có host supervisor phù hợp.', BUSY: 'Một thao tác hoặc supervisor chưa kết thúc.', CANCELLED: 'Đã hủy trước khi đối soát.', STALE: 'Plan hoặc quyền đã đổi; không dùng lại preview cũ.', CONFLICT: 'Yêu cầu không khớp audit đã lưu. Hãy đọc trạng thái mới.', OPERATOR_FAILED: 'Không xác nhận được kết quả. Làm mới để đối soát audit; không tự retry hoặc launch.' };
        try {
            const result = await window.agentStudio.reconcileUnlaunched({ ...body, requestId: intent.current.requestId });
            setOperation({ busy: false, message: result.ok ? 'Đã lưu đối soát và fence ID cũ. Chưa chạy lại agent.' : messages[result.code] ?? messages.OPERATOR_FAILED });
            await onRefresh();
        }
        catch {
            setOperation({ busy: false, message: messages.OPERATOR_FAILED });
            await onRefresh();
        }
    }
    const audit = view.latestAudit;
    return <section className="operator-view" aria-label={t("Operator \u0111\u1ED1i so\u00E1t")}><h2>{t("Operator \u00B7 Reservation ch\u01B0a launch")}</h2><p>Chỉ thu hồi reservation đủ điều kiện; giữ nguyên node, counters, context và quyền. Không tự retry, reset quota hoặc chạy lại agent.</p>{view.reason && <p className="operator-reason">{t(reasons[view.reason])}</p>}
 {view.plan && <div className="operator-plan"><p>Execution: <code>{view.plan.executionId}</code></p><p>Node: {view.plan.nodeId} · Revision {view.plan.revision}</p><small>Step SHA256: <code>{view.plan.stepHash}</code></small><small>Plan SHA256: <code>{view.plan.planHash}</code></small><button className="reconcile-unlaunched" disabled={disabled || operation.busy || view.status !== 'eligible'} onClick={reconcile}>{operation.busy ? t("\u0110ang ch\u1EDD x\u00E1c nh\u1EADn / supervisor\u2026") : t("Xem plan v\u00E0 \u0111\u1ED1i so\u00E1t")}</button></div>}
 {audit && <div className="operator-audit"><h3>{t("Audit \u0111\u1ED1i so\u00E1t g\u1EA7n nh\u1EA5t")}</h3><p>Execution: <code>{audit.executionId}</code></p><p>Node giữ nguyên: {audit.nodeId} · r{audit.sourceRevision} → r{audit.targetRevision}</p><small>Receipt SHA256: <code>{audit.receiptHash}</code></small><p>ID cũ đã được tombstone. Plan/execution mới phải tạo riêng qua admission hiện hành.</p></div>}
 {operation.message && <p className="operator-message" role="status">{t(operation.message)}</p>}<p className="operator-warning">Confirmation không chứng minh worker đã dừng. Host phải supervise worker; chưa xác minh OS-stop hoặc danh tính owner. Native và merge vẫn tắt.</p></section>;
}
