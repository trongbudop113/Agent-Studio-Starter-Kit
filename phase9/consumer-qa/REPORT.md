# Phase9.2D — Actual AgentProgress consumer QA

Ngày2026-12-09 (Asia/Saigon). **9.2D SCOPED_COMPLETE** sau independent D01–D08 PASS; release BLOCKED, native/merge OFF.
Tiếp tục Phase9 theo owner, kiểm phần visual/interaction/accessibility còn NOT_RUN của master đã inventory9.2C.

## Triển khai và phát hiện

Actual shared AgentProgressView được kiểm trong Office(with operations) và Registry(history only).
Main test-only service fault injection qua actual BrowserWindow/IPC/preload/renderer, actual seeded SQLite data.
Không test seam trong productIPC hoặc renderer-selected authority. Pending/unknown dùng controlled no-effect host,
không gọi provider thật. Xem [kế hoạch](PLAN.md), [findings](FINDINGS.md) và independent QA khi hoàn tất.

Đã sửa ba actualproduct defects: padding18/20 drift so master16, taskID bị cắt do white-space:nowrap,
keyboard slowrefresh mấtfocus vềBODY. Fix tại shared CSS/component, không sửa clone ở từngconsumer.
Actualnegative focus-not-stolen và late-Agent response kiểm không chuyển data/focus sai người.

## Ma trận và evidence

Existing dark theme; desktop1280x900/compact820x680 ×vi/en. Office6states loading/error/empty/history/pending/unknown;
Registry4states đầu, pending/unknown không áp dụng do existing source showOperations=false.
48logicalcells =40applicable +8N/A, không fake PASS hoặc production exception approval.

Mỗi applicablecell có screenshot, retained CSS-pixel-normalized nativeviewporttiles/hash, measuredstyle/geometry/contrast metadata và7sourcehashes.
Chụp ở đúng viewport, không captureBeyondViewport temporaryreflow; outputPNG compose nguyênpixel từ retainedtiles.
Auditvalidator reject missing/duplicate/extra targets/cells, N/A sai, failedruns, staleprovenance, thiếu interactionproof,
PNG/crop/hash/tile mismatch, overflow, missinglocale/theme, falsecontrast/Registryops/masterstyle drift.
Independent actualpixeldecode PASS:40composedPNGs khớp byte-for-byte với56retained CSS-pixel-normalized viewporttiles. PNG/nativeimage decode và contiguous slice coverage đều đạt; không proof trước maliciousproducer.

## Kiểm thử và giới hạn

Specialized matrix40applicable/8N/A và14independentnegative tests đã đạt trước freeze.
Root full1018/1018Node,124files494+524,aggregate107.575s;438source unchanged,build/helper/typecheck PASS. Fresh renderer/preload và21legacyGUI177 PASS. Rootactual4targetmatrix40/8 +source/PNG/geometry/tile audit PASS. Independent full1018/1018Node,14focusedwithinfull,21legacyGUI177 +new4targetmatrix40/8 vàpixel audit PASS;aggregate106.549s. 448source/config/driver/30installed dependency trees được đối chiếu SHA256/size/mode/link; original runtime/test/config không đổi. QA-only pixel-audit bootstrap amendment và initial timeout được giữ rõ tại QA-REPORT.md, không rerun heavy suite khi production source không đổi. Exact124files complete/disjoint2sequentialshards/concurrency4/cap90s mỗi shard/tổng180s; không skip/quarantine/nới caps. Dependency copy không cold npm ci hoặc publisher signature proof.
Giữ beforeFAIL và fixture corrections; focused14 nằm trong1018, không cộng hai lần.

Automated geometry/contrast/aria/focus checks và representative visual review chỉ scoped master/targets/state fixtures;
không full WCAG/screen reader/semantic UX certification, toàn17view modules, lighttheme/mobile hay mọi dataextreme.
Actual runtime consistency contract vẫn NOT_ENROLLED, không default/schema/native/managed enablement.
Không install/network/auth thật/sign/deploy/merge; provider/model readback/OS/owner/supervisor/release gates còn riêng.
Sau scopedQA này Phase9 còn9.3per-Agent/owner reportsUI và9.4whole-phase integration/E2E/remainingqualifications.

## Chốt và changed files

D01–D08 scoped PASS tại [QA độc lập](QA-REPORT.md); không blocker trong scope đã kiểm. [Checkpoint](results/checkpoint.json) nối parent9.2C/source/evidence hashes; historical checkpoints giữ nguyên. Final evidence results/developer-final/check/, developer-electron-final/, developer-matrix-focus-fixed/ và qa-isolated-final/. Representative visual review kết hợp automated40cell checks; không mọi UX outcome hoặc assistive technology certification.

Changed code so9.2C: shared master component refreshfocus vàsharedCSSpadding/wrap; evidencevalidator/declaration; actualElectronmatrixlauncher/test và14QAnegativecases. Exact7paths tại results/changed-code-files.txt. Plan/findings/QA/ADR027/status/changelog và provenance/checkpoint cập nhật. Không install/network/real auth/sign/deploy/merge.
