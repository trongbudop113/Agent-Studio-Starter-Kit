# Main-owned team UI API

`StudioTeamService(journal, projectId, projectHost, teamHost?)`: `read`, `lookup`, `prepare`.
Host phải dùng cùng journal; cấp snapshot draft/approved per-role alternatives và port readback nhận packet không có
expectedReadback. Main/repository authority vẫn phải kiểm caller và resource; native confirmation không là signed owner.

Preload chỉ có `readTeam` / `writeTeam`, fixed `studio:team-read` / `studio:team-write`.
Request≤8192 bytes; exact schema/correlation, response≤262144 bytes. Không generic invoke hoặc renderer-selected project.

| Request | Fields ngoài requestId/kind | Tác dụng |
|---|---|---|
| read catalog | none | Main-approved fresh drafts/options; không raw facts/context text |
| read preview | draftId,draftHash,choices(roleId,optionId) | Context verified, selections/reasons/pins; không ghi |
| read handoff | runId | Current bounded artifact text/criteria/exact recipient và receipt status |
| write create | runId,draftId,draftHash,planHash,choices | Native-confirmed atomic fresh run +skill enrollment, no dispatch |
| write decide | runId,revision,deliveryHash,decision,reason | Native-confirmed reject hoặc main actual-recipient readback trước accept |

`lookup` kiểm durable marker/receipt với cùng payload canonical và current project grant, trước native dialog/readback.
Historical receipt không xác minh lại artifact hiện tại; admission sau đó luôn theo current backend gate.
`prepare.commit(signal,fresh)` revalidate sau confirmation/await và guard trong transaction; không coi abort là worker-stop proof.
Owner-null delivery không nhận qua Agent port. Không signed owner approval/merge hoặc model comprehension proof.
