import { t } from './i18n.mjs';
import React, { useRef, useState } from 'react';
export function TaskCreateView({ catalog, disabled, onCreated }) {
    const [form, setForm] = useState({ title: '', requirements: '', criteria: '', agentId: '', workflowId: '' }), [operation, setOperation] = useState({ busy: false, message: null }), retry = useRef(null), details = useRef(null);
    const agents = catalog?.agents ?? [], workflows = catalog?.workflows ?? [];
    const agentId = agents.some(a => a.id === form.agentId) ? form.agentId : agents[0]?.id ?? '', workflow = workflows.find(w => w.workflowId === form.workflowId) ?? workflows[0];
    const set = (key, value) => setForm(f => ({ ...f, [key]: value }));
    async function create() {
        if (operation.busy || disabled || !workflow || !agentId)
            return;
        const body = { title: form.title, requirements: form.requirements, acceptanceCriteria: form.criteria.split('\n').filter(c => c.trim().length > 0), agentId, ...workflow }, fingerprint = JSON.stringify(body);
        if (retry.current?.fingerprint !== fingerprint)
            retry.current = { fingerprint, requestId: crypto.randomUUID() };
        setOperation({ busy: true, message: null });
        const messages = { CANCELLED: 'Đã hủy tạo task.', BUSY: 'Một yêu cầu tạo task đang mở.', UNAVAILABLE: 'Project chưa sẵn sàng để tạo task.', STALE: 'Yêu cầu đã hết hiệu lực. Hãy làm mới trước khi thử lại.', CONFLICT: 'Mã yêu cầu đã dùng cho nội dung khác. Hãy làm mới.', INVALID_REQUEST: 'Kiểm tra nội dung, tiêu chí và giới hạn kích thước.', CREATE_FAILED: 'Không thể xác nhận kết quả tạo task. Làm mới để đối soát; thử lại nội dung này sẽ dùng cùng mã yêu cầu.' };
        try {
            const result = await window.agentStudio.createTask({ ...body, requestId: retry.current.requestId });
            if (result.ok) {
                retry.current = null;
                if (details.current)
                    details.current.open = false;
                setForm({ title: '', requirements: '', criteria: '', agentId: '', workflowId: '' });
                setOperation({ busy: false, message: 'Đã tạo task và context. Chưa chạy agent.' });
                await onCreated(result.data.runId);
            }
            else
                setOperation({ busy: false, message: messages[result.code] ?? messages.CREATE_FAILED });
        }
        catch {
            setOperation({ busy: false, message: messages.CREATE_FAILED });
        }
    }
    const locked = disabled || operation.busy, ready = agents.length > 0 && workflows.length > 0;
    return <section className="task-create" aria-label={t("T\u1EA1o task")}><h2>{t("T\u1EA1o task")}</h2><p>Chỉ lưu task và yêu cầu; không tự chạy workflow hoặc agent.</p>{!ready ? <p>{t("Ch\u01B0a c\u00F3 Agent v\u00E0 workflow \u0111\u00E3 publish kh\u1EA3 d\u1EE5ng. C\u1EA5u h\u00ECnh \u1EDF backend tr\u01B0\u1EDBc khi t\u1EA1o task.")}</p> : <details ref={details}><summary>{t("Thi\u1EBFt l\u1EADp task m\u1EDBi")}</summary><div className="task-form">
  <label>{t("T\u00EAn task")}<input id="task-title" value={form.title} maxLength={128} disabled={locked} onChange={e => set('title', e.target.value)}/></label>
  <label>{t("Agent")}<select id="task-agent" value={agentId} disabled={locked} onChange={e => set('agentId', e.target.value)}>{agents.map(a => <option key={a.id} value={a.id}>{a.name}{t(" \u00B7 ")}{a.roleName}</option>)}</select></label>
  <label>{t("Workflow")}<select id="task-workflow" value={workflow?.workflowId ?? ''} disabled={locked} onChange={e => set('workflowId', e.target.value)}>{workflows.map(w => <option key={w.workflowId} value={w.workflowId}>{w.workflowId}{t(" \u00B7 v")}{w.version}</option>)}</select></label>
  <label>{t("Y\u00EAu c\u1EA7u")}<textarea id="task-requirements" value={form.requirements} disabled={locked} onChange={e => set('requirements', e.target.value)}/></label>
  <label>{t("Acceptance criteria \u00B7 m\u1ED7i d\u00F2ng m\u1ED9t ti\u00EAu ch\u00ED")}<textarea id="task-criteria" value={form.criteria} disabled={locked} onChange={e => set('criteria', e.target.value)}/></label>
  <small>Tối đa 8 KiB yêu cầu, 16 tiêu chí × 512 byte, 12 KiB nội dung. Nội dung giữ nguyên; yêu cầu sửa sau tạo cần luồng riêng.</small>
  <button className="create-task" disabled={locked || !form.title.trim() || !form.requirements.trim() || !form.criteria.trim()} onClick={create}>{operation.busy ? t("\u0110ang x\u00E1c nh\u1EADn\u2026") : t("Xem l\u1EA1i v\u00E0 t\u1EA1o task")}</button>
 </div></details>}{operation.message && <p className="task-create-message" role="status">{t(operation.message)}</p>}</section>;
}
