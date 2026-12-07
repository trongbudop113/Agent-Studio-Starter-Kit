# QA độc lập — local engineering Phase 7

**LOCAL ENGINEERING PASS AFTER RETEST. Release BLOCKED; toàn Phase 7 vẫn IN_PROGRESS.**

QA thực hiện trên bản sao biệt lập với private HOME và thư mục `/private/tmp/agent-studio-*`. 360 file source được copy và kiểm hash trước/sau; 20 dependency trees được copy từ bản cài hiện có và đối chiếu bytes/mode/symlink. Đây không phải cold npm install, tải độc lập hoặc publisher provenance proof. Không dùng tài khoản thật, signing key, production data; native/merge giữ OFF.

## Kết quả thực tế

| Kiểm chứng | Kết quả và phạm vi |
| --- | --- |
| Fresh build / helper compile / typecheck | PASS, từ source copy; không tái dùng binary helper build của developer |
| Default Node suite | 789/789 PASS; 0 fail/cancel/skip; command 67.189 giây, concurrency 4, cap 90 giây giữ nguyên |
| Electron hồi quy | 18 mode, tổng 148 assertion PASS sau một retest cùng source/cap; lần đầu git-packed BLOCKED được giữ riêng |
| Independent packaging negatives | 12/12 PASS trên fixture format/transaction tổng hợp, không phải runnable-app proof |
| Fresh package E2E | 10 scenario PASS, gồm 18 assertion khi chạy packaged app thật qua install/update/rollback; không cộng thành 28 test độc lập |
| Reproducibility local | Hai build cùng source/toolchain cho cùng exact-tree bytes/mode/link digest; không suy đa máy/toolchain khác |
| Tampered main | Actual packaged boot bị từ chối trước sentinel side effect, giữ exit/error log |

Bằng chứng thực thi cuối: `results/qa-isolated/reproduction-final.json`, `check/summary.json`, `check/tests.log`, các `runtime-*/summary.json`, `focused-package.log`, `package-e2e-qualified/summary.json` và ba thư mục packaged runtime. Mỗi app chạy từ binary AgentStudio trong bundle đã cài, không dùng workspace main entry. Driver CDP chỉ dùng loopback trong QA, không ship trong product. Ba screenshot install/update/rollback đã được QA xem: nội dung và bảng đọc được, native/merge Off.

## FAIL và correction được giữ nguyên

1. QA08 tái hiện receipt version/maxVersion sửa lại và rehash vẫn không khớp bundle thật nhưng current() trả success. Sau sửa, history gắn phiên bản/schema vào digest-verified bundle, test từ chối đúng. Log ban đầu 7/8 PASS, 1 FAIL được giữ.
2. QA09 tái hiện parent symlink bị reject sau khi directory đã được tạo qua alias. Descriptor walk/mkdirat sửa hành vi trước mutation; test không còn tạo ngoài target hợp lệ. Log expanded ban đầu 7/9 PASS, 2 FAIL được giữ.
3. Probe WAL alias đầu không chứng minh write escape: SQLite từ chối, sentinel tổng hợp không đổi. Bản sửa explicit reject sidecar alias cũng được QA kiểm lại. Không gọi probe này thành exploit thành công.
4. Fixture QA được cập nhật theo contract executable AgentStudio và Mach-O header tổng hợp; đây là cập nhật format stub, không hạ assertion app.isPackaged. Developer giữ actual rebrand failure và packaged retest riêng.
5. Lần isolated đầu Node suite PASS nhưng git-packed Electron timeout 50 giây, log rỗng, 0 assertion. Runner đầu giữ status FAIL. Retest vào thư mục mới, cùng compiled workspace/source/cap 50 giây, đạt 7/7; không chạy lại full suite hoặc đổi timeout. Chưa chứng minh nguyên nhân OS/host; availability failure vẫn được ghi nhận.
6. Package E2E lần đầu chưa build vì QA copy thiếu empty artifacts parent, gây FileNotFoundError. Tạo parent rỗng trong isolated workspace rồi chạy vào NEW `package-e2e-qualified`; giữ log và thư mục đầu. Đây là lỗi setup QA trước hành động build/app, không phải production boot failure.

`reproduction.json` và `reproduction-continuation-failed.json` giữ các lần thất bại; `reproduction-final.json` ghi PASS_AFTER_RETEST, liên kết qualified package command và xác minh source/dependency không đổi. Không gọi runner đầu PASS hoặc che lỗi bằng tăng cap.

## Ranh giới và rủi ro

Package verification, descriptor copying, generation CAS, replay và rollback đạt trong local preview giới hạn. Bundle không chứa profile/state/credential từ fixture; journal/task/context/rule pins nằm ngoài bundle và giữ nguyên qua ba lần launch. Không chứng minh installer production, active-worker quiescence, power-loss recovery, schema migration khác 22, toàn bộ OS hỗ trợ hoặc chống main/same-user host bị compromise.

Hash/digest tin cậy bên ngoài và bootstrap verifier không thay Developer ID signature, notarization, Gatekeeper, immutable trusted host hoặc OS sandbox. Advisory review chính thức hữu hạn được developer ghi trong DEPENDENCY-REVIEW; QA không gọi đó là exhaustive CVE scan. Electron đang cài chưa nâng bản mới đã ghi nhận; cold dependency provenance, fuse policy và package signing/notarization vẫn là gate trước phân phối.

Native isolation/tokenizer/enforcement, real provider policy/account/Claude test, trusted production owner/supervisor và quyền phát hành vẫn chưa qualify. Những workload/capability tương ứng giữ tắt. AC13 cho phép release BLOCKED, không chuyển các test chưa chạy thành PASS. Không tự chốt toàn Phase 7 COMPLETE hoặc mở Phase 8.

## Kết luận

Local engineering có đủ bằng chứng độc lập để checkpoint với nhãn **PASS AFTER RETEST**, đồng thời giữ lịch sử FAIL và giới hạn nêu trên. Release tiếp tục BLOCKED; signing, distribution, deployment, merge và enablement cần các gate/bằng chứng/quyền riêng trong RELEASE-CHECKLIST.md. Manifest cuối ràng buộc source, báo cáo, generator và bằng chứng bằng SHA-256.
