# Phase 3 — Trusted readback và token-budget admission

Tiếp ADR012 theo owner “tiếp tục”. Không Phase4/real provider enablement.

1. Trusted injected token counter phải match provider/model/counter version và hash đúng toàn prompt; count cả readback prompt và continuation, reserve output + configured hidden overhead. Thiếu/mismatch/unknown counter hoặc overflow chặn, không dùng byte estimate giả token count.
2. Trusted readback-only driver nhận pinned context/schema, deadline/abort; strict structured response khớp requirements/decisions/completed/pending/context. Không expose hidden reasoning/tool execution; cleanup phải được driver xác nhận trước claim.
3. Recheck checkpoint/context/source execution/binding qua mọi async boundary. Durable proof lưu metadata allowlist trong cùng one-shot claim transaction, journal admission pin binding/provider/input hash để không đổi account/prompt sau chuẩn bị.
4. Không claim hoặc launch continuation nếu count/readback/cleanup thất bại; không retry/rotation hoặc tự bật model/API. Token count/driver là integration contracts, actual native backend chưa được enable; tests dùng deterministic synthetic callbacks.
5. Independent QA, fake provider/core/journal integration, deadlines/mutations/stale claims/backup regression, clean install và checkpoint. Không đóng toàn Phase3 hoặc chuyển Phase4 từ mốc này.
