# Logical database schema
SQLite, foreign_keys=ON, WAL, transactional migrations. UUID primary keys unless noted. Timestamps UTC.
| Table | Key fields |
|---|---|
| providers | id, adapter_key unique, capabilities_json |
| accounts | id, provider_id FK, profile_ref, status, display_label |
| roles | id, name, archived_at |
| agents | id, role_id FK, name, status |
| account_bindings | id, agent_id FK, account_id FK, started_at, ended_at |
| projects | id, root_path, name |
| tasks | id, project_id FK, assigned_agent_id FK, status, revision |
| executions | id, task_id FK, agent_id FK, binding_id FK, lease_epoch, status |
| events | id, execution_id FK, sequence, type, payload_json; unique(execution_id,sequence) |
| rules | id, scope_type, scope_id, name |
| rule_versions | id, rule_id FK, version, content, hash |
| workflow_versions | id, workflow_id, version, graph_json |
| workflow_runs | id, workflow_version_id FK, task_id FK, state_json |
| memories | id, agent_id FK, project_id FK, task_id nullable, kind, artifact_ref, revision |
| checkpoints | id, execution_id FK, sequence, manifest_ref, checksum, status |
| decisions | id, project_id FK, task_id nullable, content, approval_status, revision |
| approvals | id, task_id FK, artifact_hash, decision, actor, timestamp |
| audit | id, actor, action, target, redacted_payload, timestamp |
Partial unique index for one active binding per agent. Preserve historical bindings. Scope memories by project and agent; validate cross-project access. No tokens in database. Final SQL migrations and deletion/retention policy require review.
