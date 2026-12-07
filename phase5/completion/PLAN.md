# Phase5 — Recovery và controlled E2E closure

Owner yêu cầu hoàn tất hai gap của review rồi independent QA; chỉ nếu đạt mới Phase6. Native/merge tắt, không provider/auth/model/command/network thật.

Schema17 immutable recovery entry/resume receipts. Built-in privileged XState recovery states cho work nodes, giữ original graph/version/node/counters; old non-recovery snapshot schema1 vẫn hợp lệ. Không nhận recovery như model/ordinary graph event. Enter chỉ từ admitted interrupted source đã epoch-fence/cleanup-confirmed, parent/source input/context/rules giữ đúng và root unknown effects đã reconcile; không quota/auth/cancel/failure reset.

Exact plan CAS và structured authoritative readback requirements/decisions/completed/pending/effectsHash + approval/supervisor/sideeffects/cleanup refs. Atomic entry+source consumption+revision+event; resume chỉ thoát recovery về cùng work node/counters, không auto execute. Execution mới qua explicit planning, current worker/rules/context/controls/sandbox support, source trust floor và root effect namespace không reset.

Đây là controlled workflow continuation sau interrupted-source reconciliation, không portable checkpoint artifact restore/native resume. Proof-source/context/readback được giữ; source execution không replay. Unknown effects cần operator reconciliation, không đổi thành success bằng receipt.

E2E fake actual core/handoff: default fullsuccess với exact-commit approval metadata nhưng noGit; development/QA thất bại3lần rồi ownerpause/no4thlaunch, reopen giữa stages; actualSIGKILL/fence/recovery/readback/resume/newexecution. NegativeQA races/SQLfault/trustfloor/ineligible source/old receipts/counters/snapshots. Independent isolated source4deps và checkpoint trước conditional Phase6; không suy thành wholeproduct/native/OS/approval authority PASS.
