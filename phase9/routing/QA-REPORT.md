# QA độc lập — Phase9.2A Designer theo nhu cầu

Ngày2026-12-08 (Asia/Ho_Chi_Minh). Reviewer `/root/phase92_qa`. **Verdict: PASS — 9.2A routing headless trong môi trường kiểm soát.** Không có blocker chốt acceptance R01–R08 trong phạm vi này. Whole9.2 chưa hoàn tất. WholePhase9 IN_PROGRESS; release BLOCKED/native+mergeOFF.

## Phạm vi

QA cho headless optional-Designer team routing trên schema27: host-approved impact assessment, join/skip reasons, exact Agent/role, immutable workflow/context/task-skill enrollment và route record. Không nghiệm thu verified artifact-content/criteria/readback handoff9.2B, master consumer/consistency verifier, reportUI hoặc whole9.2.

Assessment policyRef là opaque host reference; BA/trusted main chịu trách nhiệm phân loại task và phê duyệt facts. Core kiểm flags→Designer-required và thiếu context/skill/member phải BLOCKED; không tự suy business semantics từ natural language. Design review dùng existing analysis/artifact-hash approval loại node với ID design-review, chưa là ký xác thực owner hoặc verification nội dung artifact.

## Independent focused review

Reviewer chỉ sửa tests/qa-team-routing.test.ts, tạo harness/evidence/report ngoài production source. Build/typecheck và14focused PASS: strict request/proxy/getter/sparse/authority injection; raw global/private workflow clone; metadata loss; route corruption sau async provider preparation; context/requirements/decisions drift; exact Agent và live role drift; absent/async authority; bounded design rejection; schema27 trigger preflight; canonical replay; captured options; reader reentry; private solo handoff bypass; rehashed initial-context consistency.

Log: results/qa-focused-final.log. Testfile đóng băng SHA256 e033dda00126d7c3a089dbebac490dea1333173f810a63d31828d3f30886b5d0.14focused cases thuộc fullsuite, không cộng lần nữa.

## Phương pháp final qualification

Harness results/qa-isolated-final/run.py copy source/config/driver và installed dependency trees vào workspace riêng, dựng lại links, build từ source. Kiểm source SHA256/size/mode và dependency bytes/mode/link/version ở cả root/copy trước/sau. Không cold npm-ci, independent dependency download hoặc publisher-signature qualification mới.

Các stage Node/GUI chạy tuần tự trong HOME/TMPDIR/PATH kiểm soát: default scripts/check.mjs →14focused →fresh renderer/preload build →21actual Electron legacy modes. Runner2shard tuần tự, sorted files chia chẵn/lẻ, exact union/disjoint mỗi file một lần, concurrency4/cap90s mỗi shard/tổng180s. Outer harness240s cho Node/360s cho GUI. Không nới production timeouts/assertions, skip/quarantine hoặc retry để tìm PASS.

## Acceptance review R01–R08

| ID | Kiểm chứng độc lập | Trạng thái |
|---|---|---|
| R01 | Root join/skip actual core; QA-TR01/10 strict impact/canonical request; created route revision0, no execution; graph includes Designer/design-review only when required | PASS scoped |
| R02 | Root missing Designer/design-system/policy-purpose cases rollback; QA-TR06/07 wrong role/authority denial and no partial writes | PASS scoped |
| R03 | Full integration three/four-role Fake execution; QA-TR04 capability-await route drift provideropens0, TR06 exact peer/role drift denial, TR08 no raw skip or unbound approval | PASS scoped |
| R04 | QA-TR02/03/04/05/13/14 cover reserved global/private clone, missing metadata, rehashed route drift, context marker/requirements/decisions, private Solo transfer and initial-context semantic binding | PASS scoped |
| R05 | Root SQL trigger rollback/reopen/idempotence; QA-TR10 canonical key permutation replay vs changed payload conflict; no active graph mutation | PASS scoped |
| R06 | QA-TR01/07/09/11/12: getter/proxy/sparse/extra-authority rejection, absent/async authority, exact schema trigger preflight/byte-identical old-reader denial, captured options and reader reentry | PASS scoped |
| R07 | Root actual three-QA-failure loop pauses owner; QA-TR08 separately runs three design-review rejection loops and pauses owner; no retry reset/account rotation/merge | PASS scoped |
| R08 | Fresh-copy default check958 +14focused within958 +fresh browser/preload build+21legacy GUI, exact file manifest and source/dependency integrity | PASS scoped |

## Kết quả final

| Kiểm tra | Kết quả và bằng chứng |
|---|---|
| Build, native helper và typecheck | PASS; results/qa-isolated-final/check/summary.json, logs và helper-after-check.manifest.json |
| Full Node regression | 958/958 PASS, 0 fail/cancel/skip/TODO; hai shard481+477,54.916s+44.359s, aggregate99.276s dưới tổng budget180s |
| Exact test coverage | 119test files, manifest sorted/interleaved union đầy đủ và disjoint; mỗi file đúng một lần |
| Independent focused | 14/14 PASS tại focused-skills.log; đã nằm trong958, không cộng thêm |
| Fresh renderer/preload build | PASS, build-desktop.log; renderer không import privileged package mới |
| Actual Electron regression | 21mode/177checks PASS; electron/summary.json và từng mode log/summary |
| Source/dependency integrity | 426frozen source/config/driver files và30installed dependency trees giữ nguyên SHA256/size/mode/link ở cả root/copy; reproduction.json và final-audit.json |
| Visual inspection | Đã xem trực tiếp actual PNG office/office-compact-en.png và agent-progress/agent-progress.png; compact layout đọc được, không tràn ngang, có keyboard focus, recorded-vs-live labels và native/mergeOFF |

Node v24.22.3, darwin/arm64; Electron45.6.1. Đây là legacy GUI regression schema22/25 đã có; không chứng nhận UI cho routing/schema27, Designer screen design hoặc verified-content handoff.

## Lịch sử findings và thay đổi

Không có assertion FAIL trong các lượt focused độc lập9/9,13/13 và14/14 hoặc final fresh-copy full/GUI. Reviewer bổ sung tests cho canonical retry, captured callback, private Solo bypass và semantic initial-context binding. Implementation được parent harden trước freeze: canonical normalization, policyHash exact digest và full initial context đối chiếu approved request; tests chứng minh các guards đó.

Root fixture ban đầu kỳ vọng không có review nhưng inspection hợp lệ trả historical approved analysis review; parent sửa kỳ vọng fixture, không nới product approval gate. Không dùng con số PASS mới để xóa failure/evidence lịch sử của9.1 hoặc Phase8. Final QA file SHA e033dda00126d7c3a089dbebac490dea1333173f810a63d31828d3f30886b5d0 khớp frozen snapshot; không có source mutation trong final qualification.

**Kết luận: R01–R08 PASS trong scope headless9.2A.** Có thể chốt routing milestone và tiếp tục9.2B, không được gọi whole9.2 hoặc Phase9 COMPLETE.

## Giới hạn giữ nguyên

Default desktop/managed22/devsolo25 và26 reader không tự bật schema27; managed27 migration/backup/update/rollback/packaged rollout chưa qualified. Dữ liệu/provider/account/worker đều tổng hợp; không real auth, OS credential sandbox, production owner/supervisor, signed release hoặc deployment/merge. Existing CLI availability risks và GUI qualification limits không được gọi đã giải quyết bởi controlled PASS.

Role/Agent/provider/account độc lập; skill và Designer join không cấp quyền, auto-launch hoặc quota rotation. Các review chỉ metadata/exact hashes theo baseline; owner review không là merge action. Active runs/versions/pins không đổi; thay assessment giữa run cần migration/owner gate ngoài milestone này.
