import { t } from './i18n.mjs';
import React, { useRef, useState } from 'react';
export function WorktreeRegistrationView({ project, disabled, onRefresh }) {
    const [name, setName] = useState(''), [operation, setOperation] = useState({ busy: false, message: null }), intent = useRef(null);
    async function register() {
        if (disabled || operation.busy || !name.trim() || project.worktrees.length >= 100)
            return;
        const value = name.trim();
        if (intent.current?.name !== value)
            intent.current = { name: value, requestId: crypto.randomUUID() };
        setOperation({ busy: true, message: null });
        const messages = { INVALID_REQUEST: 'Tên thư mục không hợp lệ.', UNAVAILABLE: 'Project không khả dụng hoặc đã đủ 100 thư mục.', BUSY: 'Một hộp chọn/xác nhận đang mở.', CANCELLED: 'Đã hủy đăng ký worktree.', STALE: 'Định danh, danh sách hoặc document đã đổi. Hãy làm mới.', CONFLICT: 'Mã yêu cầu đã dùng cho tên khác.', REGISTRATION_FAILED: 'Chưa xác nhận được kết quả. Hãy làm mới; chỉ chọn thư mục con đã được cấp quyền.' };
        try {
            const result = await window.agentStudio.registerWorktree({ ...intent.current });
            setOperation({ busy: false, message: result.ok ? 'Đã lưu đăng ký thư mục worktree. Chưa xác minh Git.' : messages[result.code] ?? messages.REGISTRATION_FAILED });
            if (result.ok) {
                intent.current = null;
                setName('');
            }
            await onRefresh();
        }
        catch {
            setOperation({ busy: false, message: messages.REGISTRATION_FAILED });
            await onRefresh();
        }
    }
    return <div className="worktree-registration"><label htmlFor="worktree-name">{t("T\u00EAn th\u01B0 m\u1EE5c worktree")}</label><input id="worktree-name" value={name} maxLength={128} disabled={disabled || operation.busy} onChange={e => setName(e.target.value)}/><button className="register-worktree" disabled={disabled || operation.busy || !name.trim() || project.worktrees.length >= 100} onClick={register}>{operation.busy ? t("\u0110ang ch\u1EDD ch\u1ECDn / x\u00E1c nh\u1EADn\u2026") : t("Ch\u1ECDn th\u01B0 m\u1EE5c worktree hi\u1EC7n c\u00F3")}</button><small>Chỉ đăng ký thư mục con bên trong project. Không tạo Git worktree hoặc cấp quyền chạy agent.</small>{operation.message && <p role="status" className="worktree-message">{t(operation.message)}</p>}</div>;
}
