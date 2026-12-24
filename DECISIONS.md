# Decision register

| ID | Decision | Status |
|---|---|---|
| ADR-001 | Agent Studio; macOS-first Electron, React, TypeScript, Node, SQLite | Approved baseline |
| ADR-002 | Provider adapters; Codex first, Claude next, Gemini future | Approved baseline; feasibility pending |
| ADR-003 | Agent identity and memory independent of account/provider | Approved |
| ADR-004 | Dynamic roles and versioned workflows | Approved |
| ADR-005 | XState orchestration; Git worktrees | Approved baseline |
| ADR-006 | No mandatory API key where authorized subscription integration exists | Conditional on provider policy |
| ADR-007 | Human approval before merge and material decision changes | Approved |
| ADR-008 | Recovery uses portable context, not hidden reasoning | Approved |
New ADR: ID, date, context, options, decision, consequences, owner approval. Never silently overwrite approved decisions.

## ADR-009 — Phase 1 authorization and Claude deferral

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- Context: Phase 0 has qualified Codex runtime evidence and independently tested isolation/durable-checkpoint candidates. Claude technical verification and final combined QA remain incomplete.
- Owner instruction: “tôi chưa có tài khoản nên test lại sau. tiếp phase 1 nha”.
- Decision: Owner approves starting Phase 1 Provider SDK/core and explicitly defers Claude account testing. Preserve historical Phase 0 BLOCKED findings; this is permission to proceed with recorded exceptions, not a retroactive test PASS.
- Scope: typed provider contract, injected registry, fake adapter contract tests and durable execution core. Claude remains disabled; no Claude installation/account test/API billing is authorized or inferred. Codex production adapter enablement still requires verified policy and enforcement capabilities.
- Consequences: Phase 0 limitations stay tracked; no release, merge, deployment or Phase 2 permission follows from this approval. Independent QA is still required at milestones.
- Status: Owner-approved transition/scope; ADR-001–008 remain unchanged.

## ADR-010 — Phase 2 authorization

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- Owner instruction: “tiếp phase 2”, sau đề xuất account/role/agent registry, UUID ổn định, binding transactional/history và quota guard.
- Decision: bắt đầu E03 theo phase2/PLAN.md; owner chấp nhận chuyển gate từ kết quả Phase 1 đã báo cáo (91 tests và scoped independent QA PASS), không suy thành release approval.
- Scope: headless registry và managed execution integration; giữ Codex disabled mặc định, untrusted blocked và Claude deferred. Không sửa ADR-001–009 hoặc tự cấp Phase 3/merge/deploy.
- Status: Owner-approved transition; mọi hạn chế/evidence lịch sử giữ nguyên.

## ADR-011 — Claude/Gemini candidate và tiếp tục Phase 2 lifecycle

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- Owner yêu cầu bổ sung Claude/Gemini; sau clarification chọn “Hoàn thiện Phase 2: phục hồi stale auth operation và lifecycle”.
- Scope: adapter candidates qua CLI JSONL/documented protocol, tests fixture và stale-operation/lifecycle reconciliation; không Phase 3. Policy, binary/config/auth và identity thật vẫn là gate trước enablement.
- Không suy yêu cầu thành API billing, token collection, OAuth routing hoặc real-account tests/install chưa được cho phép; Claude account test vẫn chưa có. Provider thật default disabled và untrusted blocked.
- Giữ nguyên ADR-001–010 và evidence cũ; gate release/merge/deploy không đổi.

## ADR-012 — Phase 3 authorization

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- Owner instruction: “bắt đầu Phase 3”, sau Phase2 scoped closure173tests + independent QA.
- Decision: bắt đầu E04 memory/checkpoint/recovery headless, giữ context/agent/task độc lập account/provider; immutable version/hash, scope checks, durable checkpoint publication và recovery readback/reconciliation gates. Không automatic side-effect replay hoặc quota bypass.
- Không mở gate real provider/Claude/Gemini auth/isolation, không Phase4/rule engine/workflow/UI/release/merge/deploy. Những hạn chế/evidence Phase0–2 giữ nguyên.
- Status: Owner-approved phase transition; approved baseline ADR001–011 không đổi.

## ADR-013 — Conditional Phase 4 transition after headless Phase 3 QA

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- Owner yêu cầu giải quyết Phase3 rồi Phase4; sau giải thích native tokenizer/enforcement/account blockers, owner chọn “Đồng ý: giữ native tắt, chuyển sau khi QA headless đạt”.
- Decision: hoàn tất cross-provider portability và bounded backup memory adoption vào existing live journal, chốt independent headless QA rồi bắt đầu E05/rule engine Phase4. Native qualification là gate riêng trước enablement, không bị đổi thành PASS.
- Backup adoption giữ target ledger/claims/policy, chỉ approved memory trong scope hiện có; không full DB/account disaster restore, không credential import hay automatic execution. Physical purge không được cấp quyền từ transition này.
- Không approval real-provider/API/billing/auth mới, release/merge/deploy, Phase5/workflow/UI hoặc bỏ mandatory permission enforcement ngoài model. ADR001–012 và evidence cũ giữ nguyên.
- Status: owner-approved scope exception/conditional transition; phase switch chỉ sau headless QA PASS.

## ADR-014 — Phase 4 activation

- Date: 2026-11-28 (Asia/Ho_Chi_Minh).
- ADR013 condition satisfied: Phase3 developer và independent isolated clean-copy build/typecheck293testsPASS, checkpoint phase3/completion/results/checkpoint.json, QA headless scoped signoff.
- Decision: activate owner-authorized Phase4 E05 on codex/phase-4-rule-engine. First milestone pure immutable rule versions/effective preview/conflict/pinning, then persistence and execution integration; not whole Phase4 completion.
- Native remains disabled/qualification BLOCKED; no Phase5/workflow/UI/release/merge/deploy or new auth/API/billing scope. This records execution of existing owner approval, not independent approval by agent.

## ADR-015 — Conditional Phase 5 headless activation

- Date: 2026-11-29 (Asia/Ho_Chi_Minh).
- Owner instruction: “nếu done thì tiếp tục phase 5”, sau acceptance review Phase4 và G05 còn mở.
- Condition satisfied: G05 authoritative fresh-run memory/input binding đã implemented; developer và independent isolated build/typecheck400testsPASS, checkpoint phase4/context/results/checkpoint.json. E05 headless được chốt trong phạm vi đã kiểm chứng, không tuyên bố native/product qualification.
- Decision: thực hiện conditional owner instruction bằng E06 headless trên codex/phase-5-workflow. Mốc đầu pure immutable workflow graph/version validation; durable run orchestration sử dụng XState theo ADR005 ở mốc sau, không thay bằng custom executor.
- Scope carries forward native-disabled restrictions: G01 native mapping, G02 OS/process/credential isolation và G03 real approval authority còn gate trước enablement/feature tương ứng. Không native account/model/network test, API/billing, UI, positive Git merge, release/deploy hoặc Phase6 approval mới.
- Consequences: không đổi approved requirements/ADR001–014 hoặc rewrite evidence cũ; Phase5 foundation không được gọi workflow runtime/E2E/wholePhase5 PASS. Independent QA/checkpoint tiếp tục bắt buộc.

## ADR-016 — Conditional Phase 6 activation after headless Phase 5

- Date: 2026-11-29 (Asia/Ho_Chi_Minh).
- Owner instruction: “tiếp tục hoàn thiện 2 phần còn lại của Phase 5 rồi kiểm thử QA độc lập, đạt thì chuyển Phase 6, giữ native và merge tắt”.
- Condition satisfied: controlled core/handoff full-flow và three-QA-failure E2E, explicit interrupted-source recovery/readback/resume đã implemented; developer và independent isolated build/typecheck489testsPASS. Checkpoint phase5/completion/results/checkpoint.json chốt E06 headless, không native/product qualification.
- Decision: bắt đầu E07 Development Studio trên codex/phase-6-development-studio. Milestone đầu read-only project-bound main/renderer DTO/bridge contract và studio read service, sau đó Electron/React UI/project/Git tooling theo baseline; không thay Electron/React bằng framework khác hoặc gọi pure contract là desktop app hoàn chỉnh.
- Native, merge, real owner/OS/provider enablement giữ gate riêng/tắt; không Phase7/security-release, deployment, signing, credential hoặc API/billing scope mới. Workflow continuation không được gọi portable checkpoint/native restore proof.
- Status: ghi nhận thực hiện conditional owner instruction sau evidence, không approval độc lập do agent tự cấp. Independent QA/checkpoint bắt buộc mỗi milestone; ADR001–015 và historical evidence giữ nguyên.


## ADR-017 — Phân bổ ba yêu cầu mở rộng vào Phase 8

- Date: 2026-12-02 (Asia/Ho_Chi_Minh).
- Owner instruction: “Ba ý mở rộng skill/level riêng, dashboard phòng làm việc và làm riêng từng role … đưa vào phase 8 luôn”.
- Decision: đưa EXT-01, EXT-02, EXT-03 từ backlog mở rộng vào phạm vi **Phase 8**, sau Phase 7. E09 đại diện cho Phase 8; E08 vẫn là security/release của Phase 7.
- Scope: skill profile/version theo role và evaluation/progress của Agent; dashboard phòng làm việc gắn stable Agent ID và assignment; mode một role/Agent qua workflow được kiểm. Chi tiết tại phase8/PLAN.md và backlog/POST-PHASE-EXTENSIONS.md. Công thức level, bộ đánh giá và style đồ họa sẽ được review khi thiết kế.
- Authorization: owner đã duyệt phân bổ roadmap, chưa yêu cầu bắt đầu code Phase 8 trong lượt này. Phase 6 tiếp tục; mở Phase 7/8 tuân theo gate bằng chứng và owner approval. Không tự bật native/provider/merge, API billing, fine-tuning, auth hoặc deployment.
- Consequences: cập nhật roadmap/epics/sprint/stories và baseline tài liệu có ghi nhận thay đổi được owner cho phép; không sửa checkpoint/evidence lịch sử hoặc đánh dấu ba extension đã nghiệm thu. ADR001–016 và yêu cầu an toàn/độc lập provider/account/role/agent giữ nguyên.
- Status: Owner-approved roadmap allocation; implementation NOT STARTED.

## ADR-018 — Chốt Phase 6/E07 và kích hoạt Phase 7

- Date: 2026-12-04 (Asia/Ho_Chi_Minh).
- Owner instruction: “bây giờ hoàn thiện cho xong 1 phase 6 luôn rồi tiếp phase 7, tôi thấy bạn kéo dài quá”.
- Condition satisfied: acceptance matrix gốc E07 đã được QA độc lập chốt; final source351files/20copied dependency trees unchanged, default784/784tests và18mode148/148actual Electron PASS. Checkpoint COMPLETE phase6/completion/results/checkpoint.json SHA256 afb8bba4596fd140b325a542cbb218c012c71f48b8b71c2b03e0d174275c66f0. Không chỉ dùng các scoped milestone cũ để suy ra closing.
- Decision: thực hiện yêu cầu có điều kiện của owner bằng Phase7/E08 security, E2E và packaging trên codex/phase-7-security-release. Không đổi yêu cầu UI gốc; gate requirements edit/generic artifact verifier/universal cold-start tự thêm không dùng để kéo dài E07.
- Scope: audit boundary/threat model/dependencies/packaging readiness, local reversible hardening và kiểm chứng độc lập; phát hành thực tế vẫn cần mọi gate release đạt và owner approval riêng. Không tự cài package, dùng tài khoản thật, đọc token/private keys, signing/notarization/upload, deploy hoặc merge.
- Native/provider execution, actual owner/supervisor và OS/credential isolation giữ gate trước enablement theo ADR013–016; các giới hạn chưa verified không chuyển thành PASS. Phase8 vẫn planned theo ADR017.
- Requirements baseline change chỉ append ADR018 trong DECISIONS.md để ghi đúng authorization hiện có; không sửa các ADR/yêu cầu trước hoặc checkpoint Phase6. Không phải approval do agent tự cấp.

## ADR-019 — Owner chốt Phase 7 local và kích hoạt Phase 8

- Date: 2026-12-05 (Asia/Ho_Chi_Minh).
- Owner instruction: “Chốt Phase 7 ở phạm vi local đã kiểm chứng, để gate ký/notarization làm sau và bắt đầu Phase 8. Giữ release bị chặn, native và merge tắt.”
- Evidence baseline: phase7/managed-install/results/checkpoint.json SHA642044f0a05da79484b535b069a739805d431435a9f8ae9bc505df3da05968e1. Developer801Node/148Electron và managed9scenarios/18nestedruntime; independent801Node sau bounded exact retest/148Electron/Python4/managed10scenarios18nestedruntime. Original799/801FAIL và rootcause chưa xác định được giữ, không đổi thành first-pass PASS.
- Decision: Phase7/E08 COMPLETE_LOCAL_VERIFIED theo scope owner vừa duyệt; không tuyên bố production release, Developer ID/notarization, native/OS/provider/owner-supervisor qualification đạt. Signing/notarization và các gate trước release/enablement được hoãn, releaseBLOCKED, native/merge OFF.
- Activate Phase8/E09 trên nhánh codex/phase-8-agent-capabilities theo ADR017: role skills/version/progress, solo-role workflow, office dashboard và independent QA. Mốc đầu là immutable instruction-only skill catalog/role profile/pin foundation; permission vẫn do host/core hiện có enforce. Chưa chốt XP/level formula, evaluation benchmark hoặc style đồ họa; không tự fine-tune model, cài plugin/skill binary, gọi tài khoản thật, API billing hoặc bật provider.
- Authorization: quyết định scope/gate của owner, không approval do agent tự cấp. Không sửa ADR001–018 hoặc evidence/checkpoint cũ. Mỗi mốc Phase8 tiếp tục cần independent QA/checkpoint; persistence/execution/UI integration phải có bằng chứng riêng.

## ADR-020 — Phân bổ Phase 9 theo yêu cầu owner

- Date: 2026-12-07 (Asia/Ho_Chi_Minh).
- Owner instruction: thêm phase tiếp theo cho ba Agent tự trang bị skill theo role, cải thiện chuyển giao để giữ kết quả mong muốn xuyên suốt và báo cáo kết quả riêng từng Agent.
- Decision: thêm Phase 9/E10 sau Phase 8, gồm task-aware approved skill selection, evidence/criteria/readback handoff hai chiều, structured per-Agent reports và owner summary, integration/UI/E2E/QA độc lập. Chi tiết phase9/PLAN.md, acceptance P9-01–12.
- Authorization: owner đã yêu cầu bổ sung phạm vi roadmap; lượt này lập kế hoạch, chưa kích hoạt implementation Phase 9 hoặc đóng Phase 8. Không diễn giải yêu cầu thành cài skill/plugin bất kỳ, tăng permission, fine-tuning, bảo đảm tuyệt đối đầu ra AI hoặc mở native/merge/release.
- Consequences: tận dụng skill pin/evaluation và controlled handoff hiện có; bổ sung kiểm nội dung artifact và xác nhận tiếp nhận thay vì coi ref/hash hoặc provider completed là chất lượng đã đạt. Giữ độc lập Agent/role/provider/account và QA, bounded retries, pause quota/auth, owner review. Level policy vẫn chưa có ngưỡng mặc định.
- Status: Owner-requested roadmap allocation; PLANNED. ADR001–019, Phase 8 IN_PROGRESS và historical evidence/checkpoints giữ nguyên. Release BLOCKED, native/merge OFF.

## ADR-021 — Conditional Phase 8 closing và Phase 9 transition

- Date: 2026-12-07 (Asia/Ho_Chi_Minh).
- Owner instruction: “Tiếp tục hoàn thiện Phase 8 rồi kiểm thử QA độc lập, đạt thì chuyển sang Phase 9. Giữ release bị chặn, native và merge tắt.”
- Decision: hoàn thiện các acceptance EXT01–03 còn lại, chạy developer regression/actual Electron và independent clean-copy QA. Chỉ khi closure verdict đạt mới chốt Phase8 trong phạm vi local/dev đã kiểm chứng và kích hoạt Phase9/E10 theo ADR020. Không lấy scoped checkpoint cũ thay toàn-phase closure.
- Scope: skill/level/evaluation/history UI và project projections, solo operational IPC qua explicit main-owned host tới workflow/core/journal, recovery/handoff/role/permission/persistence integration, independent acceptance review. Default host unavailable, managed22/dev25 và native/provider/OS/supervisor/release gates giữ riêng; không production rollout hoặc tăng quyền.
- Authorization: owner-approved conditional transition, không phải approval do agent tự cấp. Condition/evidence được ghi riêng tại phase8/completion/REPORT.md và checkpoint khi đã đạt; ADR này tự nó không tuyên bố test PASS hoặc Phase8 COMPLETE.
- Consequences: preserve FAIL/timeout và historical checkpoints, ghi rõ môi trường và giới hạn bằng chứng. Không đổi requirements/level thresholds ngoài phạm vi đã duyệt, không cài plugin/dependency, auth thật, signing/notarization/upload/deploy/merge. Release BLOCKED; native/merge OFF xuyên suốt Phase9.

### ADR021 — Condition fulfilled

Independent reviewer `/root/phase8_closure_qa` chốt PASS: developer/independent916Node,21mode/177Electron; manual rollback và synthetic provider/account rebind giữ Agent/progress/pins PASS. Independent417source/30dependency trees và post-manual audit không đổi;12acceptance EXT01–03 được map tại phase8/completion/QA-REPORT.md. Phase8 COMPLETE_LOCAL_VERIFIED trong phạm vi controlled development; đủ điều kiện kích hoạt Phase9/E10 theo owner instruction, không phải approval do agent tự cấp. Chưa nghiệm thu implementation Phase9; các gate release/native/merge/managed25/real provider/OS/supervisor/benchmark giữ nguyên.

## ADR-022 — Designer on-demand và design consistency trong Phase9

- Date:2026-12-07 (Asia/Ho_Chi_Minh).
- Owner instruction: thêm Agent role design vào phase hiện tại, join team khi cần; đọc cấu trúc/system design và tài liệu/BA analysis để thiết kế màn hình; trang bị skill phù hợp; dùng master components và giữ đồng bộ xuyên suốt khi thêm feature/app.
- Decision: mở rộng Phase9/E10 bằng Designer on-demand, không thêm phase khác. Role/Agent/provider/account độc lập, BA là chức năng Analyst hiện có. Workflow cần thiết kế có Designer/design review trước Developer; backend-only task được skip có lý do. Active runs giữ version/pins, không tự chèn role hoặc dispatch.
- Scope: approved design skills, project/system-design/design-system context manifest; master/reference/import và design-to-code mapping; complete consumer impact/consistency matrix; baseline/versions/migration/rollback; Designer report/handoff/solo/UI/independent QA. Chi tiết phase9/DESIGNER.md, US18–20 và P9-13–22 bổ sung P9-01–12.
- Consequences: master update phải kiểm mọi consumer, app độc lập đã pin chỉ migrate qua approval; không bịa tự đồng bộ design-tool→code hoặc guarantee AI luôn đúng. Không tự thay style/business scope, đọc ngoài project grant, publish component/skill, cài plugin, tăng quyền hoặc đặt ngưỡng level.
- Authorization/status: owner-requested requirements extension; lượt này cập nhật spec/role prompt/roadmap, chưa tạo runtime Agent hoặc implementation/test PASS. Giữ historical checkpoints/evidence và Phase8 COMPLETE_LOCAL_VERIFIED; không retrofit chứng nhận Designer vào QA Phase8 cũ. Release BLOCKED/native+mergeOFF.

## ADR-023 — Phase9.1 task/role selection và verified context

- Date:2026-12-07 (Asia/Ho_Chi_Minh).
- Owner instruction: “Tiếp tục Phase 9.1: triển khai chọn skill theo task/role, bao gồm Designer và context project/system design, rồi kiểm thử QA độc lập. Giữ release bị chặn, native và merge tắt.”
- Decision: implement headless task-skill policy/facts selection với persistent exact-Agent enrollment và context trong execution admission; Designer policy yêu cầu project/system/design-system/requirements sources. Policy versioned/host-approved, deterministic fit/budget/permissions, evidence attributable cùng Agent/role/project/skill bundle; không policy/level threshold mặc định.
- Technical scope: explicit taskSkills schema26 opt-in trên skills/evaluation/solo25 foundation; append-only policies/runs/selections và sticky declaration trong skill_runs. Default/managed22/devsolo25 giữ nguyên, không auto-upgrade legacy enrollments. Context reader injected trusted main, opaque refs và bounded actual content/revisions/hash; compile trước inputHash, kiểm lại plan/admission sau awaits. Không filesystem/OS/provider qualification từ callback assertion.
- Authorization: owner yêu cầu implementation/QA9.1; lựa chọn kỹ thuật không thay approved requirements, không kích hoạt9.2 routing/design-review/consumer verifier/UI/report gates. Kết quả scoped milestone chỉ chốt sau independent final evidence tại phase9/selection/REPORT.md và QA-REPORT.md.
- Consequences: preserve old pins/checkpoints và mọi FAIL/bounds findings. Không cài skill/plugin/dependency, fine-tune, auth/network thật, managed26 rollout, sign/upload/deploy/release/merge. Release BLOCKED; native/merge OFF; wholePhase9 vẫn IN_PROGRESS.

### ADR023 — Scoped milestone evidence

9.1 headless SCOPED_COMPLETE: developer/independent938Node,21mode/177Electron legacy regression và5manual checks riêng PASS; independent423files/30dependency trees unchanged. S01–S08 mapped tại phase9/selection/QA-REPORT.md, checkpoint selection/results/checkpoint.json. Giữ first bounds finding/GUI FAIL và probe; firstgenericGUIFAIL rootcause chưa chứng minh dứt điểm. Không wholePhase9 completion, GUI26/managed26/native enablement hoặc9.2 implementation. ReleaseBLOCKED/native+mergeOFF.

## ADR-024 — Phase9.2A optional Designer routing

- Date:2026-12-08 (Asia/Ho_Chi_Minh).
- Owner instruction: “tiếp tục”, sau9.1 scoped closure và nêu bước9.2 Designer tham gia theo nhu cầu/handoff có kiểm chứng; carry forward releaseBLOCKED/native+mergeOFF.
- Decision: triển khai mốc9.2A headless routing trước: main-approved design-impact assessment/join-skip reason, exact Agent/role pins, fresh versioned graph có design review khi cần, atomic context/task-skill/route persistence và admission guards. Không suy mốc routing thành verified-content/readback handoff/consumer consistency9.2B đã đạt.
- Technical scope: explicit teamRoutes schema27 opt-in trên26; private transaction composition, reserved workflow marker và independent route verifier ở raw/private/global planning/admission. Default22/devsolo25/taskSkills26 không mở27 hoặc sửa active run. Design review sử dụng existing analysis/artifact-hash contract với nodeId design-review; không signed real-owner proof hoặc merge authority.
- Authorization/status: thực hiện yêu cầu tiếp tục roadmap hiện hành, không đổi approved business requirements hoặc mở scope native/network/install. Kết quả và independentQA/checkpoint tại phase9/routing/. WholePhase9IN_PROGRESS;9.2B/9.3/9.4 còn tiếp tục. Preserve failures/checkpoints cũ; không credentials/provider thật/sign/deploy/release/merge.

### ADR024 — Scoped evidence

Independent reviewer phase92_qa chốt9.2A headless R01–R08 PASS: developer/independent958Node và21mode/177Electron legacy regression;426frozen files/30dependency trees unchanged. Checkpoint phase9/routing/results/checkpoint.json, QA-REPORT.md. Không chốt whole9.2/Phase9;9.2B content/criteria/readback/consumer consistency còn gate, chưa GUI27/managed27/semantic classifier hoặc signed owner qualification. ReleaseBLOCKED/native+mergeOFF.

## ADR-025 — Phase9.2B verified handoff headless

- Date:2026-12-09 (Asia/Saigon).
- Owner instruction: tiếp tục Phase9 sau9.2A, cải thiện bàn giao giữ mục tiêu xuyên suốt; releaseBLOCKED/native+mergeOFF giữ nguyên.
- Decision: explicit schema28 opt-in trên routing27; versioned canonical criteria policy, actual bounded scoped artifact contents và host-verifier evidence, atomic offer/source finish/cursor, exact review bundle và actual-branch recipient, immutable structured readback accept/reject receipts; next input/admission bind accepted delivery sau await. Không adopt active legacy run hoặc tự dispatch/readback/merge.
- Authority: injected main reader/verifier/authorizer phải enforce project/actor/immutable version và restricted read-only session ngoài model. Contract attestation không tự chứng minh model đã hiểu, actual provider readback, semantic business truth hoặc signed owner identity. Hai-pass recheck/SQLite transaction không là atomic filesystem snapshot.
- Authorization/status: tiếp tục approved roadmap, không đổi business requirements. Mốc headless28 chỉ chốt sau frozen regression/independent H01–H08 và checkpoint tại phase9/handoff/. Master component/consumer consistency,9.3reports/UI và9.4whole-phase E2E còn tiếp tục; không chốt toàn9.2/Phase9.
- Consequences: default22/dev25/taskSkills26/routing27 không tự mở28; chưa managed28 rollout. Giữ lịch sử FAIL/fixes và checkpoints; không install/network/real auth/sign/deploy/release/merge. Release BLOCKED; native/merge OFF.

### ADR025 — Scoped evidence

Independent reviewer phase92b_qa chốt H01–H08 PASS. Developer/independent982Node và21mode/177Electron legacy regression PASS;431frozen files/30dependency trees giữ nguyên. Explicit headless schema28, host-attested artifact/criteria/readback contract; chưa model-session comprehension, master component consumer consistency, handoffUI28 hoặc managed28 enablement. Whole9.2/Phase9 IN_PROGRESS; releaseBLOCKED/native+mergeOFF. Evidence/parent-linked checkpoint tại phase9/handoff/. Không gọi structured host attestation là model đã đọc/hiểu; consumer consistency, actual restricted-session qualification và whole-phase acceptance còn gate riêng.

## ADR-026 — Phase9 master component/consumer consistency

- Date:2026-12-09 (Asia/Saigon).
- Owner instruction: tiếp tục Phase9, kiểm tính nhất quán master component và mọi màn hình sử dụng, QA độc lập; giữ releaseBLOCKED/native+mergeOFF.
- Decision: main-owned consistency contract/verifier, supported static build/QA TypeScript-AST inventory, complete direct/nested view consumers và exact matrix/pins/migration/rollback checks. Host approve exact sources/baseline/contracts và verify actual evidence ngoài model; không tự đổi style hoặc tăng quyền.
- Technical scope: opt-in exported Studio gate gắn freshly verified report với actual source handoff qua schema28 đã có; thêm canonical requirementsHash vào criterion callback, không schema/default change. Existing per-artifact/aggregate/context caps giữ nguyên; report quá lớn bị blocked, không truncate.
- Boundaries: static dependency không tự chứng minh every runtime branch/semantic clones/UX; actual SSR propagation/restore fixture không production rollout. Scanner là controlled build tool, không hostile-filesystem/OS boundary. Actual repo graph/mapping audit tách allstate visual matrix NOT_RUN/runtime NOT_ENROLLED. Không cài runtime compiler/dependency hoặc bật arbitrary project/framework qualification.
- Authorization/status: approved roadmap continuation; scoped milestone chỉ chốt sau independent C01–C08/clean-copy/checkpoint tại phase9/consistency/. Không closing whole9.2/Phase9 hoặc đổi approved requirements. Preserve9.2B checkpoint/historical failures, releaseBLOCKED/native+mergeOFF; không network/auth/sign/deploy/merge.

### ADR026 — Scoped evidence

Independent reviewer phase92c_qa chốt C01–C08 PASS trong phạm vi nêu tại phase9/consistency/QA-REPORT.md. Developer/independent1004Node và21mode/177Electron legacy regression PASS;440frozen source/config/driver files và30installed dependency trees giữ nguyên. Scope main-owned static inventory/consistency verifier +schema28 handoff; không allstate app visual certification, runtime consistency enrollment, model comprehension hoặc managed/native enablement. Release BLOCKED; native/merge OFF. Actual app static mapping graph PASS được tách fullvisualmatrixNOT_RUN/runtimeNOT_ENROLLED. Không closing whole9.2/Phase9; current report/parent-linked checkpoint tại phase9/consistency/.

## ADR-027 — Actual master consumer state QA

- Date:2026-12-09 (Asia/Saigon).
- Owner instruction: “tiếp tục” sau9.2C, kiểm phần actual visual/interaction/accessibility còn NOT_RUN; releaseBLOCKED/native+mergeOFF giữ nguyên.
- Decision: kiểm AgentProgressView tại cả hai actual consumers bằng real Electron/IPC/preload, main-only synthetic fault injection; dark theme vi/en và desktop/compact hiện có,40applicablecells/8source-unreachableN/A. Không mở visual baseline/theme/viewport mới hoặc coi N/A là runtime exception approval.
- Product fixes: khôi phục16px sharedpadding qua selector, cho long taskID wrap, giữ keyboardrefreshfocus khi control tạm disabled nhưng không giành focus sau usernavigation. Đây là fixes phù hợp approved reuse/accessibility requirements, không business scope/style redesign.
- Evidence: actual viewport screenshots/tiles, measured geometry/textoverflow/tokens/contrast, keyboard/status/late-Agent/duplicateoperation fences, strict evidence validation và independentpixeldecode. Không screenshots giả lập bằng model, không full WCAG/semantic UX hoặc mọi17views certification.
- Scope/status: chỉ chốt scoped9.2D sau independentD01–D08/frozenNode/21legacyGUI/newmatrix/checkpoint tại phase9/consumer-qa/. Runtime consistency enrollment/readback/provider/OS/managed/supervisor/owner/release gates giữ riêng; không closing wholePhase9. Không install/network/auth/sign/deploy/merge; preserve9.2C/history.

### ADR027 — Scoped evidence

Independent reviewer phase92d_qa chốt D01–D08 scoped PASS, checkpoint tại phase9/consumer-qa/. Developer/independent1018Node và21legacy Electron modes/177checks PASS; actual AgentProgress consumer matrix4targets/40applicablePASS/8source-N/A, independent40PNG+56retainedtile pixel audit PASS. 448source/config/driver files/30installed dependency trees đã đối chiếu hash; runtime/tests không đổi. Scope Office/Registry master tại darkvi/en desktop/compact; không toàn17views/fullWCAG/provider/model/runtimeconsistency hoặc managed enablement. Release BLOCKED; native/merge OFF. Synthetic service fault outcomes không là workflow/provider truth; no full WCAG/all17views claim, runtime consistency contract vẫn NOT_ENROLLED. WholePhase9 còn reportUI/integration và realqualification gates riêng.

## ADR-028 — Phase9.3A durable Agent reports và owner summary

- Date:2026-12-10 (Asia/Saigon).
- Owner instruction: “tiếp theo” sau9.2D; tiếp tục9.3 per-Agent reports/owner summary, giữ releaseBLOCKED/native+mergeOFF.
- Decision: explicit reports schema29 opt-in requiring28, immutable perexecutionversions/currentauthorizedread/pagination; source/pins/criteria/handoffhost-derived, Agenttypedrole/narrative claims và verifiedtestfacts tách rõ. Commands là metadata, no execution. Terminal-only failure/quota/cancel/auth không fakePASS/N/A.
- Summary: bounded compacthistory/missing/limited flags, currentQAquality riêng recordedownerreview/artifact/commit; extraFAIL/unknown/currentdrift blockreadiness. Không signedhuman/Gitverification hoặc merge authority. Report không tự dispatch/advance hoặc thay currentworkflow gate;9.3BUI/9.4integration còn riêng.
- Boundaries: trustedmain authorize/reader/verifier enforce actor/project/immutableevidence ngoài model; schema29 không tự mở cho default22/dev25/28/managed. 64KiBstored/128KiBreadresponse, requestCAS/replay/stricttext/snapshot/SQLguards. N/A report-only unsupported failclosed.
- Status: chỉ scoped9.3A closing sau independentR01–08/frozenregression/checkpoint phase9/reports/. Không closingwhole9.3/Phase9, preserve9.2D/history; khônginstall/network/realaccount/sign/deploy/merge. ReleaseBLOCKED/native+mergeOFF.

### ADR028 — Scoped evidence

Independent reviewer phase93_qa chốt R01–R08 backendPASS. Developer/independent1042Node và21legacyGUI/177checks PASS; independent inheritedmaster regression4targets/40applicablePASS/8source-N/A và40PNG/56retainedtile pixel audit PASS. 453qualified source/config/driver files/30installed dependency trees đã đối chiếu hash; backend/Node tests không đổi, testproducer amendment được ghi riêng. Backend opt-in29 only; reportUI29/managed migration/control integration chưa mở. Release BLOCKED; native/merge OFF. FailedOfficequalification/diagnostics/lateauthgrantfix preserved, finalsourcefreshfullqualification done. Reports không tự điều khiển workflow hoặc thay signedowner/native/OS/provider authority;9.3BUI/9.4integration/gates còn riêng. Checkpoint phase9/reports/results/checkpoint.json nối immutable9.2D.

## ADR-029 — Read-only reports UI, project-bound host composition

- Date:2026-12-11 (Asia/Saigon); owner “tiếp tục” sau9.3A.
- Decision: fixedreadchannel/preload/service, actualworker Agentindex và exactrun/Agent/hash/version detail; one sharedreportmaster inTask/Registry/Office. Source claims/publicationhostfacts/currentverification/ownerrecord tách rõ; labels i18n, loading/error/empty/unavailable/stale/lateidentity keyboard gates.
- Boundaries: currentprojectHostgrant +repositoryauthority; no write/publish/command execution/approval or pathreader fromrenderer. No new schema migration/managed rollout/default22/dev25 enablement. WholePhase9/P9-01–22 integration còn9.4.
- Evidence: Developer và QA độc lập đều đạt 1.059 kiểm thử Node (128 tệp, hai nhóm 540 + 519), 177 kiểm tra GUI cũ và 13 kiểm tra GUI báo cáo. QA bổ sung ảnh thực tế của ba màn hình và hồi quy AgentProgress: 4 mục tiêu, 40 PASS/8 không áp dụng theo source, 40 PNG/56 ảnh tile khớp pixel. 468 tệp nguồn/cấu hình/công cụ và 30 cây dependency đã giữ nguyên hash/size/mode/link trong lượt kiểm chứng cuối. Báo cáo chỉ mở trên host cấu hình schema 29 rõ ràng; default22/dev25/managed chưa tự nâng. Release BLOCKED; native/merge OFF. Finalfresh qualification allsource/deps unchanged TRUE sauCSS/focusfixes; earlierstaged5GUItestexpectationupdates vàFAIL giữ trong archive. No coldinstall/provider/OS/signedowner/Git claims. [Report](phase9/report-ui/REPORT.md), [independentQA](phase9/report-ui/QA-REPORT.md).

## ADR-030 — Main-owned skill selection và recipient-readback UI

- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu Phase9.4 UI chọnskill/nhận-từchối handoff/backend/E2E/QA, tiếp tục giữ releaseBLOCKED/native+mergeOFF.
- Decision: renderer chỉ chọn approved per-role options; preview actual policy/context, native-confirm atomic fresh run pins. Handoff accept phải qua main readOnly recipient port (không answer key), reject chỉ ghi/chặn admission. Owner review riêng, không tự dispatch/reroute hoặc approve merge.
- Persistence: không DDL/schema mới; optional readbackSession metadata; historical create/decision receipt lookup kiểm immutable links, không renew current authority/artifact verification. Canonical request và transaction guard sau callbacks.
- Evidence: Developer và QA độc lập đều đạt 1.084 kiểm thử Node (130 tệp; 538+546), 177 kiểm tra GUI cũ, 13 kiểm tra báo cáo và 9 kiểm tra UI team. QA bổ sung 5 nhóm trạng thái đọc, 3 consumer Reports, 4 mục tiêu AgentProgress/40 PASS/8 source-N/A và pixel audit 40 PNG/56 tile. 484 input và 30 cây dependency được đối chiếu; staged amendment chỉ đổi một producer chờ GUI, không đổi runtime/Node tests. Release BLOCKED; native/merge OFF. GUI-only readiness amendment có provenance trước/sau; original allsource unchanged=false, runtime/Node unchanged=true. [Report](phase9/team-ui/REPORT.md), [QA](phase9/team-ui/QA-REPORT.md).
- Remaining: wholePhase9 P9-01–22 closing/owner resolution/report-dependent controls, managed rollout/runtime enrollment và realprovider/OS/supervisor/owner/Git/release gates. Không claim comprehension hoặc readOnly enforcement từ boolean/session metadata.

## ADR-031 — Rejected-handoff correction và mandatory reports

- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu xử lý sau reject, báo cáo bắt buộc trước workflow tiếp tục và QA độc lập.
- Decision: opt-in schema30, atomic fresh route enrollment; exact owner-authorized receipt/revision resolution về source/Analyst theo pinned graph, run-wide3attempt owner pause, counters giữ nguyên; context mang reason/audit. Không auto dispatch/newrun/account rotation hoặc sửa requirements.
- Progression: archive offer/finish trước report để không circular; review/accept/plan/admit kiểm latest reports toàn completed history và current evidence/cleanup/pending. Report FAIL chỉ dùng declared correction; hash history làm readback/input cũ vô hiệu. Final authority/guard drift rollback; receipt durable/idempotent.
- Evidence: Developer và QA độc lập đạt 1.104 kiểm thử Node/132 tệp (565+539), gồm 3 ca developer và 17 ca QA mới; hồi quy GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team. Gate mới chỉ mở ở schema30 qua cấu hình main; default/managed chưa bật. Release BLOCKED; native/merge OFF. Initial independent timeout/clock discrepancy giữ nguyên, final exact-input retry PASS dưới unchangedcaps; không khẳng định root cause. [Report](phase9/team-gates/REPORT.md), [QA](phase9/team-gates/QA-REPORT.md).
- Boundaries: main/operator API, UI canAccept affordance/resolution controls còn tiếp; default/managed không tự mở30 hoặc adopt legacy run. WholePhase9 IN_PROGRESS; inherited real provider/model/OS/signedowner/Git/release gates còn riêng.


## ADR-032 — Owner-approved warm light theme và resolution UI

- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu tiếp tục hoàn thiện và chuyển sang tông sáng ám vàng nhẹ. Đây là explicit approval thay dark baseline.
- Decision: shared semantic CSS tokens, ivory surfaces/dark warm text/focus/status; giữ layout và pixel identity, update mastersv2/current light matrix, giữ historical dark evidence. BrowserWindow cùng canvas trước render.
- Resolution UI: strict kindresolve trên channels hiện có, exact rejection/delivery/revision +current project/document authority +native confirmation; không renderer approvalRef/target. Main transaction/ACK recovery kế thừa9.5; canAccept/report/resolution flags đúng, không tự dispatch.
- Evidence: Developer và QA độc lập đạt 1.116 Node/134 tệp (556+560), gồm 1 ca developer và 11 ca QA mới trong tổng; GUI mỗi bên đạt 177 legacy + 13 Reports + 9 Team + 9 schema30 resolution = 208 checks. QA bổ sung light consumer matrix và 40 trạng thái shell/navigation. Release BLOCKED; native/merge OFF. QA runtime/Node/deps unchanged, oneGUIproducer ICC amendment có provenance/finalqualifiedmapping; lightmatrix/pixel và40nav/safe-error palette checks chỉ phạm vi khai báo, không full WCAG/all-state/health outcome. [Report](phase9/light-resolution/REPORT.md), [QA](phase9/light-resolution/QA-REPORT.md).
- Boundaries: UI resolution chỉ configured schema30; default/managed chưa mở. WholePhase9 IN_PROGRESS; inherited runtime/provider/OS/signedowner/Git/signing/release gates còn riêng. Không install/network/auth thật/sign/deploy/commit/merge.


## ADR-033 — Flutter specialization và source bundle context

- Date:2026-12-12 (Asia/Saigon). Owner yêu cầu QC/Dev mobile, optionalBE/DB và source reuse/nhiều source; trả lời ưu tiên Flutter.
- Decision: builtin versioned instruction catalog/profile theo stable roleIDs, atomic merge upgrades/preserve old refs và taskpolicy mới giữ budget/mandatory/quyền. Không autoinstall/enroll, đánh giá hoặc tăng level.
- Source: opt-in31 trên30, versioned registered sources/root identity/grants/filehashes/feature mappings; oneactive implementation perrun, others readonly. BE/DB targettask riêng, không unionwrite hoặc targetmutation active run. Namespace source-bundle aggregateproject-structure giữ4kinds/16KiB, reauthorize/reread ở preview/admission; path/identity/goal drift failclosed. Reader/main/sandbox ngoài model vẫn phải enforce quyền và immutable/redacted snapshots.
- Evidence: Developer và QA độc lập đạt 1.131 Node/136 tệp (568+563), gồm 3 ca developer và 12 ca QA mới trong tổng; hồi quy GUI mỗi bên đạt 21 mode/177 checks. 493 input và 30 dependency trees đối chiếu hash/size/mode/link, không đổi sau freeze. Release BLOCKED; native/merge OFF. [Report](phase9/mobile-sources/REPORT.md), [QA](phase9/mobile-sources/QA-REPORT.md). Root/QA fakecore integration, no realFlutter/emulator/device/productionDB execution.
- Boundaries: mainAPI/persistence/context only; UI importer/source thật, managed31/realOS/provider/device/benchmark và wholePhase9 gates còn riêng. Flutter/Dart onPATH, chưa gọi/cài SDK. Không productiondata, networkclone/sign/deploy/commit/merge.


## ADR-034 — UI snapshots nhiều source và exact bundle task pins

- Date:2026-12-12 (Asia/Saigon). Owner tiếp tục Flutter Dev/QC, optional BE/DB và nhiều source sau backend9.7.
- Decision: main-approved registered snapshot catalog, fixed source IPC/conditional preload, required/source subset preview và OS confirmation; owner project cố định làm active implementation target, các root khác readonly trong run đó. Không raw renderer paths/grants hoặc union write authority.
- Persistence: optional UI marker trong immutable schema31 body; owner/requestID idempotency, historical receipt tách current grants/admission. Source/draft/project/document drift sau confirmation/final callback rollback. Không schema32/default enablement.
- Team: optional exact id/version/hash bundle, main kiểm owner/goal rồi pin project-structure cho run mới, revalidate khi admission. Giữ unavailable selection và khóa preview/create, chỉ fallback khi user chọn rõ; không mutate run cũ/tự launch.
- Evidence: Developer và QA độc lập lượt cuối đạt 1.148 Node/138 tệp (582+566), gồm 2 ca developer và 15 ca QA mới trong tổng; GUI mỗi bên đạt 25 mode/218 checks (177 legacy +10 Source +9 Team +13 Reports +9 Resolution). 506 qualified input và 30 dependency trees độc lập đối chiếu hash/size/mode/link, không đổi sau freeze cuối. Giữ log các lần lỗi và exact-input retry dưới cùng caps, không kết luận nguyên nhân timeout/clock discrepancy. Release BLOCKED; native/merge OFF. [Report](phase9/source-ui/REPORT.md), [QA](phase9/source-ui/QA-REPORT.md).
- Boundaries: UI configured host/approved snapshots; real-source gateway/composition và Flutter/device/API/DB/benchmark, managed31, inherited provider/OS/supervisor/owner/Git/signing/release gates còn riêng. Không install/real auth/network clone/sign/deploy/commit/merge.


## ADR-035 — Main selected-file source gateway

- Date:2026-12-12 (Asia/Saigon). Owner tiếp tục hoàn thiện sau9.8, giữ release bị chặn/native+merge tắt.
- Decision: explicit project/ref/path/revision/hash và file-consent tuple, consentRevision riêng; không project-registration-only authority, scan/copy/clone hoặc automatic repin. Native descriptor helper riêng, outside every approvedroot, pinned hostmanifest/platform/hash và bounded transport; registered identity/permission/links/type/size/time/named-binding checks trước+sau.
- Main: strict UTF8/text/hash, current file/project/helper revalidation và second read sau callback cuối; no raw diagnostic output. Factory nối existing schema31 SourceService/Team/admission và historicalACK, không raw source cache/schema32/default enablement.
- Recovery: QA SG12 tìm revoke file-consent trongconfirmation trả FAILED/unknown dùno commit; fixed stable gateway denial→STALE. Source-controls masterv2 thêm explicitdefault-context action khi reference read lỗi, không autoselection/fallback hoặc launch.
- Evidence: Developer và QA độc lập đạt 1.167 Node/140 tệp (587+580), gồm 2 ca developer và 17 ca QA mới trong tổng; mỗi bên đạt 26 mode Electron/229 checks (177 legacy +10 Source +11 real-file Source +9 Team +13 Reports +9 Resolution). 514 qualified inputs/30 dependency trees không đổi; hai derived helper được ghi manifest/hash/size/mode và kiểm lại sau GUI. Release BLOCKED; native/merge OFF. [Report](phase9/source-gateway/REPORT.md), [QA](phase9/source-gateway/QA-REPORT.md). Logs initialtest/helper/assertion mistakes và runtimefinding được giữ nguyên; final qualified source/dependency không đổi.
- Boundaries: generated disk fixtures +fake providers, không real-user source/Flutter SDK/device/API/DB/benchmark hoặc OS sandbox proof. Mainfilepicker/managed31/real actor/provider/supervisor/owner/Git/signing/release gates còn riêng; secret heuristic không chứng nhận redaction đầy đủ. Không install/real auth/sign/deploy/commit/merge.


## ADR-036 — Hoàn thiện Phase9 local và bàn giao acceptance

- Date:2026-12-13 (Asia/Saigon), kết quả kiểm thử2026-12-12. Owner yêu cầu cho xong, xác nhận chưa có project Flutter test. Không chia thêm mốc triển khai; giữ real qualification NOT_RUN và release/native/merge gates.
- Import: literal goal/component/reference list, native registered folder/file selection +scope consent, transient capture/draft→existingpreview/nativepublish. No renderer paths/dummyhash/scan/clone/auto repin; broker singleflight, exact unknownACK retry. Optional bundle31 archive metadata/consent/goal/selection hash hỗ trợ reopen; no rawcache/schema32/default rollout. Source-mode main thật tách state, không autoprovision fakeaccounts/policies/teamhost. Rootregistration effect riêng được xác nhận và ghi rõ.
- Designer solo: atomic optin26+ createWithTask binds policy/facts/skillselection, exactAgent/role/designsources; private composed transaction, finalguard/context recheck và rollback. Legacy25/UI tương thích; không claim legacySoloUI đã tự dùng taskawarepolicy. Recovery giữ oldpins và explicitreadback, không auto dispatch.
- QA fixes: reproduced legacy-first solo enrollment gap và importer doublepicker; fixed với unchangedassertion evidence. Fileformat text ARB/plist/xcconfig/pbxproj hỗ trợ, knowncredential/signing/binary deny. Unownedancestor linkcount không là sourceauthority; identity/mode/uid/pathbindings giữ, ownedroot/fileguards không nới.
- Evidence: Developer và QA độc lập đạt 1.193 Node/143 tệp (603+590), gồm 2 ca importer mới và24ca QA import/Designer closing trong tổng; mỗi bên đạt27mode Electron/237checks (177legacy +8Import +10Source +11real-file Source +9Team +13Reports +9Resolution). 525input được đối chiếu qua hai qualification stages;30dependency trees/2derivedhelpers và backend/Node-test sources không đổi. OverallsourceUnchanged=false vì4UI-only amendments, cóbefore/after,49Node liên quan ở developer và40Node ở QA +6GUI/60checks kiểm lại trên currentUI; original fullNode/27GUI proof giữ nguyên. Concurrency4,90s/shard/180s tổng, GUI50s/mode giữ nguyên; không skip/cancel/TODO. Release BLOCKED; native provider execution/merge OFF. [Report](phase9/completion/REPORT.md), [QA](phase9/completion/QA-REPORT.md), [coverage](phase9/completion/COVERAGE-MAP.md). 22criteria localcontractaudit và currentmaster/controlledpropagation evidence được giữ riêng khỏi real/model/OS claims.
- Status: LOCAL_QA_COMPLETE_PENDING_OWNER_REVIEW theo yêu cầu review kết quả tại Phase9 PLAN. Không Phase10/ownerapproved/production ready. Owner chưa cấp actualFlutterproject; managed31/realprovider/OS/supervisor/owner/Git/signing gates vẫn riêng. Không install/SDK/licenseaccept/real auth/networkclone/sign/deploy/commit/merge.


## ADR-037 — Owner-approved Phase9 local closure và Git delivery

- Date:2026-12-13 (Asia/Saigon). Owner explicitly duyệt kết quả local, đóng Phase9 và yêu cầu commit/push code.
- Status: COMPLETE_LOCAL_VERIFIED_OWNER_APPROVED, supersedes pending review trong completion/ADR036. Giữ completion checkpoint3285247 và audit0381468 cùng historical proof bất biến; tạo closure record mới, không sửa evidence đã seal.
- Scope: local/configured-host QA đã bàn giao, gồm staged4UI amendments có provenance. Không realFlutter/provider/OS/managed/production certification; owner chưa có Flutter project, realSDK/device/API/DB NOT_RUN.
- Git: commit source/tests/docs/redacted evidence trên codex/phase-9-team-quality, push origin cùng nhánh; exclude transient browser/GPU state và repeated scratch CLI output. Không merge main/deploy/release hoặc truy cập/log token.
- Gates: release BLOCKED; native provider execution OFF; merge OFF. Không Phase10. [Closure](phase9/closing/REPORT.md).


## ADR-038 — Owner kích hoạt Phase10 UI cấu hình đội

- Date:2026-12-13 (Asia/Saigon). Owner: “Bắt đầu Phase 10: hoàn thiện UI cấu hình đội Agent, nối project, role, skill, policy và tài khoản rồi kiểm thử QA độc lập.”
- Decision: UI warm VI/EN, project-scoped composition từ existing approved registry/policies; native-confirmed versioned metadata save với CAS/idempotency, fixed IPC/document fences. Store SQLite riêng không migrate execution journal; config không credential/auth/permission/binding authority.
- Integration: saved config giới hạn existing main-approved task drafts theo exact Agent/role/account/policy/task-skill selection và pin config revision/hash vào fresh context; thiếu TeamUiHost/context/readback vẫn UNAVAILABLE. Không fabricate ready accounts, tự approve skill/policy, rotate account hoặc biến UI thành host authority.
- Plan: [Phase10](phase10/PLAN.md). Independent QA/checkpoint trước scoped sign-off. Đây là owner-authorized implementation; không suy tất cả hạng mục đề xuất Phase10 hoặc production qualification được duyệt.
- Gates: releaseBLOCKED/nativeOFF/mergeOFF; không realauth/install/billing/sign/deploy/managed rollout/merge. Giữ nguyên ADR001–037 và immutable Phase9 evidence; không tự chuyển phase tiếp theo.


## ADR-039 — Owner yêu cầu bản .app local Phase10, branding và Applications

- Date:2026-12-13 (Asia/Saigon). Owner: “Đóng gói bản .app local chứa Phase 10 để tôi mở trong Applications. tạo icon, và tên ứng dụng”.
- Decision: Agent Studio0.10.0/macOSarm64, vector iconA+4nodes theo warm baseline; optional local packaging variant, dedicated data/profile, standalone ASAR/fuse/current-source/SBOM verification và local adhoc theo quyền đã duyệt. Không thay main/IPC/admission, không packaged-dev flag hoặc fakehost/accounts.
- Delivery: QA độc lập trước/sau copy vào /Applications/Agent Studio.app, exact inventory/signature và exclusive no-overwrite rename. Existing private candidate root guards giữ nguyên; system destination chỉ được installer scoped riêng xử lý. Không đọc/migrate userdata cũ hoặc tự launch session mặc định; QA chỉ private fixtures.
- Release BLOCKED/nativeOFF/mergeOFF. Adhoc không DeveloperID/notarization; không install dependencies/login/APIbilling/Keychain/upload/release/merge. Cài local được owner yêu cầu, không suy thành phát hành hoặc wholePhase10 close. Reports/checkpoint tại phase10/local-app/; Phase9 và Phase10 UI evidence cũ giữ nguyên.

## ADR-040 — Phase 10 cá nhân trên máy của owner

Owner yêu cầu sử dụng thực tế, cài lại và hướng dẫn, tự đăng nhập và chọn thư mục sau. Bản 0.10.2 thêm đăng ký một thư mục qua hộp thoại, quản lý Role/Agent, liên kết thủ công và giao việc văn bản qua Codex CLI riêng. Chỉ bật trong bản cá nhân mở mặc định, tách khỏi luồng đội theo policy và cờ native của workflow cũ. Cho phép từng lượt có xác nhận, không dùng fixture, không cấp quyền sửa dự án, đổi tài khoản tự động hoặc phát hành. Cấu hình managed bindings bắt buộc trong journal cá nhân. Kiểm tra theo [Codex App Server](https://developers.openai.com/codex/app-server/), [Codex auth](https://developers.openai.com/codex/auth/) và [quy định Claude](https://code.claude.com/docs/en/legal-and-compliance). [Hướng dẫn](phase10/personal/README.md) và [phạm vi QA](phase10/personal/QA-REPORT.md).
