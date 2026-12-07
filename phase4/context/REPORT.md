# G05 — Fresh mandatory context admission

Owner yêu cầu tiếp Phase5 nếu done; G05 được hoàn tất trước khi chuyển. Scope headless, không native/account/network/command thật hoặc merge.

## Thay đổi

Core gọi trusted journal.prepareInput trước capability await, snapshot prepared input và fresh pin. Khi task có memory, canonical frame gồm execution ID, toàn bộ authoritative context có scope/revision/hash/content và raw request-as-data. Requirements/approved decisions/rule hashes/workflow/knowledge/completed/pending giữ nguyên, không summary hoặc truncate. Toàn UTF8 frame gồm JSON escaping/request phải <=262144 bytes; vượt thì chặn, không launch.

Schema13 thêm immutable memory_input_preparations và execution_memory_inputs. Preparation chỉ lưu execution/scope/revision/context/input digests; không raw request hoặc text của frame vào bảng mới. Journal.begin recompute latest context, đối chiếu registered input hash/metadata và actual bytes hash core gửi; missing/forged/stale/cross-execution pin chặn. Memory xuất hiện trong lúc await cũng không bypass bằng legacy request. Proof cùng commit với execution/lease/policy/identity/rules/workflow, không phải metadata preparation chứng minh đã chạy.

Normal RunInput không có caller opt-out. No-memory legacy giữ nguyên input/Unicode behavior, không giả proof. Full durable recovery proof giữ nguyên exact counted input không doublewrap; chỉ claim+proof metadata trong DB cho phép đường này, không dựa input trông giống recovery JSON. Proof-less recovery cũng nhận fresh frame và tuân whole-frame budget mới. Source policy, rule pin, quota/action gates và recovery claim/input/context fences vẫn giữ.

## Kiểm thử và sửa lỗi

Initial baseline suite có4FAIL: các disposable rawbegin/migration fixtures cũ chưa truyền fresh proof hoặc chưa drop bảng con mới trước tạo schema cũ. Đã cập nhật fixture dùng trusted preparation; không nới admission. Candidate buildFAIL do replacement nhầm context reference trong recoverySource; đã sửa, giữ log. Independent review chỉ ra byte cap mới ban đầu áp lên no-memory legacy; đã scope lại chỉ fresh preparation để không đổi legacy contract.

Developer-retest build/typecheck và390/390 PASS (383baseline+7root). Final developer và independent isolated QA đều build/typecheck PASS,400/400 tests PASS (383baseline+7root+10QA),0fail/cancel/skip; logs/counts tại results/verification.json, checkpoint và QA-REPORT. QA thêm late approved-decision/context races, direct proof forgery, corruption/immutability, whole-byte budget, end-of-TX insertfault rollback và recovery compatibility. Coverage gap late execution_rules/task-workflow insert rollback từ review trước được kiểm trực tiếp khi sửa admission này.

## Giới hạn và kết luận

G05 được giải quyết ở mức byte-delivery/admission cho normal memory-backed headless run; điều này không chứng minh model hiểu/tuân thủ quyết định. API/DB/supervisor authority vẫn trusted host, không signed delivery attestation hoặc external sandbox. UTF8 byte cap không tokenizer/native full effective request budget; rules channel/native hidden context cần qualification riêng. Legacy historical runs không được retroactively thêm proof.

Native mapping/OS isolation/real approval authority vẫn chưa qualify; merge và real providers tiếp tục tắt. Sau independent scoped QA đạt, có thể chốt Phase4 headless và thực hiện yêu cầu conditional Phase5 trong cùng phạm vi headless; không biến các gate native/product thành PASS.
