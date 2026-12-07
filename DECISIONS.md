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
