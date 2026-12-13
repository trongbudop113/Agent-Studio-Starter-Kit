# QA độc lập — Phase9.1 task/role skill selection

Ngày2026-12-07 (Asia/Ho_Chi_Minh). Reviewer `/root/phase91_qa`. **Verdict: PASS — scoped headless9.1 trong môi trường kiểm soát.** Không blocker chốt các acceptance S01–S08 dưới đây. Whole Phase9 vẫn IN_PROGRESS; release BLOCKED, native/merge OFF.

Không nghiệm thu GUI/schema26 rollout, automatic Designer routing/design review, master component propagation/consumer verifier, report UI hoặc verified-content handoff9.2. Project/system/design context là bounded actual text từ injected trusted-main reader; không là generic filesystem reader, OS sandbox, semantic truth hoặc proof model hiểu/tuân thủ tài liệu. Agent/provider/account/role độc lập; không tài khoản thật, cài đặt, mạng, signing/upload/deploy/merge trong QA này.

## Phương pháp và provenance

Đọc độc lập PLAN/Designer contract và code selector/repository/journal hooks. Reviewer chỉ sửa `tests/qa-task-skills.test.ts` và tạo scripts/evidence QA ngoài runtime source; không sửa production implementation.15adversarial tests được tác giả implementation đưa vào full suite; chúng không được cộng thêm ngoài938.

Final harness tại `results/qa-isolated-final/run.py` tạo fresh temporary workspace, copy423source/config/driver/manual-bounds files và30installed dependency trees, dựng lại workspace package links và build từ source. Tất cả source có SHA256/size/mode, regular-file/no-symlink checks; dependency bytes/mode/link/version được đối chiếu cả root/copy trước/sau. Installed dependencies được copy, **không cold npm ci, independent download hoặc publisher-signature qualification mới**.

Stage chạy tuần tự trong HOME/TMPDIR/PATH kiểm soát: default check →15focused →manual bounds2 →fresh browser/preload build →21actual Electron modes. Sau đó copy/verify script manual evaluation provenance, chạy3checks rồi kiểm lại source/dependencies. Không chồng Node/GUI, retry/quarantine/skip hoặc thay production caps.

Default runner dùng2shard tuần tự theo sorted file index chẵn/lẻ, concurrency4 và cap90s mỗi shard; tổng ngân sách test180s như Phase8 closing, không phải overall90s cũ. Outer harness240s cho Node stages/360s cho GUI. Manifest đối chiếu chính xác117test files, union đầy đủ và disjoint, mỗi file đúng một lần; fail/timeout làm overall FAIL.

## Kết quả cuối

| Check | Expected | Actual / evidence |
|---|---|---|
| Build/native helper/typecheck | Exit0 và helper source/binary manifest đúng | PASS; `results/qa-isolated-final/check/{build,git-reader-build,typecheck}.log`, helper-after-check.manifest.json |
| Full regression | Toàn bộ938case, không fail/cancel/skip/TODO | PASS938/938; shard491+447,48.219s+46.197s, aggregate94.416s; check/summary.json, test-manifest.json và per-shard logs |
| Independent adversarial |15cases đạt | PASS15/15; focused-skills.log; đã nằm trong938 |
| Bounded persistence manual | Reject oversize trước persist | PASS2/2; bounds.json: policy272668JSONbytes không publish/storedRows0; control source49152rawbytes không enroll/taskRuns0/skillRuns0 |
| Fresh desktop renderer/preload | Build exit0, không privileged renderer import | PASS; build-desktop.log |
| Actual Electron legacy regression |21modes và177checks đạt | PASS21/177; electron/summary.json, từng mode summary/runtime logs |
| Supplemental evidence scope | Matching bundle được nhận, wrong Agent/project bị chặn | PASS3/3; evidence-scope.json, evidence-scope-command.json/log; không cộng vào938 |
| Post-manual integrity | Source/dependencies và supplemental script giữ nguyên | PASS423frozen files/30trees; final-audit.json, reproduction.json/sourceMetadata; manual script SHA trước/sau/root/copy trùng |

Node v24.22.3, darwin/arm64; Electron45.6.1 của fixture. Đã inspect trực tiếp actual PNG `electron/agent-progress/agent-progress.png` và `electron/office/office-compact-en.png`: panel/keyboard focus đọc được, compact layout không tràn ngang, recorded-vs-live và native/mergeOFF rõ. Các ảnh này chỉ là regression giao diện schema22/25 đã có; **không phải GUI điều khiển selector/context26 hoặc Designer screen design mới**.

## Acceptance S01–S08

| ID | Independent assessment / evidence | Verdict |
|---|---|---|
| S01 | Root integration chạy actual Fake core đúng Analyst/Designer/Developer/QA, subset UI khác backend; pure deterministic selection/reversed candidate order; mandatory/budget và actual workflow/rule permission ceiling kiểm ở root tests và QA-TS12 | PASS scoped |
| S02 | QA-TS01 kiểm raw content hashes ở pure selector và approval-record wrapper hashes ở repository. QA-TS11 publish profile/policy mới, narrow subset rồi rollback bằng phiên bản mới; old planned/executed pins/instructions và reopen giữ nguyên | PASS |
| S03 | Root actual input chứa project/system và Designer design-system source; thiếu baseline, stale revision/cross-project denied. QA-TS04/07/14 kiểm Proxy/getter/sparse/authority extras/oversize/default deny, getter reads0; manual bounds kiểm JSON escaping không tạo unreadable row | PASS contract scope |
| S04 | Context+selection được compile trước inputHash; root async capability-await đổi context làm provideropens0. QA-TS05 mất nguồn sau reservation chặn core, không execution/fallback | PASS |
| S05 | QA-TS09 exact Agent không bị thay bằng same-role peer. QA-TS02 rehashed empty header,03 mất toàn task rows,13 rehashed approval/selection và15 missing/false/null/empty/Proxy/getter/wrong declaration verifier đều BLOCKED; marker trong immutable skill enrollment ngăn legacy fallback | PASS |
| S06 | QA-TS08 dùng actual graded completed result và exact evaluated skill bundle; wrong skill/role denied. Manual evidence-scope3 kiểm same Agent/role/project accepted, same-role other Agent và foreign project đều TASK_SKILL_EVIDENCE_SCOPE/không partial enrollment. Unmeasured/reference-unverified không thành measured; không suy causal improvement hoặc default level thresholds | PASS |
| S07 | Root SQL fault rollback cả skill/task records, immutable rows, exact reopen, missing reader và old readers byte-identical refusal. QA-TS06/10/14 kiểm async callbacks, no-op schema trigger/managed22 preflight/default authority; manual bounds zero rows trước reject | PASS |
| S08 | Independent fresh-copy full938 +focused15within +manual2/3separate +freshbuild21GUI177, exact117-file coverage và post-manual423source/30deps integrity | PASS |

P9-01/02 và selection/context portions P9-14/15 được chứng minh trong scope trên. Không suy ra toàn bộ P9-13–22 đã đạt: role routing on-demand, design review, consumer graph/consistency/propagation, solo task-aware adoption/transfer và UI/report còn các mốc9.2–9.3. Task tags/source kinds là facts do trusted main duyệt; selector không tự phân tích ngôn ngữ tự nhiên hay tự chứng nhận semantics của source.

## Findings, sửa lỗi và lịch sử FAIL giữ nguyên

**Review phát hiện và kiểm fix:** header inspect từng có thể trả empty selection không kiểm đủ; marker task-aware cần tồn tại ngoài task rows để không rơi legacy khi metadata mất; pure selector cần raw content hash riêng với wrapper approval hash; private verifier phải có structured kind/declaration binding, không chỉ callback tồn tại. QA cuối kiểm corruption/rehash/sticky/private callback variants, không gọi SQL/hash là security boundary chống arbitrary database/host owner.

**Actual bounded-persistence finding sau first full938 PASS:** script `results/qa-bounds.mjs` tái hiện policy272668bytes được publish nhưng không thể đọc lại, và source raw49152bytes qua bounds nhưng JSON escaping tạo row unreadable sau enrollment. Before-fix JSON/log giữ nguyên; fix cap canonical policy65536bytes và computed row196608bytes trước approval/write, không nới parser/raw limits. Final manual2 trong copy xác nhận reject đúng errors/zero persisted rows. First full trước fix không dùng thay qualification source sau fix.

**Focused fixture corrections:** initial9/10fail ở QA-TS01 vì test dùng wrapper hashes cho pure raw inputs sau API tách hai lớp hash; sửa dùng content hashes, đồng thời giữ repository forged-wrapper assertions. Lượt kế10/11fail do test rollback truyền output `hash` vào strict profile input; bỏ output-only field trong fixture, không nới validator. Initial/retest/final focused logs đều giữ tại results/.

**Independent GUI run đầu FAIL:** first fresh-copy Node938/focused15/manual2/build PASS nhưng Office chỉ6/10 và driver dừng sau2modes. Generic renderer error của lượt đó không có exact expression; **root cause của chính lượt generic FAIL chưa được chứng minh**. Evidence giữ trong `results/qa-isolated/`, reproduction.json và initial-integrity-audit.json;423copied originals giữ nguyên, root sau chẩn đoán chỉ đổi office GUI fixture.

Probe1 thêm error capture và catalog latency200ms chạy10/10PASS, không coi là reproduce. Controlled probe2 giữ catalog1000ms, flush2rAF+50ms và giữ assertion cũ: `clock-dom.json`/`expression-failure.json` ghi stale=true, createExists=false, catalogLoading=true; expression `.create-solo-task.disabled` thực sự ném lỗi trong legal loading state. Điều này chứng minh assumption DOM của harness racy, không chứng minh đã sửa mọi nguyên nhân generic/flakiness.

Root sửa fixture chờ stale snapshot **và create button tồn tại/disabled** bằng cùng bounded `until`, giữ assertion/business gate/production timeout. Sau đó refreeze, chạy lại full root và independent final fresh-copy hoàn chỉnh; corrected Office10/10 và toàn21GUI177 PASS. Không retry ngẫu nhiên để tìm lượt xanh hoặc nới product logic; first FAIL/probes không bị ghi đè.

## Gate và giới hạn

Không blocker cho scoped9.1 headless đã kiểm chứng. Default desktop/managed22/devsolo25 unchanged; opt-in26 và fresh controlled run mới là đường task-aware, legacy run không tự adopt hoặc overwrite pins. Reopen cần explicit feature options/reader; source/permission change không silent rerank và không tự replay effects. Production model/provider/account, real filesystem/symlink/credential isolation, owner/supervisor identity, managed26 migration/backup/update/rollout, real benchmark calibration, signing/notarization/release vẫn chưa qualified.

Default deny và host callback/reference không là signed real-owner proof; source hashes không bảo đảm semantic truth hoặc model hiểu nội dung. Skill selection không tự cài tool/plugin, cấp permissions, fine-tune, tăng level hoặc rotate account. Inherited CLI availability risk từ Phase8 không bị gọi đã giải quyết bởi controlled fresh-copy PASS.

**Release BLOCKED; native/merge OFF. Whole Phase9 IN_PROGRESS.**
