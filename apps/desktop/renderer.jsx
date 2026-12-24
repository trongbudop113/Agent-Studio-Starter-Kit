import {LiveView} from './live-view.jsx';
import {TeamConfigurationView} from './team-configuration-view.jsx';
import {TeamCreateView} from './team-view.jsx';
import {OfficeView} from './office-view.jsx';
import {SoloTaskCreateView} from './solo-task-create-view.jsx';
import { t, setLocale } from './i18n.mjs';
import { DashboardView, LogsView, SettingsView, RecoveryDialog } from './completion-views.jsx';
import { WorkflowEditorView } from './workflow-editor-view.jsx';
import { RulesView } from './rules-view.jsx';
import { AccountsView } from './accounts-view.jsx';
import { RegistryView } from './registry-view.jsx';
import { ReviewControlView } from './review-control-view.jsx';
import { OperatorView } from './operator-view.jsx';
import { EvidenceView } from './evidence-view.jsx';
import { TaskCreateView } from './task-create-view.jsx';
import { TaskDefinitionView } from './task-definition-view.jsx';
import { GitDiffView } from './git-diff-view.jsx';
import { GitReviewView } from './git-review-view.jsx';
import { ProjectView } from './project-view.jsx';
import { TaskView } from './task-view.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
const statusNames = { start: t("Kh\u1EDFi \u0111\u1EA7u"), work: t("C\u00F4ng vi\u1EC7c"), approval: t("Ch\u1EDD ph\u00EA duy\u1EC7t"), pause: t("T\u1EA1m d\u1EEBng"), done: t("Ho\u00E0n t\u1EA5t"), recovering: t("\u0110ang ph\u1EE5c h\u1ED3i") };
function App() {
    const [page, setPage] = useState(window.personal?"live":"workflow");
    const [locale, setLocaleState] = useState("vi"), [recoveryRun, setRecoveryRun] = useState(null);
    function changeLocale(value) { setLocale(value); document.documentElement.lang = value; setLocaleState(value); }
    const [state, setState] = useState({ loading: true, rows: [], error: false, control: null, operator: null, evidence: null, detail: null, project: null, catalog: null, definition: null, gitReview: null, diff: null, diffLoading: false, diffError: false });
    const [registration, setRegistration] = useState({ busy: false, message: null });
    const serial = useRef(0), generation = useRef(0), selected = useRef(null), diffGeneration = useRef(0);
    async function read(runId = selected.current) {
        selected.current = runId;
        diffGeneration.current++;
        const epoch = ++generation.current;
        setState(s => ({ ...s, loading: true, error: false, control: null, operator: null, evidence: null, detail: null, catalog: null, definition: null, rows: [], gitReview: null, diff: null, diffLoading: false, diffError: false }));
        const request = body => window.agentStudio.read({ requestId: 'ui-' + (++serial.current), ...body });
        const current = () => epoch === generation.current;
        const fail = () => {
            if (current())
                setState(s => ({ ...s, loading: false, error: true, control: null, operator: null, evidence: null, detail: null, rows: [], gitReview: null, diff: null, diffLoading: false, diffError: false }));
        };
        try {
            const project = await request({ kind: 'project' });
            if (!current())
                return;
            if (!project.ok) {
                setState(s => ({ ...s, project: null }));
                fail();
                return;
            }
            setState(s => ({ ...s, project: project.data }));
            if (project.data.registration === 'unavailable') {
                fail();
                return;
            }
            let catalog = null;
            if (project.data.registration === 'registered') {
                const response = await request({ kind: 'task-catalog' });
                if (!current())
                    return;
                if (response.ok)
                    catalog = response.data;
            }
            const list = await request({ kind: 'workflows', limit: 100 });
            if (!current())
                return;
            if (!list.ok) {
                fail();
                return;
            }
            let control = null, operator = null, evidence = null, detail = null, definition = null, gitReview = null, rows = list.data;
            if (runId) {
                const task = await request({ kind: 'task', runId });
                if (!current())
                    return;
                if (!task.ok) {
                    fail();
                    return;
                }
                detail = task.data;
                const recorded = await request({ kind: 'task-evidence', runId });
                if (!current())
                    return;
                if (!recorded.ok || recorded.data.revision !== detail.workflow.revision || recorded.data.taskId !== detail.taskId) {
                    fail();
                    return;
                }
                evidence = recorded.data;
                const action = await request({ kind: 'task-operator', runId });
                if (!current())
                    return;
                if (!action.ok || action.data.revision !== detail.workflow.revision || action.data.taskId !== detail.taskId) {
                    fail();
                    return;
                }
                operator = action.data;
                const readiness = await request({ kind: 'task-control', runId });
                if (!current())
                    return;
                if (!readiness.ok || readiness.data.revision !== detail.workflow.revision || readiness.data.taskId !== detail.taskId) {
                    fail();
                    return;
                }
                control = readiness.data;
                if (project.data.registration === 'registered') {
                    const result = await request({ kind: 'task-definition', runId });
                    if (!current())
                        return;
                    if (!result.ok) {
                        fail();
                        return;
                    }
                    definition = result.data;
                    if (!definition && window.agentStudio.readSolo) {
                        const solo = await window.agentStudio.readSolo({requestId:crypto.randomUUID(),kind:'task',runId});
                        if (!current()) return;
                        if (!solo.ok) { fail(); return; }
                        definition = solo.data;
                    }
                    if (definition && (definition.taskId !== detail.taskId || definition.agentId !== detail.agentId || definition.workflowId !== detail.workflow.workflowId || definition.version !== detail.workflow.version)) {
                        fail();
                        return;
                    }
                }
                const git = await request({ kind: 'git-review', runId });
                if (!current())
                    return;
                if (!git.ok) {
                    fail();
                    return;
                }
                const proposal = detail.review?.purpose === 'merge' ? detail.review : null;
                if (git.data.proposalHash !== (proposal?.proposalHash ?? null) || git.data.commitHash !== (proposal?.commitHash ?? null)) {
                    fail();
                    return;
                }
                gitReview = git.data;
                rows = rows.map(row => row.runId === runId ? detail.workflow : row);
            }
            setState(s => ({ ...s, loading: false, error: false, rows, detail, gitReview, catalog, definition, evidence, operator, control }));
        }
        catch {
            fail();
        }
    }
    async function openDiff(path) {
        const epoch = generation.current, sequence = ++diffGeneration.current, review = state.gitReview, runId = selected.current;
        setState(s => ({ ...s, diff: null, diffLoading: true, diffError: false }));
        try {
            const response = await window.agentStudio.read({ requestId: 'ui-' + (++serial.current), kind: 'git-diff', runId, path });
            if (epoch !== generation.current || sequence !== diffGeneration.current)
                return;
            if (!response.ok || response.data.commitHash !== review?.commitHash || response.data.proposalHash !== review?.proposalHash || response.data.status === 'text' && response.data.baseCommit !== review?.baseCommit) {
                setState(s => ({ ...s, diff: null, diffLoading: false, diffError: true }));
                return;
            }
            setState(s => ({ ...s, diff: response.data, diffLoading: false, diffError: false }));
        }
        catch {
            if (epoch === generation.current && sequence === diffGeneration.current)
                setState(s => ({ ...s, diff: null, diffLoading: false, diffError: true }));
        }
    }
    async function registerProject(name) {
        if (registration.busy)
            return;
        setRegistration({ busy: true, message: null });
        const messages = { CANCELLED: 'Đã hủy đăng ký.', BUSY: 'Một yêu cầu đăng ký đang mở.', UNAVAILABLE: 'Project không thể đăng ký mới.', STALE: 'Yêu cầu đã hết hiệu lực. Hãy làm mới và thử lại.', INVALID_REQUEST: 'Tên project không hợp lệ.', REGISTRATION_FAILED: 'Không thể đăng ký. Kiểm tra phạm vi được cấp quyền và thư mục đã chọn.' };
        try {
            const result = await window.agentStudio.registerProject({ requestId: 'register-' + (++serial.current), name });
            setRegistration({ busy: false, message: result.ok ? 'Đã lưu đăng ký project.' : messages[result.code] ?? messages.REGISTRATION_FAILED });
            await read();
        }
        catch {
            setRegistration({ busy: false, message: messages.REGISTRATION_FAILED });
            await read();
        }
    }
    useEffect(() => { read(null); }, []);
    return <div className="shell"><aside><div className="brand"><span className="mark">A</span> Agent Studio</div><p className="eyebrow">DEVELOPMENT STUDIO</p><label>{t('Language')}<select className="language-choice" value={locale} onChange={e => changeLocale(e.target.value)}><option value="vi">Tiếng Việt</option><option value="en">English</option></select></label>{window.personal&&<button className={'nav '+(page==='live'?'active':'')} onClick={()=>setPage('live')}>Giao việc trực tiếp</button>}{[['dashboard' , 'Dashboard'], ['projects', 'Projects'], ['tasks', 'Tasks'], ['workflows', 'Workflows'], ['logs', 'Logs'], ['settings', 'Settings']].map(([key, label]) => <button key={key} aria-current={page === key ? 'page' : undefined} className={'nav nav-' + key + (page === key ? ' active' : '')} onClick={() => { setPage(key); if (key === 'projects')
        read(null);
    else if (key === 'tasks')
        read(); }}>{t(label)}</button>)}<button aria-current={page === "workflow" ? "page" : undefined} className={"nav " + (page === "workflow" ? "active" : "")} onClick={() => { setPage("workflow"); read(); }}>{t("Workflow / Task")}</button><button aria-current={page === "agents" ? "page" : undefined} className={"nav nav-agents " + (page === "agents" ? "active" : "")} onClick={() => setPage("agents")}>{t("Agents")}</button><button aria-current={page === "accounts" ? "page" : undefined} className={"nav nav-accounts " + (page === "accounts" ? "active" : "")} onClick={() => setPage("accounts")}>{t("Accounts")}</button><button aria-current={page === "rules" ? "page" : undefined} className={"nav nav-rules " + (page === "rules" ? "active" : "")} onClick={() => setPage("rules")}>{t("Rules")}</button><button aria-current={page === "roles" ? "page" : undefined} className={"nav nav-roles " + (page === "roles" ? "active" : "")} onClick={() => setPage("roles")}>{t("Roles")}</button><button aria-current={page === "team-config" ? "page" : undefined} className={"nav nav-team-config " + (page === "team-config" ? "active" : "")} onClick={() => setPage("team-config")}>{t("Cấu hình đội Agent")}</button><div className="sidebar-note">{window.personal?"Phase 10 · Agent Studio":"Phase 6 · Development Studio"}<p>Dữ liệu từ journal của project đã cấu hình.</p></div></aside><main>{page==='live'?<LiveView go={key=>{setPage(key);read();}}/>:page === "workflow"  || page === "tasks" ? <><header><div><p className="eyebrow">{t("KH\u00D4NG GIAN L\u00C0M VI\u1EC6C")}</p><h1>{t(page === "tasks" ? "Tasks" : "Workflow")}</h1><p>Theo dõi trạng thái đã lưu và điểm dừng của từng lượt chạy.</p></div><button disabled={state.loading} onClick={() => read()}>{t("L\u00E0m m\u1EDBi")}</button></header>
  <div className="gates"><span>Native <b>{t("T\u1EAFt")}</b></span><span>Merge <b>{t("T\u1EAFt")}</b></span><span className="readonly">{t("Kh\u00F4ng t\u1EF1 ch\u1EA1y workflow")}</span></div>
  <ProjectView onRefresh={() => read()} project={state.project} loading={state.loading} error={t(state.error)} onRegister={registerProject} registering={registration.busy} registrationMessage={registration.message}/>
  {state.project?.registration === 'registered' && window.agentStudio.readTeam && <TeamCreateView onCreated={runId=>read(runId)}/>}
  {state.project?.registration === 'registered' && <TaskCreateView catalog={state.catalog} disabled={state.loading || registration.busy} onCreated={runId => read(runId)}/>}
  {state.project?.registration === 'registered' && window.agentStudio.readSolo && <SoloTaskCreateView disabled={state.loading || registration.busy} onCreated={runId => read(runId)}/>}
  <section aria-label={t("Danh s\u00E1ch workflow")}><div className="section-heading"><h2>{t("L\u01B0\u1EE3t ch\u1EA1y \u0111\u00E3 l\u01B0u")}</h2><span>{t("T\u1ED1i \u0111a 100 l\u01B0\u1EE3t")}</span></div><div role="status" aria-live="polite">{state.loading && <p className="notice">{t("\u0110ang \u0111\u1ECDc journal\u2026")}</p>}{state.error && <p className="notice error">{t("Kh\u00F4ng th\u1EC3 \u0111\u1ECDc d\u1EEF li\u1EC7u. H\u00E3y th\u1EED l\u00E0m m\u1EDBi.")}</p>}{!state.loading && !state.error && state.rows.length === 0 && <div className="empty"><div className="empty-icon">◇</div><h3>{t("Ch\u01B0a c\u00F3 l\u01B0\u1EE3t ch\u1EA1y")}</h3><p>Workflow của project sẽ xuất hiện ở đây khi journal có dữ liệu.</p></div>}</div>
   {!state.error && state.rows.length > 0 && <table><thead><tr><th>{t("L\u01B0\u1EE3t ch\u1EA1y / Workflow")}</th><th>{t("Tr\u1EA1ng th\u00E1i \u0111\u00E3 l\u01B0u")}</th><th>{t("Node")}</th><th>{t("QA th\u1EA5t b\u1EA1i")}</th></tr></thead><tbody>{state.rows.map(row => <tr key={row.runId}><td><button className="run" disabled={state.loading} onClick={() => read(row.runId)}>{row.runId}</button><small>{row.workflowId} · v{row.version}</small></td><td><span className={'status ' + row.status}>{t(statusNames[row.status])}</span></td><td><code>{row.nodeId}</code></td><td>{row.qaFailures} / 3</td></tr>)}</tbody></table>}
  </section>
  {state.detail && !state.loading && !state.error && <><button className="open-recovery-dialog" onClick={() => setRecoveryRun(selected.current)}>{t("Recovery details")}</button><TaskDefinitionView definition={state.definition}/><TaskView task={state.detail}/><EvidenceView evidence={state.evidence}/></>}
  {!state.loading && !state.error && state.detail && <ReviewControlView key={selected.current + ":" + state.detail.workflow.revision} task={state.detail} control={state.control} onRefresh={() => read()}/>}
  <OperatorView key={selected.current ?? 'none'} view={!state.loading && !state.error ? state.operator : null} disabled={state.loading} onRefresh={() => read()}/>
  {state.detail && !state.loading && !state.error && <><GitReviewView review={state.gitReview} onOpenDiff={openDiff} diffLoading={state.diffLoading}/><GitDiffView diff={state.diff} loading={state.diffLoading} error={state.diffError}/></>}
  <footer>Trạng thái lưu không biểu thị tiến độ hoặc tình trạng hoạt động hiện tại. Không tự chạy hoặc merge. Quyết định phân tích chỉ qua quyền main đã cấu hình; recovery chỉ preview. Đối soát reservation cần host supervisor.</footer>
 </> : page === "dashboard" ? (window.agentStudio.readOffice ? <OfficeView onTask={runId=>{setPage('tasks');read(runId);}}/> : <DashboardView onTasks={() => { setPage('tasks'); read(); }}/>) : page === "projects" ? <div className="completion-view projects-page"><header><h1>{t('Projects')}</h1><button disabled={state.loading} onClick={() => read(null)}>{t('Refresh')}</button></header><ProjectView onRefresh={() => read(null)} project={state.project} loading={state.loading} error={t(state.error)} onRegister={registerProject} registering={registration.busy} registrationMessage={registration.message}/></div> : page === "workflows" ? <WorkflowEditorView /> : page === "logs" ? <LogsView /> : page === "settings" ? <SettingsView locale={locale} onLocale={changeLocale}/> : page === "team-config" ? <TeamConfigurationView /> : page === "accounts" ? <AccountsView /> : page === "rules" ? <RulesView /> : <RegistryView key={page} page={page}/>}</main>{recoveryRun && <RecoveryDialog runId={recoveryRun} onClose={() => setRecoveryRun(null)}/>}</div>;
}
createRoot(document.getElementById('root')).render(<App />);
