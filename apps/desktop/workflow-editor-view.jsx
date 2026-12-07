import React, { useState, useEffect, useRef } from 'react';
import { t } from './i18n.mjs';
import { useStudioRead } from './completion-views.jsx';
const initialGraph = () => ({ start: 'start', nodes: [{ id: 'start', kind: 'start' }, { id: 'done', kind: 'done' }], edges: [{ from: 'start', to: 'done', on: 'next' }] });
const initialNode = () => ({ id: '', kind: 'work', selector: { kind: 'role', roleId: '' }, permissions: { network: 'deny', write: 'deny', commands: 'deny', merge: 'deny' }, reason: 'owner', purpose: 'analysis' });
export function WorkflowEditorView() {
    const [after, setAfter] = useState(null), catalog = useStudioRead('workflows', { after }), [id, setId] = useState(''), [base, setBase] = useState({ version: 0, hash: null }), [graph, setGraph] = useState(initialGraph), [node, setNode] = useState(initialNode), [edge, setEdge] = useState({ from: 'start', to: 'done', on: 'next', maxAttempts: 0, exhausted: '' }), [message, setMessage] = useState(''), [busy, setBusy] = useState(false), [validated, setValidated] = useState(false), [unknown, setUnknown] = useState(false), generation = useRef(0), intent = useRef(null);
    useEffect(() => () => { generation.current++; }, []);
    useEffect(() => {
        if (catalog.error) {
            generation.current++;
            intent.current = null;
            setValidated(false);
            setMessage('Read failed');
        }
    }, [catalog.error]);
    const changed = () => { generation.current++; intent.current = null; setValidated(false); setUnknown(false); setMessage(''); };
    function updateGraph(g) {
        if (busy || unknown)
            return;
        changed();
        setGraph(g);
    }
    async function load(v) {
        if (busy || unknown)
            return;
        changed();
        const epoch = generation.current;
        setBusy(true);
        try {
            const r = await window.agentStudio.readStudio({ requestId: crypto.randomUUID(), kind: 'workflow-version', workflowId: v.id, version: v.version });
            if (epoch !== generation.current)
                return;
            if (!r.ok)
                throw Error();
            setId(r.data.view.id);
            setBase({ version: r.data.view.version, hash: r.data.view.hash });
            setGraph(r.data.view.graph);
            setNode(initialNode());
            setMessage(t("\u0110\u00E3 n\u1EA1p version/hash \u0111\u00E3 ki\u1EC3m; l\u1EA7n publish ti\u1EBFp t\u1EA1o version m\u1EDBi."));
        }
        catch {
            if (epoch === generation.current)
                setMessage('Read failed');
        }
        finally {
            if (epoch === generation.current)
                setBusy(false);
        }
    }
    function saveNode(e) {
        e.preventDefault();
        let n;
        if (node.kind === 'start' || node.kind === 'done')
            n = { id: node.id, kind: node.kind };
        else if (node.kind === 'pause')
            n = { id: node.id, kind: 'pause', reason: node.reason };
        else if (node.kind === 'approval')
            n = { id: node.id, kind: 'approval', purpose: node.purpose, binding: node.purpose === 'merge' ? 'exact-commit' : 'artifact-hash' };
        else
            n = { id: node.id, kind: 'work', selector: node.selector, permissions: node.permissions };
        updateGraph({ ...graph, nodes: [...graph.nodes.filter(n => n.id !== node.id), n] });
    }
    function saveEdge(e) { e.preventDefault(); const row = { from: edge.from, to: edge.to, on: edge.on, ...(edge.maxAttempts > 0 ? { retry: { maxAttempts: Number(edge.maxAttempts), exhausted: edge.exhausted } } : {}) }; updateGraph({ ...graph, edges: [...graph.edges.filter(e => e.from !== row.from || e.on !== row.on), row] }); }
    async function validate() {
        if (busy || unknown)
            return;
        const epoch = ++generation.current;
        setBusy(true);
        setValidated(false);
        const request = { requestId: crypto.randomUUID(), action: 'publish', workflowId: id, expectedVersion: base.version, baseHash: base.hash, graph };
        intent.current = request;
        try {
            const r = await window.agentStudio.validateWorkflow(request);
            if (epoch !== generation.current)
                return;
            setValidated(r.ok);
            setMessage(r.ok ? 'Graph valid' : 'Graph invalid');
        }
        catch {
            if (epoch === generation.current)
                setMessage('Graph invalid');
        }
        finally {
            if (epoch === generation.current)
                setBusy(false);
        }
    }
    async function publish() {
        if (busy || !intent.current || (!validated && !unknown))
            return;
        const epoch = ++generation.current, request = intent.current;
        setBusy(true);
        try {
            const r = await window.agentStudio.publishWorkflow(request);
            if (epoch !== generation.current)
                return;
            if (!r.ok) {
                setUnknown(r.code === 'WRITE_FAILED');
                setMessage(r.code === 'UNAVAILABLE' ? 'Write unavailable' : r.code === 'CANCELLED' ? t("\u0110\u00E3 h\u1EE7y.") : 'Graph invalid');
                return;
            }
            setBase({ version: r.data.version, hash: r.data.workflowHash });
            setValidated(false);
            setUnknown(false);
            intent.current = null;
            setMessage({ kind: 'published', id: r.data.workflowId, version: r.data.version, hash: r.data.workflowHash });
            catalog.refresh();
        }
        catch {
            if (epoch === generation.current) {
                setUnknown(true);
                setMessage(t("Ch\u01B0a bi\u1EBFt k\u1EBFt qu\u1EA3; ch\u1EC9 g\u1EEDi l\u1EA1i \u0111\u00FAng request."));
            }
        }
        finally {
            if (epoch === generation.current)
                setBusy(false);
        }
    }
    return <div className="completion-view workflow-editor"><header><h1>{t('Workflows')}</h1><button disabled={busy || unknown || catalog.loading} onClick={() => { changed(); catalog.refresh(); }}>{t('Refresh')}</button></header>{catalog.loading && <p role="status">{t("Đang đọc workflow versions…")}</p>}{catalog.error && <p role="alert">{t('Read failed')}</p>}{catalog.data && <><section><h2>{t('Load version')}</h2>{catalog.data.view.workflows.map(v => <button className="workflow-load" key={v.id} disabled={busy || unknown} onClick={() => load(v)}>{v.id}{t(" \u00B7 v")}{v.version}</button>)}<button disabled={busy || unknown || !catalog.data.view.nextAfter} onClick={() => setAfter(catalog.data.view.nextAfter)}>{t('Trang tiếp')}</button><button onClick={() => setAfter(null)} disabled={busy || unknown}>{t('Trang đầu')}</button></section><section><h2>{t('Graph editor')}</h2><p>Node/edge chỉnh trực tiếp bên dưới. Graph mới chỉ có hiệu lực cho run mới; không tự chạy provider.</p><fieldset disabled={busy || unknown}><label>{t('Workflow ID')}<input className="workflow-id" value={id} maxLength={128} onChange={e => { changed(); setId(e.target.value); setBase({ version: 0, hash: null }); }}/></label><p>Base: v{base.version} · <code>{base.hash ?? 'new'}</code></p><label>{t('Start node')}<select className="graph-start" value={graph.start} onChange={e => updateGraph({ ...graph, start: e.target.value })}>{graph.nodes.filter(n => n.kind === 'start').map(n => <option key={n.id}>{n.id}</option>)}</select></label><h3>{t('Nodes')}</h3><div className="graph-nodes" role="group" aria-label="Workflow nodes">{graph.nodes.map(n => <button className="graph-node" type="button" key={n.id} onClick={() => setNode({ ...initialNode(), ...n })}><strong>{n.id}</strong><small>{n.kind}{n.kind === 'work' ? ' · ' + (n.selector.roleId ?? n.selector.agentId) : ''}</small></button>)}</div></fieldset>
 <form className="node-editor" onSubmit={saveNode}><fieldset disabled={busy || unknown}><legend>{t('Add node')}</legend><label>{t('Node ID')}<input className="node-id" value={node.id} required maxLength={128} onChange={e => setNode({ ...node, id: e.target.value })}/></label><label>{t('Node kind')}<select className="node-kind" value={node.kind} onChange={e => setNode({ ...node, kind: e.target.value })}>{['start', 'work', 'approval', 'pause', 'done'].map(k => <option key={k}>{k}</option>)}</select></label>{node.kind === 'work' && <><label>{t('Selector')}<select value={node.selector.kind} onChange={e => setNode({ ...node, selector: e.target.value === 'role' ? { kind: 'role', roleId: '' } : { kind: 'agent', agentId: '' } })}><option>{t("role")}</option><option>{t("agent")}</option></select></label><label>{t('Target ID')}<input className="node-target" required value={node.selector.roleId ?? node.selector.agentId ?? ''} onChange={e => setNode({ ...node, selector: node.selector.kind === 'role' ? { kind: 'role', roleId: e.target.value } : { kind: 'agent', agentId: e.target.value } })}/></label>{['write', 'commands', 'network'].map(k => <label key={k}>{k}<select value={node.permissions[k]} onChange={e => setNode({ ...node, permissions: { ...node.permissions, [k]: e.target.value } })}><option>{t("deny")}</option><option>{t("allow")}</option></select></label>)}</>}{node.kind === 'pause' && <label>{t("Reason")}<select value={node.reason} onChange={e => setNode({ ...node, reason: e.target.value })}>{['owner', 'failure', 'cancelled', 'quota', 'auth'].map(k => <option key={k}>{k}</option>)}</select></label>}{node.kind === 'approval' && <label>{t("Purpose")}<select value={node.purpose} onChange={e => setNode({ ...node, purpose: e.target.value })}><option>{t("analysis")}</option><option>{t("merge")}</option></select></label>}<button className="node-save">{t('Save node')}</button><button type="button" onClick={() => { updateGraph({ ...graph, nodes: graph.nodes.filter(n => n.id !== node.id), edges: graph.edges.filter(e => e.from !== node.id && e.to !== node.id) }); setNode(initialNode()); }}>{t('Delete node')}</button></fieldset></form>
 <h3>{t('Edges')}</h3><ol className="graph-edges">{graph.edges.map((e, i) => <li key={e.from + ':' + e.on}><button type="button" disabled={busy || unknown} className="edge-select" onClick={() => setEdge({ from: e.from, to: e.to, on: e.on, maxAttempts: e.retry?.maxAttempts ?? 0, exhausted: e.retry?.exhausted ?? '' })}>{e.from}{t(" \u2192 ")}{e.to}{t(" \u00B7 ")}{e.on}{e.retry ? ' · max ' + e.retry.maxAttempts : ''}</button><button type="button" disabled={busy || unknown} onClick={() => updateGraph({ ...graph, edges: graph.edges.filter((_, j) => j !== i) })}>{t('Remove')}</button></li>)}</ol><form className="edge-editor" onSubmit={saveEdge}><fieldset disabled={busy || unknown}><legend>{t('Save edge')}</legend>{['from', 'to'].map(k => <label key={k}>{t(k === 'from' ? 'From' : 'To')}<select className={'edge-' + k} value={edge[k]} onChange={e => setEdge({ ...edge, [k]: e.target.value })}>{graph.nodes.map(n => <option key={n.id}>{n.id}</option>)}</select></label>)}<label>{t('Condition')}<select className="edge-condition" value={edge.on} onChange={e => setEdge({ ...edge, on: e.target.value })}>{['next', 'completed', 'qa-failed', 'requirements-conflict', 'error', 'cancelled', 'quota', 'auth-required', 'approved', 'rejected'].map(k => <option key={k}>{k}</option>)}</select></label><label>{t('Retry limit')}<input type="number" min="0" max="1000" value={edge.maxAttempts} onChange={e => setEdge({ ...edge, maxAttempts: Number(e.target.value) })}/></label><label>{t('Exhausted node')}<select value={edge.exhausted} onChange={e => setEdge({ ...edge, exhausted: e.target.value })}><option value="">{t("none")}</option>{graph.nodes.filter(n => n.kind === 'pause' && n.reason === 'owner').map(n => <option key={n.id}>{n.id}</option>)}</select></label><button className="edge-save">{t('Save edge')}</button></fieldset></form>
 <p>Core kiểm role/Agent đang hoạt động, unreachable nodes, missing routes, retry cycles/QA tối đa3 và merge permission deny.</p><button className="workflow-validate" disabled={busy || unknown} onClick={validate}>{t('Validate graph')}</button><button className="workflow-publish" disabled={busy || (!unknown && (!validated || catalog.data.writeCapability !== 'configured'))} onClick={publish}>{unknown ? t('Gửi lại đúng request chưa rõ kết quả') : t('Publish version')}</button>{catalog.data.writeCapability !== 'configured' && <p className="workflow-unavailable">{t('Write unavailable')}</p>}{message && <p className="workflow-message" role="status">{typeof message === "string" ? t(message) : t("Published version") + " " + message.id + " v" + message.version + " · " + message.hash}</p>}</section></>}</div>;
}
