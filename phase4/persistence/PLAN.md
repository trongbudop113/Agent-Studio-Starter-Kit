# Phase4 persistence và execution admission

Owner yêu cầu tiếpPhase4. Baseline309; branch codex/phase-4-rule-engine. Không Phase5/nativeenable.

SQLite schema10: immutable approved rule versions, optimistic publish expectedversion, stable rule identity/scope/kind/key; mandatory typed permissions không weaken/clear. Sticky managed rules_required khi publish đầu tiên. Authoritative preview derive current live role, scope/project/task/workflow checks; workflow ID là trusted selection chưa graph Phase5, pin với memory hoặc firstadmittedtask.

Admission snapshot RuleAdmission trước await, current authoritative latest rules recompute trong BEGIN IMMEDIATE, missing/stalepin/conflict block trướclease; atomic immutable execution_rules snapshot, adapter nhậnfrozen rules. Native candidates unsupported/rejectdirectrules; opt-in fake chỉsynthetic support, capability contract không OSproof.

Activeexecutions giữoldpin; newexecutions phải previewmới. Checkpoint/save/recovery so rule hashes/workflow với execution pin/context; approved migration không auto. Independent negative QA/isolatedoffline reproduction/checkpoint, no realauth/model/network/account/API, no repo instructions overwrite hoặc merge/deploy.
