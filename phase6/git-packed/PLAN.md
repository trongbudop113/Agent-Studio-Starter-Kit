# Phase 6 — Packed objects và linked worktree đã đăng ký

Ngày2026-11-30. Tiếp tục checkpoint561, giữ trusted main/helper ngoài approved roots; native provider/merge tắt. Không triển khai các extension skill/level, phòng làm việc hoặc solo mode đã hoãn.

1. Mở rộng helper C bằng fixed operations pack-list, index:<hash>, pack:<hash>, giới hạn8pairs và byte budgets; descriptor checks như loose reader. Chỉ missing loose object mới fallback; security denial không được bỏ qua.
2. Pure parser pack-v2/index-v2 kiểm checksum/name/count/fanout/OID/offset/CRC/zlib boundaries, self-contained OFS/REF deltas và aggregate budgets. Không Git/config/hooks/network hoặc thin-base fallback.
3. Optional worktree ID từ trusted main map đúng current project registration. Helper descriptor-walk registered nested worktree, kiểm byte-exact gitfile/commondir/backlink trước/sau acquisition; không follow arbitrary metadata paths hoặc đọc HEAD.
4. Kiểm real Git-generated packs có actual OFS/REF deltas, malformed pack/index/delta với outer checksums tính lại, descriptor escapes và linked metadata failures. Actual Electron packed-only nested-worktree/restart/path-revoke/corruption; independent fresh source/C build/QA/checkpoint.

Supported subset phải hiển thị đúng: SHA1 pack/index v2, self-contained bounded data và linked worktree nằm trong registered project/common Git store. Chưa content diff, HEAD/workingtree/artifact/owner verification hoặc wholePhase6. Bước tiếp vẫn content review và UI project/task/operator theo gate riêng.
