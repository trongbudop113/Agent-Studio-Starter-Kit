# QA độc lập — Flutter QC/Dev và nhiều source

Ngày2026-12-12 (Asia/Saigon). Reviewer `/root/mobile_sources_qa`. **PASS trong phạm vi API main, persistence và context/admission local.** Không đóng whole Phase9 hoặc chứng nhận Flutter/device/import UI.

## Kết quả cuối

| Nhóm | Kết quả | Bằng chứng |
|---|---|---|
| Build/helper C/typecheck | PASS | results/qa-final/check/{build,git-reader-build,typecheck}.log |
| Full Node | 1.131/1.131 PASS; 136 tệp, hai shard568+563; tests128.856s | results/qa-final/check/tests.log và test-manifest.json |
| Focused QA | 12/12 PASS; 4.517s; đã nằm trong1.131 | results/qa-final/focused.log |
| Legacy GUI | 21/21 mode,177checks PASS | results/qa-final/electron/summary.json |
| Source/config/tooling | 493input repo và bản sao riêng giữ đúng hash/size/mode | results/qa-final/reproduction.json |
| Dependencies | 30cây bản cài đã pin, hash/size/mode/link không đổi | results/qa-final/reproduction.json |

Đã dùng default concurrency4,90s/shard/180s tổng Node và50s mỗi GUI mode; không skip/cancel/TODO, không nâng cap, bỏ test hoặc amendment sau freeze. Tổng lệnh check132.178s; desktop build và legacy GUI là lệnh riêng. Bản sao: `/private/tmp/agent-studio-qa-mobile-sources-a07o9cvo/source`. Metadata dependency chứng minh bản cài được copy/kiểm, không cold npmci hoặc publisher-signature proof mới.

## Ma trận MS01–MS12

- **MS01 PASS:** Flutter catalog/profile có role riêng, hash ổn định, profile QC không nhận Dev-only skill, evaluationStatus unmeasured; không tự cấp tool/network/write/merge hoặc tăng level.
- **MS02 PASS:** merge skill refs cũ và giữ old profile hash; policy giữ budget cũ, thiếu chỗ cho mandatory Flutter skills thì block; host tăng budget rõ ràng mới chọn được bộ mobile/API/DB/reuse/evidence. Stack không phù hợp bị chặn.
- **MS03 PASS:** aliases canonical; mobile/BE/DB lần lượt làm active implementation project, chỉ active target có declaration writable. Donor và implementation khác readonly trong context; reference không thể làm active target.
- **MS04 PASS:** credential/signing/traversal/case-variant paths được chặn trước callback reader, gồm `.env`, `.git-credentials`, `.envrc`, `.npmrc` và signing/DB-dump paths. Không đọc credential thật.
- **MS05 PASS:** duplicate alias, feature mapping sang reference hoặc file không được chọn, duplicate version bị từ chối; không tạo version giả thành công.
- **MS06 PASS:** directory identity/physical alias attempt và readonly downgrade bị chặn trước materialization; revoked authority không để lại publication bán phần.
- **MS07 PASS:** grant revision hoặc selected donor contents đổi làm reference cũ mất hiệu lực; khôi phục đúng source trả lại projection/hash cũ.
- **MS08 PASS:** synthetic callback đổi source giữa hai lượt kiểm làm rollback publication; content quá budget bị chặn, không truncate mandatory source.
- **MS09 PASS:** source-bundle context đi qua actual TaskSkill/core input pin. Donor đổi sau plan chặn admission trước execution; restore đúng version/content mới cho phép thực hiện; project/merge ceiling giữ nguyên.
- **MS10 PASS:** namespace bundle không thể thay requirements/system-design; goalHash khác canonical task bị chặn.
- **MS11 PASS:** reopen journal giữ bundle/hash/reference; publish version2 không sửa version1.
- **MS12 PASS:** stale CAS của profile thứ hai rollback cả catalog và profile đầu trong atomic Flutter publication, giữ profile cũ.

Root tests riêng còn thực thi fake Analyst→Developer→QC với Flutter instruction pins, QC write deny và report/handoff gates. Full suite độc lập bao gồm cả các root tests này. Đây là fake-provider execution của orchestration, không phải chạy Flutter SDK hoặc kiểm chất lượng app mobile thật.

## Findings và giới hạn

1. **Đã sửa trước freeze:** `.git-credentials` và `.envrc` trước đây đi tới synthetic reader (rồi fail SOURCE_FILE_SCOPE), trái với before-read credential guard. Probe giữ tại results/qa-authstore-path-probe.log. Root bổ sung authstore/cache/path deny trước reader; focused và full qualification cuối PASS. Không đọc file/token thật.
2. **Hợp đồng host:** directory grants trong fixture độc lập là metadata synthetic, reader là map in-memory. Root fixture dùng actual registered temporary directories; cả hai không chứng minh worker OS sandbox hoặc reference filesystem write denial. Real provider/native enforcement vẫn off.
3. **Feature mapping:** source/target/path/hash/goal/aliases có provenance; criterionId/adaptation là khai báo được duyệt, không tự là semantic equivalence hoặc verified coverage. Existing verified handoff vẫn cần canonical criteria/evidence và readback.
4. **Skill và SDK:** instruction packs là dữ liệu versioned, không SDK/plugin install, fine-tuning, benchmark đạt chuẩn hoặc tự enrollment. Flutter/Dart đã được root phát hiện trên PATH; QA không gọi SDK, không nói SDK vắng mặt và không đánh mobile tests PASS từ skill text.
5. **Phạm vi UI/nguồn:** chưa có multi-source importer UI, Git remote clone, source thật do owner cấp, chạy Flutter project/device/emulator thật hoặc BE/DB production. Legacy177 GUI chỉ là regression các màn hình hiện có; không dùng để chứng nhận import/mobile GUI mới hoặc lặp lại light matrix cũ thành feature proof.
6. **Nhiều repo:** mỗi execution vẫn một active project; task BE/DB khác chọn target mới qua approval/pins mới. Manifest không union quyền ghi, không tự copy dependencies, signing/config/credentials hoặc production data. Content reader phải cấp approved immutable/redacted snapshots; path denylist không là bảo đảm tuyệt đối mọi secret nhúng trong code.
7. **Rollout:** schema31 opt-in trên30; default/managed chưa tự nâng, active pins không rewrite. Real provider/OS/supervisor/owner/Git/signing/notarization/release gates vẫn riêng.

[QA plan](QA-PLAN.md) · [Reproduction](results/qa-final/reproduction.json) · [Checkpoint](results/checkpoint.json) · [Audit checkpoint độc lập](results/independent-checkpoint-audit.json).

**Release BLOCKED; native/merge OFF.** Không install/network/auth/clone thật, production DB, deploy hoặc merge.
