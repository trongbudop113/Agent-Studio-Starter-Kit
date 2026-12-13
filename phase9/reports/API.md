# Report API — trusted main composition

`new SQLiteExecutionJournal(directory,{...approvedSchema28Options,reports:{authorize,verifyTest}})`
explicitly selects29; withoutreports existing28/default readers refuse29beforePRAGMA. No managed migration/IPC enabled.

- `reports.publish(request)` append execution version1..64; exactrequestId retry returns creationreceipt.
- `reports.get(projectId,executionId,version)` → immutable record/hash +currentEvidence.
- `reports.list(projectId,runId,after?)` → fullrecord pages, max20 and128KiB, limited/nextAfter.
- `reports.summary(projectId,runId)` → bounded compact source/history refs, criterioncoverage, missingreports,
  currentquality and separate recordedownerreview. Fullnarrative via get; limited output never readiness.

Request includes kind/scope/completed/pending/decisions/assumptions/risks/nextActions/roleOutput/tests.
See exported AgentReportRequest/ReportRoleDetails and reproducible tests/agent-reports-helpers.ts.
Actor/name/pins/sourceoutcome/criteria hostfacts cannot be supplied as requestfields.
RoleOutput reference associations are Agentclaims; exactbytes/hosttestattestation are separate columns.
N/A cannot be a report-only waiver because sourcehandoff policy does not support it yet.

`authorize(plan)` must bind actual caller/principal to allowed project, sourceAgent/execution and exacthash;
plan.actorId by itself is not authority. Current read/summary authorization must enforce project grant outside model.
`verifyTest` must inspect actual testartifact against metadata and current evidence-store policy; never execute
request.command or accept caller self-PASS as proof. Both synchronous callbacks; getter/Proxy/Promise results denied.
Stable verifierRef needed for replay/currentverification. Callback/SQL/OS owner remains trusted, not sandboxed here.

Historical record observedAt/cleanup/pending/checkpoints is asof publication, not current liveness.
Current evidence drift/unavailable blocks summary readiness; source-derived snapshot contradiction denied.
`QA_STEP_VERIFIED` means journalQAstep +currenthostcriteria/testfacts passed in this contract,
not independenthuman/realprovider/semantic/Git/OS certification. `OWNER_APPROVAL_RECORDED` is metadata only;
ownerReviewRecord carries proposal/artifact/commit hashes, no merge capability or signedowner identity.

Publishing reports never auto-dispatches/advances or changes permission/account/provider/level.
ReportUI and report-dependent control integration remain9.3B/9.4; native/merge OFF and release BLOCKED.
