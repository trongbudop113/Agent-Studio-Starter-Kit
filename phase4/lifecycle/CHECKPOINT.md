# Checkpoint — Phase4 lifecycle/context migration

Owner tiếp tụcPhase4, branch codex/phase-4-rule-engine; predecessor persistence/results/checkpoint.json giữ nguyên. Đọc PLAN/REPORT/QA-DESIGN/QA-REPORT và results/checkpoint.json.

Schema11 draft body+hash/approve-or-discard one-shot atomic decisions; optional archive withCAS, mandatoryfloor/noresurrection; activepins giữ nguyên. Exact migration planCAS/newrevision chỉrulehashes, giữledger/taskstate/workflow; durablepublicationbarrier yêu cầu fresh execution, noautoexecute/claimreset.

Final QA source-copy có verified installeddependency tree, không coldnpmci vì tempcache cũ không còn. Counts/hash/provenance/failure logs/checkpoint ghi bằng chứngthực. Native/OS/approvalauthority gates giữ nguyên; Phase4 đangtiếpdiễn, không Phase5.
