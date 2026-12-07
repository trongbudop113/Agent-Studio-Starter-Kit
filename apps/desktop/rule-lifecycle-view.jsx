import { t } from './i18n.mjs';
import React, { useEffect, useRef, useState } from 'react';
export function RuleLifecycleView() {
    const [state, setState] = useState({ loading: true, error: null, data: null, detail: null, busy: false, notice: null }), [body, setBody] = useState({ id: '', version: 1, scope: { type: 'project', id: '' }, kind: 'instruction', key: '', value: '', mandatory: false }), [scopeType, setScopeType] = useState('project'), [scopeId, setScopeId] = useState(''), [expected, setExpected] = useState(0), [baseHash, setBaseHash] = useState(''), [archive, setArchive] = useState({ ruleId: '', version: 1, ruleHash: '' });
    const generation = useRef(0), selection = useRef(0), serial = useRef(0), after = useRef(null), pending = useRef(null);
    const requestId = () => crypto.randomUUID(), error = 'Không thể xử lý rule an toàn. Làm mới và kiểm tra quyền/phiên bản; chưa biết kết quả thì gửi lại đúng request, không tự tạo thao tác khác.';
    async function load(first = false) {
        if (first)
            after.current = null;
        const epoch = ++generation.current;
        selection.current++;
        setState({ loading: true, error: null, data: null, detail: null, busy: false, notice: null });
        try {
            const r = await window.agentStudio.readRuleLifecycle({ requestId: 'lifecycle-' + (++serial.current), kind: 'catalog', after: after.current });
            if (epoch !== generation.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, loading: false, data: r.data }));
        }
        catch {
            if (epoch === generation.current)
                setState({ loading: false, error, data: null, detail: null, busy: false, notice: null });
        }
    }
    useEffect(() => { load(true); return () => { generation.current++; selection.current++; }; }, []);
    async function select(id) {
        const epoch = generation.current, seq = ++selection.current;
        setState(s => ({ ...s, busy: true, detail: null, error: null }));
        try {
            const r = await window.agentStudio.readRuleLifecycle({ requestId: 'draft-' + (++serial.current), kind: 'draft', draftId: id });
            if (epoch !== generation.current || seq !== selection.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, busy: false, detail: r.data.view }));
        }
        catch {
            if (epoch === generation.current && seq === selection.current)
                setState({ loading: false, error, data: null, detail: null, busy: false, notice: null });
        }
    }
    async function mutate(r, retry = false) {
        if (state.busy || !retry && pending.current)
            return;
        if (!retry)
            pending.current = r;
        const epoch = ++generation.current;
        selection.current++;
        setState(s => ({ ...s, busy: true, error: null, notice: null, detail: null }));
        try {
            const result = await window.agentStudio.mutateRules(r);
            if (epoch !== generation.current)
                return;
            if (!result.ok) {
                if (['CANCELLED', 'STALE', 'INVALID_REQUEST', 'UNAVAILABLE', 'CONFLICT'].includes(result.code))
                    pending.current = null;
                throw Error();
            }
            pending.current = null;
            await load(true);
            setState(s => ({ ...s, notice: t("\u0110\u00E3 ghi ") + result.data.result.state + ' · ' + result.data.result.ruleId + ' v' + result.data.result.version + '. Receipt: ' + result.data.receiptHash }));
        }
        catch {
            if (epoch === generation.current)
                setState({ loading: false, error, data: null, detail: null, busy: false, notice: null });
        }
    }
    const enabled = state.data?.writeCapability === 'configured' && !state.busy && !state.loading && !pending.current;
    async function fromVersion() {
        const epoch = generation.current, seq = ++selection.current;
        setState(s => ({ ...s, busy: true, error: null }));
        try {
            const r = await window.agentStudio.readRules({ requestId: 'base-' + (++serial.current), kind: 'rule', ruleId: archive.ruleId, version: Number(archive.version) });
            if (epoch !== generation.current || seq !== selection.current)
                return;
            if (!r.ok || r.data.view.archived)
                throw Error();
            const v = r.data.view;
            setBody({ id: v.id, version: v.version + 1, scope: v.scope, kind: v.kind, key: v.key, value: v.value, mandatory: v.mandatory });
            setScopeType(v.scope.type);
            setScopeId(v.scope.id ?? '');
            setExpected(v.version);
            setBaseHash(v.hash);
            setArchive({ ruleId: v.id, version: v.version, ruleHash: v.hash });
            setState(s => ({ ...s, busy: false, notice: 'Đã nạp version đã kiểm hash; identity phải giữ nguyên khi tạo version tiếp.' }));
        }
        catch {
            if (epoch === generation.current && seq === selection.current)
                setState({ loading: false, error, data: null, detail: null, busy: false, notice: null });
        }
    }
    return <section className="rule-lifecycle"><header><div><h2>{t("Editor / v\u00F2ng \u0111\u1EDDi rule")}</h2><p>Draft chưa có hiệu lực. Approve và archive thay catalog cho lần admission sau; memory và execution pin cũ giữ nguyên.</p></div><button className="lifecycle-refresh" disabled={state.busy || state.loading} onClick={() => load(true)}>{t("L\u00E0m m\u1EDBi drafts")}</button></header>
 {state.loading && <p role="status">{t("\u0110ang \u0111\u1ECDc drafts\u2026")}</p>}{state.error && <p role="alert" className="notice error">{t(state.error)}</p>}{state.notice && <p role="status" className="lifecycle-notice">{state.notice}</p>}
 {pending.current && !state.busy && <button className="lifecycle-retry" disabled={state.loading} onClick={() => mutate(pending.current, true)}>{t("G\u1EEDi l\u1EA1i \u0111\u00FAng request ch\u01B0a r\u00F5 k\u1EBFt qu\u1EA3")}</button>}
 {state.data && <><p className="lifecycle-capability">{state.data.writeCapability === 'configured' ? t("\u0110\u00E3 c\u1EA5u h\u00ECnh trusted main authorizer; m\u1ED7i thao t\u00E1c v\u1EABn c\u1EA7n x\u00E1c nh\u1EADn v\u00E0 ki\u1EC3m quy\u1EC1n hi\u1EC7n t\u1EA1i.") : t("Ch\u1EC9 \u0111\u1ECDc: ch\u01B0a c\u1EA5u h\u00ECnh quy\u1EC1n thay \u0111\u1ED5i rule t\u1EEB trusted main; c\u00E1c n\u00FAt ghi b\u1ECB kh\u00F3a.")}</p>
 <form className="rule-editor" onSubmit={e => { e.preventDefault(); mutate({ requestId: requestId(), action: 'draft', body: { ...body, version: Number(expected) + 1, scope: scopeType === 'global' ? { type: 'global' } : { type: scopeType, id: scopeType === 'project' ? state.data.projectId : scopeId } }, expectedVersion: Number(expected), baseHash: Number(expected) === 0 ? null : baseHash }); }}><fieldset disabled={!enabled}><legend>{t("T\u1EA1o draft m\u1EDBi / version ti\u1EBFp")}</legend>
 <label>{t("Rule ID")}<input className="editor-id" value={body.id} maxLength={128} required onChange={e => setBody({ ...body, id: e.target.value })}/></label><label>{t("Scope")}<select className="editor-scope" value={scopeType} onChange={e => setScopeType(e.target.value)}>{['project', 'global', 'role', 'workflow', 'task'].map(v => <option key={v}>{v}</option>)}</select></label>{scopeType !== 'global' && scopeType !== 'project' && <label>{t("Scope ID")}<input value={scopeId} onChange={e => setScopeId(e.target.value)} required/></label>}
 <p>Global/Role dùng chung nhiều project; không suy ra quyền ghi từ quyền đọc project.</p><label>{t("Kind")}<select className="editor-kind" value={body.kind} onChange={e => setBody({ ...body, kind: e.target.value })}><option>{t("instruction")}</option><option>{t("permission")}</option></select></label><label>{t("Key")}<input className="editor-key" value={body.key} required maxLength={128} onChange={e => setBody({ ...body, key: e.target.value })}/></label><label>{t("N\u1ED9i dung / gi\u00E1 tr\u1ECB")}<textarea className="editor-value" value={body.value} required maxLength={32768} onChange={e => setBody({ ...body, value: e.target.value })}/></label><label><input className="editor-mandatory" type="checkbox" checked={body.mandatory} onChange={e => setBody({ ...body, mandatory: e.target.checked })}/>{t("Mandatory")}</label><label>{t("Expected version (0 cho rule m\u1EDBi)")}<input className="editor-version" type="number" min="0" required value={expected} onChange={e => setExpected(Number(e.target.value))}/></label>{expected > 0 && <label>{t("Base version SHA256")}<input className="editor-base" required value={baseHash} onChange={e => setBaseHash(e.target.value)}/></label>}<button className="draft-save" type="submit">{t("L\u01B0u draft qua x\u00E1c nh\u1EADn")}</button></fieldset></form>
 <h3>{t("Drafts trong ph\u1EA1m vi \u0111\u01B0\u1EE3c xem")}</h3><p>Global/Role dùng chung; các scope khác chỉ thuộc project hiện tại. Tối đa100 mỗi trang.</p>{state.data.view.drafts.length === 0 && <p>{t("Ch\u01B0a c\u00F3 draft trong trang n\u00E0y.")}</p>}{state.data.view.drafts.map(d => <button className="draft-select" key={d.id} disabled={state.busy} onClick={() => select(d.id)}>{d.ruleId}{t(" v")}{d.version}{t(" \u00B7 ")}{d.state}</button>)}<button className="draft-next" disabled={state.busy || !state.data.view.nextAfter} onClick={() => { after.current = state.data.view.nextAfter; load(); }}>{t("Drafts ti\u1EBFp")}</button>
 <fieldset disabled={!enabled}><legend>{t("N\u1EA1p version / archive rule")}</legend><label>{t("Rule ID")}<input className="archive-id" value={archive.ruleId} onChange={e => setArchive({ ...archive, ruleId: e.target.value, ruleHash: '' })}/></label><label>{t("Version")}<input className="archive-version" type="number" min="1" value={archive.version} onChange={e => setArchive({ ...archive, version: Number(e.target.value), ruleHash: '' })}/></label><button className="editor-load-version" onClick={fromVersion}>{t("N\u1EA1p version v\u00E0 hash \u0111\u00E3 ki\u1EC3m")}</button><p>Hash đã nạp: <code>{archive.ruleHash || t("Ch\u01B0a n\u1EA1p")}</code></p><button className="rule-archive" disabled={!archive.ruleHash} onClick={() => mutate({ requestId: requestId(), action: 'archive', ...archive })}>{t("Archive qua x\u00E1c nh\u1EADn")}</button><p>Mandatory rule không được archive. Catalog conflict cần sửa có chủ đích; không tự override.</p></fieldset></>}
 {state.detail && <article className="draft-detail"><h3>{t("Draft ")}{state.detail.body.id}{t(" v")}{state.detail.body.version}</h3><p>Scope: {JSON.stringify(state.detail.body.scope)} · {state.detail.body.kind}/{state.detail.body.key} · mandatory={String(state.detail.body.mandatory)} · {state.detail.state}</p><p>Draft SHA256: <code>{state.detail.draftHash}</code></p><pre>{state.detail.body.value}</pre>{['approve', 'discard'].map(action => <button key={action} className={'draft-' + action} disabled={!enabled || state.detail.state !== 'pending'} onClick={() => mutate({ requestId: requestId(), action, draftId: state.detail.id, draftHash: state.detail.draftHash })}>{action === 'approve' ? t("Approve qua x\u00E1c nh\u1EADn") : t("Discard qua x\u00E1c nh\u1EADn")}</button>)}</article>}
 </section>;
}
