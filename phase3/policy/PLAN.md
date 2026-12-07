# Phase 3 — Recovery trust policy persistence

Owner tiếp theo tiếp ADR012; predecessor native checkpoint265. Không đổi approved requirements, nativeenablement hoặc Phase4.

Gap: engine.recover hardcode trusted-fixture, làm recovery không giữ trust của source. Sửa permissions contract ngoài prompt:

1. Persist strict ExecutionPolicy trong cùng execution transaction (schema8), immutable metadata. Legacy thiếu policy coi là untrusted, không backfill trusted.
2. Recovery lấy trust từ latest interrupted source cùng scope; không nhận trust override. Sandbox attestation không tái sử dụng từ run cũ: mặc địnhfalse, fresh explicit externalSandboxVerified từ trusted host cho run mới.
3. Coordinator preflight current sandbox capabilities/policy trước count/readback/claim; driver nhận pinned policy. Recheck source ID qua await và claim transaction; journal admission từ chối source trust upgrade và untrusted thiếu current sandbox/attestation.
4. Offline fixtures kiểm pre-fix regression, reopen/migration, caller mutation/capabilities await, direct journal bypass, claim/source races và legacy failclosed; independent QA, clean install/checkpoint. Không chứng minh boolean là OS attestation/signature, không account/model thật hoặc reset claims.
