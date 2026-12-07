import React, { useState, useEffect, useRef } from 'react';
import { t } from './i18n.mjs';
export function useStudioRead(kind, params = {}) {
    const [state, setState] = useState({ loading: !!kind, data: null, error: false }), [refreshKey, setRefreshKey] = useState(0), generation = useRef(0), signature = JSON.stringify(params);
    useEffect(() => {
        const epoch = ++generation.current;
        setState({ loading: !!kind, data: null, error: false });
        if (kind)
            window.agentStudio.readStudio({ requestId: crypto.randomUUID(), kind, ...JSON.parse(signature) }).then(r => {
                if (epoch !== generation.current)
                    return;
                setState(r.ok ? { loading: false, data: r.data, error: false } : { loading: false, data: null, error: true });
            }, () => {
                if (epoch === generation.current)
                    setState({ loading: false, data: null, error: true });
            });
        return () => { generation.current++; };
    }, [kind, signature, refreshKey]);
    return { ...state, refresh: () => setRefreshKey(k => k + 1) };
}
function Status({ state }) { return state.loading ? <p role="status">{t("Đang đọc journal…")}</p> : state.error ? <p role="alert">{t('Read failed')}</p> : null; }
export function DashboardView({ onTasks }) {
    const state = useStudioRead('overview'), runs = state.data?.view.runs ?? [];
    return <div className="completion-view dashboard-view"><header><h1>{t('Dashboard')}</h1><button disabled={state.loading} onClick={state.refresh}>{t('Refresh')}</button></header><Status state={state}/>{state.data && <><p className="observed-at">{t('Read at')}: <time>{state.data.observedAt}</time></p><p>{t('Recorded state only')}. Tối đa100 lượt; không tính quota hoặc tiến độ giả.</p><section className="dashboard-counts">{['start', 'work', 'approval', 'pause', 'done', 'recovering'].map(status => <article key={status}><h2>{status}</h2><strong>{runs.filter(r => r.status === status).length}</strong></article>)}</section>{state.data.view.limited && <p>Giới hạn100 lượt; số đếm chỉ trong tập hiển thị.</p>}{!runs.length ? <p>{t('No data')}</p> : <table><thead><tr><th>{t("Run")}</th><th>{t('Trạng thái đã lưu')}</th><th>{t("Revision")}</th><th>{t("QA")}</th></tr></thead><tbody>{runs.map(r => <tr key={r.runId}><td>{r.runId}</td><td>{r.status}</td><td>{r.revision}</td><td>{r.qaFailures}</td></tr>)}</tbody></table>}<button onClick={onTasks}>{t('Tasks')}</button></>}</div>;
}
export function LogsView() {
    const overview = useStudioRead('overview'), [runId, setRunId] = useState(''), state = useStudioRead(runId ? 'logs' : null, { runId });
    useEffect(() => {
        if (overview.error)
            setRunId('');
    }, [overview.error]);
    return <div className="completion-view logs-view"><header><h1>{t('Logs')}</h1><button disabled={overview.loading} onClick={() => { setRunId(''); overview.refresh(); }}>{t('Refresh')}</button></header><Status state={overview}/><label>{t('Chọn run')}<select className="logs-run" value={runId} onChange={e => setRunId(e.target.value)}><option value="">{t('Chọn run')}</option>{overview.data?.view.runs.map(r => <option key={r.runId} value={r.runId}>{r.runId}</option>)}</select></label><p>Journal event metadata, không raw output/provider diagnostics hoặc approval refs. Timestamp event chưa được journal ghi; thời gian bên dưới là thời điểm đọc.</p><Status state={state}/>{state.data && <><p className="observed-at">{t('Read at')}: {state.data.observedAt} · r{state.data.view.revision}</p>{state.data.view.truncated && <p>{t("Ch\u1EC950 s\u1EF1 ki\u1EC7n g\u1EA7n nh\u1EA5t / ")}{state.data.view.eventTotal}.</p>}{!state.data.view.events.length ? <p>{t('No data')}</p> : <ol className="completion-events">{state.data.view.events.map(e => <li key={e.revision}>r{e.revision} · {e.type} · {e.nodeId}</li>)}</ol>}</>}</div>;
}
export function SettingsView({ locale, onLocale }) {
    const state = useStudioRead('settings');
    return <div className="completion-view settings-view"><header><h1>{t('Settings')}</h1><button disabled={state.loading} onClick={state.refresh}>{t('Refresh')}</button></header><label>{t('Language')}<select className="settings-language" value={locale} onChange={e => onLocale(e.target.value)}><option value="vi">{t("Ti\u1EBFng Vi\u1EC7t")}</option><option value="en">{t("English")}</option></select></label><Status state={state}/>{state.data && <><p>{t('Read-only settings')}</p><p>Theme: {state.data.view.theme} · SQLite schema{state.data.view.journalSchema}</p>{['nativeEnabled', 'mergeEnabled', 'networkEnabled'].map(key => <label key={key}><input type="checkbox" checked={state.data.view[key]} disabled/>{key}{t(": OFF")}</label>)}<p>{t('Live auth unavailable')}</p><ul>{state.data.view.capabilities.map(c => <li key={c.name}>{c.name}: {c.configured ? 'configured' : 'unavailable'}</li>)}</ul><p className="observed-at">{t('Read at')}: {state.data.observedAt}</p></>}</div>;
}
export function RecoveryDialog({ runId, onClose }) {
    const state = useStudioRead('recovery', { runId }), dialog = useRef(null), [control, setControl] = useState(null), [failed, setFailed] = useState(false);
    useEffect(() => {
        const d = dialog.current;
        d.showModal();
        let live = true;
        window.agentStudio.read({ requestId: crypto.randomUUID(), kind: 'task-control', runId }).then(r => {
            if (live) {
                setControl(r.ok ? r.data : null);
                setFailed(!r.ok);
            }
        }, () => {
            if (live)
                setFailed(true);
        });
        return () => { live = false; d.close(); };
    }, [runId]);
    const v = state.data?.view, s = v?.source, valid = !!control && !!v && control.revision === v.revision;
    return <dialog className="recovery-dialog completion-view" ref={dialog} onCancel={e => { e.preventDefault(); onClose(); }} aria-labelledby="recovery-title"><header><h2 id="recovery-title">{t('Recovery details')}</h2><button className="recovery-close" autoFocus onClick={onClose}>{t('Close')}</button></header><Status state={state}/>{v && <><p>Run: {v.runId} · r{v.revision}</p>{s ? <><p>Source: {s.executionId} · Agent: {s.agentId}</p><dl><dt>{t('Old binding')}</dt><dd>{s.oldBindingId}{!s.bindingRecorded && ' · invalid/missing binding identity'}</dd><dt>{t('Current binding')}</dt><dd>{s.currentBindingId ?? t('Unknown')}</dd><dt>Checkpoint</dt><dd>{s.checkpoint ? s.checkpoint.id + ' · ' + s.checkpoint.digest : t('Unknown')}</dd><dt>{t('Checkpoint age')}</dt><dd>{t('No source timestamp')}</dd><dt>{t('Missing data')}</dt><dd>{s.missingData.join(', ') || 'none recorded'}</dd></dl></> : <p>{t("Không có execution nguồn đã ghi; chưa có binding/checkpoint để phục hồi.")}</p>}<h3>{t('Validation')}</h3>{valid ? <><p className="recovery-validation">{control.recovery.status} · {control.recovery.reason}</p>{control.recovery.status === 'preview' && <p>Plan SHA256: {control.recovery.planHash}</p>}</> : <p role="status">{t(failed ? 'Không thể kiểm tra plan.' : 'Đang kiểm tra plan/revision…')}</p>}<p>{t('Supervisor unavailable')}. Đây là recorded metadata; không chứng minh worker đã dừng hoặc checkpoint đã restore.</p><button className="recovery-confirm" disabled>{t('Confirm recovery')}</button></>}</dialog>;
}
