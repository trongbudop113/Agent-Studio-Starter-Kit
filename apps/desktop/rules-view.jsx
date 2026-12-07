import { t } from './i18n.mjs';
import { RuleLifecycleView } from './rule-lifecycle-view.jsx';
import React, { useEffect, useRef, useState } from 'react';
const scopeName = s => s.type === 'global' ? t("Global \u00B7 d\u00F9ng chung") : s.type === 'role' ? t("Role \u00B7 d\u00F9ng chung") : s.type === 'project' ? t("Project hi\u1EC7n t\u1EA1i") : s.type === 'workflow' ? 'Workflow trong project' : 'Task trong project';
export function RulesView() {
    const [state, setState] = useState({ loading: true, error: null, catalog: null, detail: null, history: null, preview: null, pin: null, busy: false }), [runId, setRunId] = useState(''), after = useRef(null), generation = useRef(0), selection = useRef(0), previewSequence = useRef(0), pinSequence = useRef(0), serial = useRef(0);
    const request = body => window.agentStudio.readRules({ requestId: 'rules-' + (++serial.current), ...body }), failure = 'Không thể đọc rule an toàn. Metadata có thể chưa hợp lệ hoặc quyền đã đổi; không dùng lại dữ liệu cũ.';
    async function load(first = false) {
        if (first)
            after.current = null;
        const epoch = ++generation.current;
        selection.current++;
        previewSequence.current++;
        pinSequence.current++;
        setRunId('');
        setState({ loading: true, error: null, catalog: null, detail: null, history: null, preview: null, pin: null, busy: false });
        try {
            const r = await request({ kind: 'catalog', after: after.current });
            if (epoch !== generation.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, loading: false, catalog: r.data.view }));
        }
        catch {
            if (epoch === generation.current)
                setState({ loading: false, error: failure, catalog: null, detail: null, history: null, preview: null, pin: null, busy: false });
        }
    }
    useEffect(() => { load(true); return () => { generation.current++; selection.current++; previewSequence.current++; pinSequence.current++; }; }, []);
    const clearError = () => setState({ loading: false, error: failure, catalog: null, detail: null, history: null, preview: null, pin: null, busy: false });
    async function open(rule, before = null) {
        const epoch = generation.current, seq = ++selection.current;
        setState(s => ({ ...s, busy: true, detail: null, history: null }));
        try {
            const h = await request({ kind: 'history', ruleId: rule.id, before });
            if (epoch !== generation.current || seq !== selection.current)
                return;
            if (!h.ok)
                throw Error();
            let detail = null;
            if (h.data.view.versions.length) {
                const d = await request({ kind: 'rule', ruleId: rule.id, version: h.data.view.versions[0].version });
                if (epoch !== generation.current || seq !== selection.current)
                    return;
                if (!d.ok)
                    throw Error();
                detail = d.data.view;
            }
            setState(s => ({ ...s, busy: false, detail, history: h.data.view }));
        }
        catch {
            if (epoch === generation.current && seq === selection.current)
                clearError();
        }
    }
    async function version(ruleId, version) {
        const epoch = generation.current, seq = ++selection.current;
        setState(s => ({ ...s, busy: true, detail: null }));
        try {
            const r = await request({ kind: 'rule', ruleId, version });
            if (epoch !== generation.current || seq !== selection.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, busy: false, detail: r.data.view }));
        }
        catch {
            if (epoch === generation.current && seq === selection.current)
                clearError();
        }
    }
    async function preview(id) {
        setRunId(id);
        const epoch = generation.current, seq = ++previewSequence.current;
        pinSequence.current++;
        setState(s => ({ ...s, preview: null, pin: null }));
        if (!id)
            return;
        try {
            const r = await request({ kind: 'parent-preview', runId: id });
            if (epoch !== generation.current || seq !== previewSequence.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, preview: r.data.view }));
        }
        catch {
            if (epoch === generation.current && seq === previewSequence.current)
                clearError();
        }
    }
    async function pin(id) {
        const epoch = generation.current, seq = ++pinSequence.current, previewEpoch = previewSequence.current;
        setState(s => ({ ...s, pin: null }));
        try {
            const r = await request({ kind: 'execution-pin', runId, executionId: id });
            if (epoch !== generation.current || seq !== pinSequence.current || previewEpoch !== previewSequence.current)
                return;
            if (!r.ok)
                throw Error();
            setState(s => ({ ...s, pin: r.data.view }));
        }
        catch {
            if (epoch === generation.current && seq === pinSequence.current && previewEpoch === previewSequence.current)
                clearError();
        }
    }
    return <div className="rules-view"><header><div><p className="eyebrow">RULE VERSIONS / CONTEXT PREVIEW</p><h1>{t("Rules")}</h1><p>Version và hash từ journal. Rule text là dữ liệu hiển thị, không phải lệnh để UI thực thi.</p></div><button className="rules-refresh" disabled={state.loading} onClick={() => load()}>{t("L\u00E0m m\u1EDBi")}</button></header><div className="gates"><span>Native <b>{t("T\u1EAFt")}</b></span><span>Merge <b>{t("T\u1EAFt")}</b></span><span>Versions / preview không đổi pin</span></div>
 {state.loading && <p role="status">{t("\u0110ang \u0111\u1ECDc rule versions\u2026")}</p>}{state.error && <p className="notice error" role="alert">{t(state.error)}</p>}{state.catalog && <><section aria-label={t("Danh s\u00E1ch Rules")}><h2>{t("Version m\u1EDBi nh\u1EA5t trong ph\u1EA1m vi \u0111\u01B0\u1EE3c xem")}</h2><p>Global/Role dùng chung toàn ứng dụng; Project/Workflow/Task chỉ hiện dữ liệu thuộc project hiện tại.</p>{state.catalog.rules.length === 0 ? <p className="rules-empty">{t("Ch\u01B0a c\u00F3 rule trong trang n\u00E0y.")}</p> : <div className="table-wrap"><table><thead><tr><th scope="col">{t("Rule / scope")}</th><th scope="col">{t("Version / hash")}</th><th scope="col">{t("Tr\u1EA1ng th\u00E1i")}</th><th scope="col">{t("Chi ti\u1EBFt")}</th></tr></thead><tbody>{state.catalog.rules.map(r => <tr key={r.id}><td><strong>{r.id}</strong><small>{scopeName(r.scope)}</small>{r.scope.type !== 'global' && <small><code>{r.scope.id}</code></small>}<small>{r.kind} · {r.key}</small></td><td>v{r.version}<small><code>{r.hash}</code></small></td><td>{r.mandatory ? 'Mandatory' : 'Ordinary'} · {r.archived ? t("\u0110\u00E3 archive") : t("Ch\u01B0a archive")}</td><td><button className="rule-open" disabled={state.busy} onClick={() => open(r)}>{t("L\u1ECBch s\u1EED / n\u1ED9i dung")}</button></td></tr>)}</tbody></table></div>}<div className="rules-pagination"><button className="rules-first" onClick={() => load(true)} disabled={state.loading}>{t("Trang \u0111\u1EA7u")}</button><button className="rules-next" disabled={state.loading || !state.catalog.nextAfter} onClick={() => { after.current = state.catalog.nextAfter; load(); }}>{t("Trang ti\u1EBFp")}</button><small>Tối đa100 rule mới nhất mỗi trang, có cả archived metadata.</small></div></section>
 <section className="rules-preview-selector" aria-label="Preview theo run"><h2>{t("Preview catalog cho Agent s\u1EDF h\u1EEFu run")}</h2><label htmlFor="rules-run">{t("Run trong project")}</label><select id="rules-run" value={runId} onChange={e => preview(e.target.value)}><option value="">{t("Ch\u1ECDn run")}</option>{state.catalog.runs.map(r => <option key={r.runId} value={r.runId}>{r.runId}{t(" \u00B7 r")}{r.revision}</option>)}</select>{state.catalog.runChoicesLimited && <p>Danh sách chỉ có tối đa100 run.</p>}<p>Đây là parent-context preview theo role hiện tại của Agent sở hữu run, không phải admission cho child worker hoặc execution pin đang được thực thi. Không tự migrate context khi catalog thay đổi.</p></section></>}
 {state.history && <section className="rule-history"><h2>{t("L\u1ECBch s\u1EED ")}{state.history.ruleId}</h2>{state.history.versions.map(r => <button key={r.version} disabled={state.busy} onClick={() => version(r.id, r.version)}>{t("v")}{r.version}</button>)}<button className="rule-history-next" disabled={state.busy || !state.history.nextBefore} onClick={() => open({ id: state.history.ruleId }, state.history.nextBefore)}>{t("Versions c\u0169 h\u01A1n")}</button></section>}
 {state.detail && <section className="rule-detail"><h2>{state.detail.id}{t(" \u00B7 v")}{state.detail.version}</h2><p>{scopeName(state.detail.scope)} · {state.detail.kind} / {state.detail.key} · {state.detail.mandatory ? 'Mandatory' : 'Ordinary'}</p><small>SHA256: <code>{state.detail.hash}</code></small><pre className="rule-text">{state.detail.value}</pre><p>Nội dung version đã kiểm hash; không hiển thị approval refs hoặc mở file provider.</p></section>}
 {state.preview && <section className="parent-rule-preview"><h2>{t("Parent preview \u00B7 catalog hi\u1EC7n t\u1EA1i")}</h2><p>Run: <code>{state.preview.runId}</code> · r{state.preview.runRevision}</p><p>Owner Agent: <code>{state.preview.ownerAgentId}</code></p>{state.preview.status === 'ready' ? <EffectiveView view={state.preview.effective}/> : <p className="rule-preview-blocked">{t("Preview b\u1ECB ch\u1EB7n: ")}{({ conflict: t("Rule conflict, c\u1EA7n owner gi\u1EA3i quy\u1EBFt."), 'mandatory-conflict': t("Mandatory rule conflict, kh\u00F4ng override im l\u1EB7ng."), limits: t("V\u01B0\u1EE3t gi\u1EDBi h\u1EA1n, kh\u00F4ng tr\u1EA3 pin b\u1ECB c\u1EAFt."), unavailable: t("Kh\u00F4ng \u0111\u1EE7 d\u1EEF li\u1EC7u h\u1EE3p l\u1EC7 \u0111\u1EC3 t\u00EDnh preview.") })[state.preview.reason]}</p>}<h3>{t("Execution pins l\u1ECBch s\u1EED c\u1EE7a child steps")}</h3>{state.preview.executions.length === 0 && <p>{t("Ch\u01B0a c\u00F3 execution pin \u0111\u01B0\u1EE3c ghi.")}</p>}{state.preview.executions.map(id => <button className="rule-pin-open" key={id} onClick={() => pin(id)}>{id}</button>)}{state.preview.executionsTruncated && <p>Chỉ liệt kê10 execution pin gần nhất.</p>}</section>}
 {state.pin && <section className="execution-rule-pin"><h2>{t("Execution pin l\u1ECBch s\u1EED \u00B7 kh\u00F4ng thay \u0111\u1ED5i")}</h2><p>Execution: <code>{state.pin.executionId}</code></p><p>Worker Agent: <code>{state.pin.workerAgentId}</code></p><EffectiveView view={state.pin}/><p>Pin lịch sử không chứng minh worker đang chạy hoặc đã hoàn tất.</p></section>}
 <RuleLifecycleView key={generation.current}/>
 <section className="rules-unavailable"><h2>{t("Context migration")}</h2><p>Migration vẫn chỉ đọc/chưa khả dụng trong desktop; cần exact plan và supervisor/fresh execution riêng. Không ghi AGENTS.md/CLAUDE.md hoặc tự migrate context/pin.</p><button disabled>{t("Migrate context")}</button></section>
 </div>;
}
function EffectiveView({ view: v }) { return <><small>Effective SHA256: <code>{v.effectiveHash}</code></small><p>Context: project <code>{v.context.projectId}</code> · role <code>{v.context.roleId}</code> · workflow <code>{v.context.workflowId}</code> · task <code>{v.context.taskId}</code></p><p>{t("Permissions tuy\u00EAn b\u1ED1: write=")}{v.declaredPermissions.write}, commands={v.declaredPermissions.commands}, network={v.declaredPermissions.network}, merge={v.declaredPermissions.merge}. Đây không phải quyền OS/provider; native và merge vẫn tắt.</p><h3>{t("C\u00E1c versions \u0111\u01B0\u1EE3c t\u00EDnh trong hash")}</h3>{v.ruleRefs.length === 0 ? <p>{t("Kh\u00F4ng c\u00F3 rule \u0111\u01B0\u1EE3c ch\u1ECDn; permission m\u1EB7c \u0111\u1ECBnh deny.")}</p> : v.ruleRefs.map(r => <small key={r.id}><code>{r.id}</code> · v{r.version} · <code>{r.hash}</code></small>)}</>; }
