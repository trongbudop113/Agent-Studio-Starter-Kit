# Phase 6 — Git snapshot review và qualification của reader

Tiếp tục ADR016 từ checkpoint task534. Native/merge tắt. Không đọc repo người dùng, credential, production data, thực thi Git/hooks/config hoặc cấp Phase7/release.

1. Kiểm khả năng reader bị giới hạn filesystem bằng probe synthetic. Không coi lstat/O_NOFOLLOW cuối path là chống ancestor race; không fallback direct read khi OS boundary chưa đạt.
2. Nếu reader chưa qualified, giữ production BLOCKED và tách snapshot engine thuần trong bộ nhớ để tiếp tục công việc độc lập. Không đổi yêu cầu Git read/review thành PASS.
3. Parse bounded loose commit/tree objects từ defensive snapshot: strict zlib consumption, size/type/header/SHA1 checksum, tree names/modes/depth/count và exact base/target. Không đọc blob hoặc config/ref/HEAD/working tree.
4. So sánh tree path/mode/OID references, tối đa100changes; lỗi/thiếuobject/privatepath vượt giới hạn phải block toàn kết quả. Không partial success, line diff, rename inference hoặc blob/owner/artifact/workingtree verification.
5. Nối fixed git-review request vào main/bridge/UI; project/run/proposal binding tại main, renderer không chọn hash/path/command. Production không có filesystem loader; chỉ test main injection của snapshot synthetic. UI phản ánh blocked/snapshot và giới hạn xác minh.
6. Real Git chỉ dùng tạo object fixture trong repo disposable/HOME trống. Regression, parser negatives, actual Electron, independent fresh source QA và checkpoint. OS reader gate vẫn BLOCKED nếu probe chưa đạt; bước sau phải giải quyết trước enablement.
