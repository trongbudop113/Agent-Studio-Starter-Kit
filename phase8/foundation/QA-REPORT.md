# QA độc lập — Phase 8.1 skill foundation

**SKILL FOUNDATION PASS — phạm vi pure instruction data. Phase 8 đang triển khai; release BLOCKED, native/merge OFF.**

Đã kiểm source thực tế và chạy fresh isolated source copy với 372 file, 30 dependency trees đang cài, private HOME/temp. Source và toàn dependency bytes/mode/link hashes giữ nguyên trước/sau; không network, install hoặc cold npm-ci. Đây là foundation API, không toàn EXT01 hoặc Phase 8.

## Kết quả thực tế

- Fresh TS build, helper compile và typecheck PASS.
- Default scripts/check PASS lần đầu, **815/815 Node tests**, 0 fail/cancel/skip; command 67.952 giây, TAP 67.922 giây; concurrency 4/cap 90 giây giữ nguyên.
- Own focused skill tests **8/8 PASS**; developer và own focused tổng 14 cases trong full suite.
- Không chạy lại Electron, package E2E hoặc OS/native/account tests ở milestone này. 148 Electron assertions là evidence kế thừa, không kết quả chạy mới Phase 8.

Bằng chứng: `results/qa-isolated/reproduction.json`, `check/summary.json`, `check/tests.log`, `focused-skills.log` và `qa-runtime-provenance.json`. Reproduction status PASS, không cần retest/full-suite fallback.

## Finding và negative coverage

**QA-SF01 trước sửa FAIL:** Proxy có plain prototype và own data descriptors có thể trả id hợp lệ lúc validate, rồi trả id khác không hợp lệ lúc tạo body. createSkillVersion chấp nhận thay vì từ chối; initial log đạt 7/8 và Missing expected exception. Đây là data-integrity/side-effect-free contract failure, không bằng chứng vượt execution/owner authority.

Developer bổ sung Node util.types.isProxy trước mọi record/list trap. Final test kiểm record Proxy và role array Proxy bị từ chối với zero get-trap reads; focused 8/8 và isolated 815 PASS. `results/qa-initial.log` giữ nguyên, không biến thành first-pass focused PASS.

Các case độc lập còn kiểm: accessor không được gọi; symbols, prototype lạ, sparse/exotic arrays; role applicability và exact version/hash; profile không thể mơ hồ chọn hai version của cùng skill ID; unknown/duplicate requested IDs bị từ chối; empty request không tự attach skill; canonical ordering deterministic; full project/run/task/taskHash/Agent/Role context binding; selected refs bị sửa rồi rehash vẫn từ chối; old pin khôi phục bằng recorded snapshots dù catalog/profile mới đổi; mutable input không ảnh hưởng output frozen.

UTF-8 instruction boundary 64 KiB được kiểm tại đúng giới hạn và overflow; giới hạn per-skill text và serialized catalog body cũng được kiểm. Kiểu tool/provider/account hoặc field authority thêm vào không được skill schema chấp nhận. Không thực thi instruction text hoặc suy permission từ nội dung.

## Vì sao không chạy lại desktop

Đối chiếu closing checkpoint `e5a32c793246140326386189c64b05b21dd79beb04f18f483002c5f09f734ede`: 364 file code cũ chỉ đổi packages/agent-core/package.json để thêm subpath ./skills. Bỏ đúng export mới rồi serialize lại cho exact prior hash. Existing index, desktop và provider/runtime source giữ nguyên; source additions đúng skills.ts, developer test và own test. Module mới chỉ import Node crypto/util, không được existing runtime import.

Đây là provenance lý do chọn test, không phải tuyên bố GUI/dispatch đã dùng skill. Full Node suite vẫn kiểm hồi quy code hiện có; không chạy lại 148 Electron để tạo một con số Phase 8 không cần thiết.

## Scope và giới hạn

Skill là immutable instruction artifact có ID/version/source/role applicability/hash; catalog chứa version snapshots, role profile chọn exact refs và pin chứa recorded catalog/profile/context. Explicit selection không heuristic/latest hoặc tự cấp quyền. Standalone historical verification dùng hash/context dự kiến, không thay bằng catalog hiện tại.

Catalog/profile là dữ liệu do caller cung cấp; hash và role allowlist không xác minh owner approval, live Agent→Role registry hoặc permission. API không enforce global uniqueness của version qua nhiều lần gọi hoặc persistence; database/host phải kiểm các điều kiện đó ở bước tích hợp. Chưa có durable run pinning, execution admission, prompt construction, registry mutation, IPC/UI hoặc provider launch.

Không có evaluation/progress/XP/level formula, fine-tuning, skill binary/plugin install, solo workflow hoặc office dashboard trong milestone này. Các phần còn lại của EXT01/02/03 vẫn theo roadmap; không tự bỏ hoặc gọi nghiệm thu. Permission, quota/account policy, independent QA và exact-commit merge gates giữ nguyên. Không giả training/progress hoặc quyền mới từ một skill instruction.

Phase 7 đã chốt COMPLETE_LOCAL_VERIFIED bằng owner/ADR019; release/enablement gates tiếp tục bị chặn tương ứng, không đổi 30 requirements ở milestone foundation. Checkpoint mới phải nối closing checkpoint và giữ toàn historical FAIL/evidence. Source/evidence hashes cuối được ghi trong results/qa-final/source-hashes.json sau docsDONE.
