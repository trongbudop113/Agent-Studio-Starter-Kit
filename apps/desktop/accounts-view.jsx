import { t } from './i18n.mjs';
import React, { useEffect, useRef, useState } from 'react';
const statusNames = { ready: t("\u0110\u00E3 ghi ready"), signed_out: t("\u0110\u00E3 ghi signed out"), unknown: t("Ch\u01B0a r\u00F5"), disabled: t("\u0110\u00E3 l\u01B0u tr\u1EEF") };
export function AccountsView() {
    const [state, setState] = useState({ loading: true, error: null, catalog: null, detail: null, detailLoading: false }), after = useRef(null), generation = useRef(0), detailGeneration = useRef(0), serial = useRef(0);
    const failure = 'Không thể đọc metadata tài khoản. Hãy làm mới và kiểm tra quyền project; chưa có kết quả auth mới.';
    async function load(first = false) {
        if (first)
            after.current = null;
        const epoch = ++generation.current;
        detailGeneration.current++;
        setState({ loading: true, error: null, catalog: null, detail: null, detailLoading: false });
        try {
            const result = await window.agentStudio.readAccounts({ requestId: 'accounts-' + (++serial.current), kind: 'catalog', after: after.current });
            if (epoch !== generation.current)
                return;
            if (!result.ok) {
                setState({ loading: false, error: failure, catalog: null, detail: null, detailLoading: false });
                return;
            }
            setState({ loading: false, error: null, catalog: result.data, detail: null, detailLoading: false });
        }
        catch {
            if (epoch === generation.current)
                setState({ loading: false, error: failure, catalog: null, detail: null, detailLoading: false });
        }
    }
    useEffect(() => { load(true); return () => { generation.current++; detailGeneration.current++; }; }, []);
    async function open(id) {
        const epoch = generation.current, sequence = ++detailGeneration.current;
        setState(s => ({ ...s, detail: null, detailLoading: true, error: null }));
        try {
            const result = await window.agentStudio.readAccounts({ requestId: 'account-detail-' + (++serial.current), kind: 'account', accountId: id });
            if (epoch !== generation.current || sequence !== detailGeneration.current)
                return;
            if (!result.ok) {
                setState({ loading: false, error: failure, catalog: null, detail: null, detailLoading: false });
                return;
            }
            setState(s => ({ ...s, detail: result.data, detailLoading: false }));
        }
        catch {
            if (epoch === generation.current && sequence === detailGeneration.current)
                setState({ loading: false, error: failure, catalog: null, detail: null, detailLoading: false });
        }
    }
    return <div className="accounts-view">{window.personal&&<p className="notice">Để đăng nhập OpenAI và liên kết Codex, mở Giao việc trực tiếp.</p>}<header><div><p className="eyebrow">{t("REGISTRY TO\u00C0N \u1EE8NG D\u1EE4NG")}</p><h1>{t("Accounts")}</h1><p>Tài khoản là tài nguyên thực thi, độc lập với Role và Agent.</p></div><button className="accounts-refresh" disabled={state.loading} onClick={() => load()}>{t("L\u00E0m m\u1EDBi d\u1EEF li\u1EC7u \u0111\u00E3 l\u01B0u")}</button></header><div className="gates"><span>Native <b>{t("T\u1EAFt")}</b></span><span>Merge <b>{t("T\u1EAFt")}</b></span><span>{t("Kh\u00F4ng thao t\u00E1c t\u00E0i kho\u1EA3n th\u1EADt")}</span></div>
 <p className="accounts-warning">Trạng thái từ journal, chưa kiểm tra lại CLI hoặc danh tính thật. Registry không ghi thời điểm kiểm tra auth; quota còn lại và worker liveness chưa rõ.</p>
 {state.loading && <p role="status">{t("\u0110ang \u0111\u1ECDc metadata t\u00E0i kho\u1EA3n\u2026")}</p>}{state.error && <p role="alert" className="notice error">{t(state.error)}</p>}
 {state.catalog && <section aria-label={t("Danh s\u00E1ch t\u00E0i kho\u1EA3n")}><h2>{t("T\u00E0i kho\u1EA3n \u0111\u00E3 ghi nh\u1EADn")}</h2>{state.catalog.accounts.length === 0 ? <p className="accounts-empty">{t("Ch\u01B0a c\u00F3 t\u00E0i kho\u1EA3n trong trang n\u00E0y.")}</p> : <div className="table-wrap"><table><thead><tr><th scope="col">{t("T\u00E0i kho\u1EA3n / Provider")}</th><th scope="col">{t("Auth \u0111\u00E3 ghi")}</th><th scope="col">{t("Agent \u0111\u01B0\u1EE3c g\u1EAFn")}</th><th scope="col">{t("Thao t\u00E1c")}</th></tr></thead><tbody>{state.catalog.accounts.map(a => <tr key={a.id}><td><strong>{a.name}</strong><small><code>{a.id}</code> · r{a.revision}</small><small>Provider: <code>{a.providerId}</code></small></td><td>{t(statusNames[a.recordedStatus])}<small>{a.recordedIdentityVerified ? t("Adapter \u0111\u00E3 ghi c\u1EDD \u0111\u1ECBnh danh x\u00E1c minh") : t("Ch\u01B0a ghi x\u00E1c minh \u0111\u1ECBnh danh")}</small><AccountFlags account={a}/></td><td>{a.assignedAgent ? <>{a.assignedAgent.agentName}<small><code>{a.assignedAgent.agentId}</code></small></> : t("Ch\u01B0a g\u1EAFn Agent")}</td><td><button className="account-open" disabled={state.loading} onClick={() => open(a.id)}>{t("Chi ti\u1EBFt")}</button></td></tr>)}</tbody></table></div>}
 <div className="accounts-pagination"><button className="accounts-first" disabled={state.loading} onClick={() => load(true)}>{t("Trang \u0111\u1EA7u")}</button><button className="accounts-next" disabled={state.loading || !state.catalog.nextAfter} onClick={() => { after.current = state.catalog.nextAfter; load(); }}>{t("Trang ti\u1EBFp")}</button><small>Tối đa 100 tài khoản mỗi trang. Phân trang không phải snapshot xuyên nhiều lần đọc.</small></div></section>}
 {state.detailLoading && <p role="status">{t("\u0110ang \u0111\u1ECDc chi ti\u1EBFt\u2026")}</p>}{state.detail && <AccountDetailView detail={state.detail}/>}
 <section className="account-auth-controls" aria-label={t("Kh\u1EA3 n\u0103ng t\u00E0i kho\u1EA3n")}><h2>{t("K\u1EBFt n\u1ED1i t\u00E0i kho\u1EA3n")}</h2><p>Reconnect, disconnect, kiểm tra auth hiện tại và đổi binding chưa khả dụng khi native integration đang tắt. Làm mới ở trên chỉ đọc lại metadata; không đăng nhập, đăng xuất hoặc đổi tài khoản.</p><div><button className="account-reconnect" disabled>{t("K\u1EBFt n\u1ED1i l\u1EA1i")}</button><button className="account-disconnect" disabled>{t("Ng\u1EAFt k\u1EBFt n\u1ED1i")}</button><button className="account-auth-refresh" disabled>{t("Ki\u1EC3m tra auth hi\u1EC7n t\u1EA1i")}</button><button className="account-bind" disabled>{t("\u0110\u1ED5i binding")}</button></div></section>
 </div>;
}
function AccountFlags({ account: a }) { return <div className="account-flags">{a.operationPending && <small>{t("C\u00F3 thao t\u00E1c t\u00E0i kho\u1EA3n ch\u01B0a \u0111\u1ED1i so\u00E1t")}</small>}{a.recordedRunning && <small>{t("Journal ghi execution running; ch\u01B0a x\u00E1c minh worker")}</small>}{a.recordedQuotaPause && <small>{t("\u0110\u00E3 ghi quota pause; kh\u00F4ng t\u1EF1 \u0111\u1ED5i t\u00E0i kho\u1EA3n")}</small>}{a.recordedAuthPause && <small>{t("\u0110\u00E3 ghi auth pause")}</small>}</div>; }
function AccountDetailView({ detail: d }) { const a = d.account; return <section className="account-detail" aria-label={t("Chi ti\u1EBFt t\u00E0i kho\u1EA3n")}><h2>{a.name}</h2><p>Account UUID: <code>{a.id}</code> · r{a.revision}</p><p>Provider: <code>{a.providerId}</code></p><p>{t(statusNames[a.recordedStatus])} · {a.recordedAuthenticated ? t("\u0110\u00E3 ghi authenticated") : t("Ch\u01B0a ghi authenticated")} · {a.recordedIdentityVerified ? t("\u0110\u00E3 ghi identity verified") : t("Identity ch\u01B0a \u0111\u01B0\u1EE3c ghi l\u00E0 verified")}</p><p>Thời điểm kiểm tra auth: chưa được ghi nhận. Đây không phải kiểm tra hiện tại.</p><AccountFlags account={a}/><h3>{t("Agent hi\u1EC7n \u0111\u01B0\u1EE3c g\u1EAFn theo registry")}</h3>{a.assignedAgent ? <p>{a.assignedAgent.agentName} · <code>{a.assignedAgent.agentId}</code> · agent r{a.assignedAgent.agentRevision}</p> : <p>{t("Ch\u01B0a c\u00F3 binding hi\u1EC7n h\u00E0nh.")}</p>}<h3>{t("L\u1ECBch s\u1EED binding to\u00E0n \u1EE9ng d\u1EE5ng")}</h3>{d.history.length === 0 && <p>{t("Ch\u01B0a c\u00F3 l\u1ECBch s\u1EED binding.")}</p>}{d.history.map(b => <div key={b.bindingId}><p>{b.agentName} · <code>{b.agentId}</code></p><small>Binding: <code>{b.bindingId}</code></small><small>{new Date(b.startedAt).toISOString()} → {b.endedAt === null ? t("Ch\u01B0a ghi k\u1EBFt th\u00FAc") : new Date(b.endedAt).toISOString()}</small></div>)}{d.historyTruncated && <p>Chỉ hiển thị 10 binding gần nhất.</p>}<p>Không hiển thị profile, đường dẫn credential, token hoặc approval refs. Lịch sử không cấp quyền rebind/rotation.</p></section>; }
