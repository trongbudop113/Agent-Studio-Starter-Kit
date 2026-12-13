from pathlib import Path
import json,hashlib,re,datetime
base=Path('phase9/light-resolution');out=base/'results';q=json.loads((out/'qa-final/reproduction.json').read_text());assert q['status']=='PASS' and q['runtimeAndNodeTestsUnchanged'] and q['finalQualifiedSourcesVerified'] and q['dependenciesUnchanged'] and q['sourceUnchanged'] is False and len(q['qualificationAmendments'])==1;assert q['coverageAudit']['tests']==1116 and q['coverageAudit']['files']==134 and q['focused']['tests']==11
assert q['legacyGui']=={'modes':21,'checks':177}
for n,c in [('reports-desktop',13),('team-desktop',9),('resolution-desktop',9)]:assert q[n]['status']=='PASS' and q[n]['checks']==c
matrix=q['consumerMatrix'];assert matrix['status']=='PASS' and matrix['passed']==40 and matrix['notApplicable']==8 and q['pixelAudit']['status']=='PASS';assert q['lightNavigation']['status']=='PASS' and len(q['lightNavigation']['records'])==40
minimum=min(c['ratio'] for r in q['lightNavigation']['records'] for c in r['metrics']['contrasts']);time=next(c['durationSeconds'] for c in q['commands'] if c['name']=='check')
text=f'''# QA độc lập — UI xử lý từ chối và nền sáng ấm

Ngày 2026-12-12 (Asia/Saigon). Reviewer `/root/phase96_qa`. **PASS trong phạm vi local đã kiểm chứng.**

Owner yêu cầu tiếp tục hoàn thiện Phase9 và đổi dark baseline sang sáng ngà vàng nhẹ. Release BLOCKED; native/merge OFF. Không network/install/auth thật/sign/deploy/commit/merge. Parent9.5 checkpoint giữ nguyên.

## Kết quả cuối và cách tái hiện

| Nhóm | Kết quả |
|---|---|
| Build/helper C/typecheck | PASS |
| Full Node | 1.116/1.116,134tệp; exact2shards556+560; check command {time}s |
| QA riêng | 11/11 PASS, nằm trong1.116, không cộng lặp |
| Legacy GUI | 21modes/177checks PASS |
| Reports/Team/Resolution GUI | 13+9+9 PASS; tổng208 với legacy |
| AgentProgress light | 4targets,40applicablePASS/8source-unreachableN/A |
| PNG/tile | Independent decode/composition pixel audit PASS, không chỉ tin JSON producer |
| Warm navigation | 40shell/navigation/safe-error states,vi/en desktop/compact PASS; min sampled enabled leaf-text contrast {minimum:.3f}:1; không overflow |
| Provenance | {q['sourceFiles']}input đối chiếu final qualified mapping;491 giữ nguyên +1 GUIproducer amendment. Runtime/Node và {len(q['dependencies'])}dependencytrees giữ nguyên; original all-source-unchanged=false |

Runner: `python3 phase9/light-resolution/results/qa-run.py`, controlled HOME rỗng, Node24 đã có, không download. Fullcheck giữ concurrency4,90s/shard/180s tổng; GUI mỗi lượt giữ50s. Pinned installed dependencies được copy/đối chiếu, không cold npmci hoặc publisher-signature proof mới. Private source tại `{q['workspace']}`.

[Reproduction](results/qa-final/reproduction.json), [Node manifest](results/qa-final/check/test-manifest.json), [Node log](results/qa-final/check/tests.log), [focused](results/qa-final/focused.log), [legacy GUI](results/qa-final/electron/summary.json), [resolution GUI](results/qa-final/resolution-desktop/summary.json), [light matrix](results/qa-final/consumer-matrix/verification.json), [pixel audit](results/qa-final/consumer-matrix/pixel-audit.json), [40shell states](results/qa-final/light-navigation/summary.json).

## Các bất biến đã kiểm

QA LR01–11 kiểm canonical strict resolve wire/DTO, không nhận injected authority/target; exact latest rejection/hash/revision/delivery và current project grant; report pending tắt accept/resolve; schema29 không tự mở gate. Native cancel/duplicate/navigation, aborted signal/finalguard không commit stale. Same-ID ACK retry trả receipt durable, không thêm native confirmation, advance, readback hoặc launch; conflicting retry bị chặn.

Actual fake core/journal/UIservice thực hiện Developerreject→Analyst→reviewed Designer và source rework với cùng run/objective/workflow/Agent/counters/pins, packet mang lý do. Resolution thật qua renderer/preload/main schema30 đã kiểm trong9 GUI checks; source readback mới/report mới và QA-fail→Developer-fix→QA-pass vẫn đúng. Owner review riêng, merge không mở.

## Finding quan trọng và bằng chứng sửa

QA tái hiện3 reject của cùng offer rồi owner resolve: trước sửa, source được trả về nhưng fresh accept luôn HANDOFF_OWNER_REQUIRED, khiến source không thể admit. [Probe trước sửa](results/qa-three-rejection-probe.json). Root sửa để cả run-wide resolution3 hoặc same-offer rejection3 đều pause-owner, native dialog nêu đúng outcome. QA LR11 xác minh paused-owner/counters/receipt/no launch và không còn stranded work node.

Lượt pre-fix đạt1.115 Node nhưng bị dừng sau finding, không dùng chốt. Tôi xác định đúng runner/process descendants thuộc QA, dừng6process (exit143), giữ [stop metadata](results/qa-pre-fix-stop.json) và [pre-fix snapshot](results/qa-before-three-reject-fix/reproduction.json). Fresh final copy chỉ đổi đúng3qualifiedpaths: team-gates.ts,team-service.ts,QA testfile;30dependencytrees giữ nguyên. [Transition](results/qa-final-source-transition.json). Final1.116/208 chạy lại sau sửa core; matrix còn có amendment ICC được ghi riêng dưới đây. Không tăng cap hoặc loại ca.

DTO coherence được siết thêm khi review: required phải khớp latest.reject/hash; canResolve chỉ dành recipient work node và reportsReady; negative variants nằm trong QA LR04. Pre-freeze focused10/10 rồi budget-fixed11/11 và typecheck PASS được giữ riêng; không thay bằng full qualification.

## Finding pixel/ICC và provenance theo giai đoạn

Independent pixel audit đầu FAIL trên40tiles,682pixels khác tối đa1channel unit; alpha255 vàDPR1, geometry khớp. Ví dụ (156,128) office-history: retainedtile [165,181,187,255] và composed [164,181,187,255]. Tile PNG có iCCP276bytes, composedPNG không có profile. [Diagnostic](results/qa-pixel-diagnostic.log), [old matrix](results/qa-final/consumer-matrix-before-icc-normalization/pixel-diagnostic.json). Đây là representation/ICC normalization khi lấy nativebitmap trước PNG serialize, không phải CSS hoặc drift viewport.

Read-only probe decode retainedtilePNG→bitmap→compose→PNGdecode đạt exact40/40. Root đổi đúng producer `tests/consumer-matrix-desktop-smoke.mjs` để compose từ decoded retainedPNG, không đổi runtime, Node test, pixel assertion hoặc cap. QA copy đúng1path, giữ before/after và [amendment](results/qa-final/matrix-producer-amendment.json), rerun4targets matrix/strictpixel và40shell; kết quả40PNG/56tile exactPASS. Không dùng tolerance hoặc sửa ảnh cũ. [Failure reproduction nguyên vẹn](results/qa-final/reproduction-before-icc-normalization.json), [strict rerun](results/qa-final/pixel-audit-fixed.log).

`sourceHashes/sourceMetadata` trong reproduction giữ historical492baseline; `qualifiedSourceHashes/qualifiedSourceMetadata` áp đúng1amendment, kiểm repo/private hoàn toàn khớp. sourceUnchanged=false/originalAllSourceUnchanged=false; runtimeAndNodeTestsUnchanged=true/finalQualifiedSourcesVerified=true/dependenciesUnchanged=true. Node và208GUIbusiness không import/execute producer ảnh này, nên không lặp lại các lượt đã đủ proof; affected matrix/pixel/40shell đã chạy sau amendment. Auditor code được tái dùng nguyên từ mốc cũ và vẫn có static reviewerlabelphase93; executor/reviewer thực tế là `/root/phase96_qa` qua runner/report hiện tại, không sửa auditor chỉ để đổi nhãn.

## Visual và giới hạn

Tông sáng ấm dùng canvas ivory, surface/sidebar ấm, text tối và semantic status/focus dùng chung; không filter đảo màu. Masterv2 dùng lại acrossconsumers. Matrix thực tế kiểm Office/Registry AgentProgress state/interaction tại vi/en desktop/compact, geometry/contrast/keyboard/pending/lateidentity. Reports3consumers và Team/Resolution có regression riêng.

40navigation supplement dùng default22 chưa cấu hình projectHost, nên một số body hiển thị safe-readerror/empty/unavailable; chỉ chứng minh shell và các trạng thái đó. Không gọi chúng là mọi populated business branch. Đây không full WCAG/all17views/allOS hoặc chứng minh y khoa giảm mỏi mắt. Manual visual review được ghi riêng tại results/qa-visual-review.json.

Schema30 vẫn explicit configured host; default/managed không migrate. Host authority/readers/verifiers và native dialog không chứng minh signed owner, model comprehension hoặc OS/credential isolation. Còn managed migration/backup/rollback/runtime consistency/broader solo-recovery-custom flows và real provider/OS/supervisor/owner/Git/ký/notarization/release gates. Phase9 chưa tự đóng.

[Plan](QA-PLAN.md). Checkpoint audit ghi riêng tại [independent audit](results/independent-checkpoint-audit.json) sau khi root tạo candidate; không sửa sealed evidence. **Release BLOCKED; native/merge OFF.**
'''
(base/'QA-REPORT.md').write_text(text)
print('QA report written',hashlib.sha256((base/'QA-REPORT.md').read_bytes()).hexdigest())
