import {ReportsView} from './report-view.jsx';
import {AgentProgressView} from './agent-progress-view.jsx';
import { t } from './i18n.mjs';
import React, { useEffect, useRef, useState } from 'react';
const errors = { INVALID_REQUEST: 'Yêu cầu không hợp lệ.', UNAVAILABLE: t("Ch\u01B0a c\u00F3 quy\u1EC1n qu\u1EA3n l\u00FD registry to\u00E0n c\u1EE5c."), BUSY: 'Đối tượng còn được dùng, đang có execution/auth/quota hoặc workflow chưa đối soát.', CANCELLED: 'Đã hủy thay đổi.', STALE: 'Revision hoặc quyền đã thay đổi. Hãy kiểm tra trạng thái mới.', CONFLICT: 'Request ID không khớp receipt đã lưu.', LIMITS: 'Vượt giới hạn số đối tượng bị ảnh hưởng; chưa thể thực hiện.', REGISTRY_FAILED: 'Không xác nhận được kết quả. Hãy làm mới để kiểm tra receipt; không tự gửi lại.' };
export function RegistryView({ page }) {
    const [state, setState] = useState({ loading: true, error: null, catalog: null, detail: null }), [operation, setOperation] = useState({ busy: false, message: null }), [form, setForm] = useState({ id: null, name: '', roleId: '', roleRevision: null, revision: 0 }), cursor = useRef({ roleAfter: null, agentAfter: null }), generation = useRef(0), serial = useRef(0), intent = useRef(null), detailGeneration = useRef(0);
    const entity = page === 'roles' ? 'role' : 'agent';
    async function load(reset = false) {
        if (reset)
            cursor.current = { roleAfter: null, agentAfter: null };
        const epoch = ++generation.current;
        detailGeneration.current++;
        setState({ loading: true, error: null, catalog: null, detail: null });
        try {
            const result = await window.agentStudio.readRegistry({ requestId: 'registry-' + (++serial.current), kind: 'catalog', ...cursor.current });
            if (epoch !== generation.current)
                return;
            if (!result.ok) {
                setState({ loading: false, error: errors[result.code], catalog: null, detail: null });
                return;
            }
            setState({ loading: false, error: null, catalog: result.data, detail: null });
        }
        catch {
            if (epoch === generation.current)
                setState({ loading: false, error: errors.REGISTRY_FAILED, catalog: null, detail: null });
        }
    }
    useEffect(() => { setForm({ id: null, name: '', roleId: '', roleRevision: null, revision: 0 }); load(true); return () => { generation.current++; detailGeneration.current++; }; }, [page]);
    const catalog = state.catalog, allowed = catalog?.writeCapability === 'configured' && !state.loading && !operation.busy, rows = catalog ? (entity === 'role' ? catalog.roles : catalog.agents) : [];
    function clear() { setForm({ id: null, name: '', roleId: '', roleRevision: null, revision: 0 }); intent.current = null; }
    async function mutate(action, target = form) {
        if (!allowed)
            return;
        const body = { entity, action, id: action === 'create' ? null : target.id, revision: action === 'create' ? 0 : target.revision, name: action === 'archive' ? null : target.name.trim(), roleId: entity === 'agent' && action !== 'archive' ? target.roleId : null, roleRevision: entity === 'agent' && action !== 'archive' ? target.roleRevision : null }, signature = JSON.stringify(body);
        if (intent.current?.signature !== signature)
            intent.current = { signature, requestId: crypto.randomUUID() };
        setOperation({ busy: true, message: null });
        try {
            const result = await window.agentStudio.mutateRegistry({ ...body, requestId: intent.current.requestId });
            setOperation({ busy: false, message: result.ok ? 'Đã lưu metadata. Không chạy agent hoặc thay binding.' : errors[result.code] ?? errors.REGISTRY_FAILED });
            if (result.ok)
                clear();
            await load(true);
        }
        catch {
            setOperation({ busy: false, message: errors.REGISTRY_FAILED });
            await load(true);
        }
    }
    async function detail(agent) {
        const epoch = generation.current, sequence = ++detailGeneration.current;
        setState(s => ({ ...s, detail: null }));
        try {
            const result = await window.agentStudio.readRegistry({ requestId: 'agent-detail-' + (++serial.current), kind: 'agent', agentId: agent.id });
            if (epoch !== generation.current || sequence !== detailGeneration.current)
                return;
            if (!result.ok) {
                setState({ loading: false, catalog: null, detail: null, error: errors[result.code] });
                return;
            }
            setState(s => ({ ...s, detail: result.data }));
        }
        catch {
            if (epoch === generation.current && sequence === detailGeneration.current)
                setState({ loading: false, catalog: null, detail: null, error: errors.REGISTRY_FAILED });
        }
    }
    return <div className="registry-view"><header><div><p className="eyebrow">{t("REGISTRY TO\u00C0N \u1EE8NG D\u1EE4NG")}</p><h1>{entity === 'role' ? 'Roles' : 'Agents'}</h1><p>UUID và lịch sử độc lập với provider/account. Thay đổi có thể ảnh hưởng nhiều project.</p></div><button className="registry-refresh" disabled={state.loading || operation.busy} onClick={() => load()}>{t("L\u00E0m m\u1EDBi")}</button></header><div className="gates"><span>Native <b>{t("T\u1EAFt")}</b></span><span>Merge <b>{t("T\u1EAFt")}</b></span><span>{t("Kh\u00F4ng t\u1EF1 ch\u1EA1y agent")}</span></div>
 {state.loading && <p role="status">{t("\u0110ang \u0111\u1ECDc registry\u2026")}</p>}{state.error && <p className="notice error" role="alert">{t(state.error)}</p>}{catalog?.writeCapability === 'unavailable' && <p className="registry-unavailable">Main chưa cấu hình quyền quản lý toàn cục. Chỉ xem metadata; quyền project không tự cấp quyền sửa registry.</p>}
 {catalog && <><section aria-label={t("Danh s\u00E1ch registry")}><h2>{entity === 'role' ? 'Role' : 'Agent'}{t(" \u0111\u00E3 l\u01B0u")}</h2>{rows.length === 0 ? <p className="registry-empty">{t("Kh\u00F4ng c\u00F3 \u0111\u1ED1i t\u01B0\u1EE3ng trong trang n\u00E0y.")}</p> : <table><thead><tr><th>{t("T\u00EAn / UUID")}</th><th>{t("Revision / tr\u1EA1ng th\u00E1i")}</th><th>{t("Thao t\u00E1c")}</th></tr></thead><tbody>{rows.map(row => <tr key={row.id}><td><strong>{row.name}</strong><small><code>{row.id}</code></small>{row.roleId && <small>Role ID: <code>{row.roleId}</code></small>}</td><td>r{row.revision} · {row.archived ? t("\u0110\u00E3 l\u01B0u tr\u1EEF") : t("\u0110ang d\u00F9ng")}</td><td>{entity === 'agent' && <button className="registry-detail" disabled={state.loading || operation.busy} onClick={() => detail(row)}>{t("Chi ti\u1EBFt")}</button>}<button className="registry-edit" disabled={!allowed || row.archived} onClick={() => { setForm({ ...row, roleRevision: catalog.roles.find(r => r.id === row.roleId)?.revision ?? null }); intent.current = null; }}>{t("S\u1EEDa")}</button><button className="registry-archive" disabled={!allowed || row.archived} onClick={() => mutate('archive', row)}>{t("L\u01B0u tr\u1EEF")}</button></td></tr>)}</tbody></table>}
 <div className="registry-pagination"><button className="registry-first" disabled={state.loading || operation.busy} onClick={() => load(true)}>{t("Trang \u0111\u1EA7u")}</button><button className="registry-next" disabled={state.loading || operation.busy || !(entity === 'role' ? catalog.nextRoleAfter : catalog.nextAgentAfter)} onClick={() => { cursor.current = entity === 'role' ? { ...cursor.current, roleAfter: catalog.nextRoleAfter } : { ...cursor.current, agentAfter: catalog.nextAgentAfter }; clear(); load(); }}>{t("Trang ti\u1EBFp")}</button><small>Tối đa 100 đối tượng mỗi trang; role/agent có phân trang riêng.</small></div></section>
 <section className="registry-form" aria-label={t("Ch\u1EC9nh s\u1EEDa registry")}><h2>{form.id ? t("S\u1EEDa") : t("T\u1EA1o")} {entity === 'role' ? 'Role' : 'Agent'}</h2><form onSubmit={e => { e.preventDefault(); mutate(form.id ? 'update' : 'create'); }}><label htmlFor="registry-name">{t("T\u00EAn hi\u1EC3n th\u1ECB")}</label><input id="registry-name" maxLength={80} value={form.name} disabled={!allowed} onChange={e => setForm({ ...form, name: e.target.value })}/>{entity === 'agent' && <><label htmlFor="registry-role">{t("Role")}</label><select id="registry-role" value={form.roleId} disabled={!allowed} onChange={e => { const role = catalog.roles.find(r => r.id === e.target.value); setForm({ ...form, roleId: e.target.value, roleRevision: role?.revision ?? null }); }}><option value="">{t("Ch\u1ECDn role")}</option>{catalog.roles.filter(r => !r.archived).map(r => <option key={r.id} value={r.id}>{r.name}{t(" \u00B7 r")}{r.revision}</option>)}</select><button type="button" className="role-options-next" disabled={!allowed || !catalog.nextRoleAfter} onClick={() => { cursor.current = { ...cursor.current, roleAfter: catalog.nextRoleAfter }; load(); }}>{t("Role trang ti\u1EBFp")}</button><small>Role chưa nằm trong trang hiện tại cần chọn lại từ trang chứa role đó.</small></>}
 <button className="registry-save" type="submit" disabled={!allowed || !form.name.trim() || entity === 'agent' && (!form.roleId || !form.roleRevision)}>{operation.busy ? t("\u0110ang ch\u1EDD x\u00E1c nh\u1EADn\u2026") : form.id ? t("Xem thay \u0111\u1ED5i v\u00E0 l\u01B0u") : t("Xem v\u00E0 t\u1EA1o m\u1EDBi")}</button><button type="button" disabled={operation.busy} onClick={clear}>{t("B\u1ECF ch\u1ECDn")}</button></form><small>Lưu trữ là xóa mềm. Quyền thực thi và account/binding được quản lý riêng.</small></section></>}
 {operation.message && <p className="registry-message" role="status">{t(operation.message)}</p>}{state.detail && <><AgentDetailView detail={state.detail}/>{window.agentStudio.readReports&&<ReportsView key={'reports-'+state.detail.agent.id} agentId={state.detail.agent.id}/>}{window.agentStudio.readAgentProgress&&<AgentProgressView key={state.detail.agent.id} agentId={state.detail.agent.id} disabled={true} showOperations={false}/>}</>}
 </div>;
}
function AgentDetailView({ detail: d }) { return <section className="agent-detail" aria-label={t("Chi ti\u1EBFt Agent")}><h2>{d.agent.name}</h2><p>Agent UUID: <code>{d.agent.id}</code> · r{d.agent.revision}</p><p>Role: {d.role.name} · <code>{d.role.id}</code> · r{d.role.revision}</p><h3>{t("Memory / rules \u0111\u00E3 ghi trong project hi\u1EC7n t\u1EA1i")}</h3>{!d.memory.length && <p>{t("Ch\u01B0a c\u00F3 context trong project n\u00E0y.")}</p>}{d.memory.map(m => <div key={m.taskId}><p>Task: <code>{m.taskId}</code> · context r{m.revision}</p><small>Context hash: <code>{m.hash}</code></small>{m.ruleHashes.map((h, i) => <small key={i}>Rule pin: <code>{h}</code></small>)}{m.rulesTruncated && <p>Chỉ hiển thị 10 rule hashes đầu.</p>}</div>)}{d.memoryTruncated && <p>Chỉ hiển thị 10 task context đầu.</p>}<h3>{t("Checkpoint \u0111\u00E3 ghi trong project")}</h3>{!d.checkpoints.length && <p>{t("Ch\u01B0a c\u00F3 checkpoint \u0111\u01B0\u1EE3c ghi.")}</p>}{d.checkpoints.map(c => <p key={c.id}><code>{c.id}</code> · <code>{c.digest}</code></p>)}{d.checkpointsTruncated && <p>Chỉ hiển thị 10 checkpoint gần nhất.</p>}<h3>{t("L\u1ECBch s\u1EED binding to\u00E0n \u1EE9ng d\u1EE5ng")}</h3><p>Chỉ metadata thời gian và binding ID; không account/profile/provider hoặc thông tin đăng nhập.</p>{!d.bindings.length && <p>{t("Agent ch\u01B0a c\u00F3 binding.")}</p>}{d.bindings.map(b => <p key={b.id}><code>{b.id}</code> · {new Date(b.startedAt).toISOString()} → {b.endedAt === null ? t("Ch\u01B0a ghi k\u1EBFt th\u00FAc") : new Date(b.endedAt).toISOString()}</p>)}{d.bindingsTruncated && <p>Chỉ hiển thị 10 binding gần nhất.</p>}<p>Refs/hashes từ journal không xác minh nội dung artifact, danh tính account, worker đang chạy hoặc checkpoint restore.</p></section>; }
