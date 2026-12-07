import { t } from './i18n.mjs';
import React, { useRef, useState } from 'react';
const recoveryReasons = { 'no-candidate': t("Ch\u01B0a c\u00F3 execution b\u1ECB gi\u00E1n \u0111o\u1EA1n ph\u00F9 h\u1EE3p v\u1EDBi node hi\u1EC7n t\u1EA1i."), 'limits': t("L\u1ECBch s\u1EED v\u01B0\u1EE3t gi\u1EDBi h\u1EA1n preview; c\u1EA7n ki\u1EC3m tra qua operator."), 'validation-failed': t("Ngu\u1ED3n ph\u1EE5c h\u1ED3i ch\u01B0a v\u01B0\u1EE3t qua ki\u1EC3m tra context, cleanup, quy\u1EC1n ho\u1EB7c side effects."), 'ambiguous-source': t("C\u00F3 nhi\u1EC1u ngu\u1ED3n ph\u00F9 h\u1EE3p; ch\u01B0a ch\u1ECDn ngu\u1ED3n \u0111\u1EC3 ph\u1EE5c h\u1ED3i.") };
export function ReviewControlView({ task, control, onRefresh }) {
    const [operation, setOperation] = useState({ busy: false, message: null }), intent = useRef(null);
    if (!control || !task)
        return null;
    const review = task.review, pending = review?.purpose === 'analysis' && review.decision === 'pending', allowed = pending && control.reviewCapability === 'configured' && control.reviewReason === null;
    async function decide(decision) {
        if (!allowed || operation.busy)
            return;
        const body = { runId: control.runId, revision: review.revision, proposalHash: review.proposalHash, artifactHash: review.artifactHash, decision }, signature = JSON.stringify(body);
        if (intent.current?.signature !== signature)
            intent.current = { signature, requestId: crypto.randomUUID() };
        setOperation({ busy: true, message: null });
        const messages = { INVALID_REQUEST: 'Yêu cầu không hợp lệ.', UNAVAILABLE: 'Host chưa cấp quyền ghi quyết định.', BUSY: 'Một xác nhận khác đang mở.', CANCELLED: 'Đã hủy trước khi ghi quyết định.', STALE: 'Proposal hoặc quyền đã đổi. Hãy xem trạng thái mới.', CONFLICT: 'Yêu cầu không khớp quyết định đã lưu.', REVIEW_FAILED: 'Chưa xác nhận được kết quả. Hãy làm mới để kiểm tra journal; không tự gửi lại.' };
        try {
            const result = await window.agentStudio.decideAnalysis({ ...body, requestId: intent.current.requestId });
            setOperation({ busy: false, message: result.ok ? 'Đã ghi quyết định phân tích. Không tự chạy agent.' : messages[result.code] ?? messages.REVIEW_FAILED });
            await onRefresh();
        }
        catch {
            setOperation({ busy: false, message: messages.REVIEW_FAILED });
            await onRefresh();
        }
    }
    const recovery = control.recovery;
    return <section className="review-control" aria-label={t("Ph\u00EA duy\u1EC7t v\u00E0 ph\u1EE5c h\u1ED3i")}><h2>{t("Quy\u1EBFt \u0111\u1ECBnh ph\u00E2n t\u00EDch")}</h2>
 {pending ? <><p>Quyết định gắn đúng proposal và artifact SHA256 ở revision {review.revision}.</p>{control.reviewReason === 'authority-unavailable' && <p className="review-unavailable">Main chưa cấu hình quyền review; chỉ xem proposal.</p>}<div className="review-actions"><button className="approve-analysis" disabled={!allowed || operation.busy} onClick={() => decide('approved')}>{t("Ph\u00EA duy\u1EC7t ph\u00E2n t\u00EDch")}</button><button className="reject-analysis" disabled={!allowed || operation.busy} onClick={() => decide('rejected')}>{t("T\u1EEB ch\u1ED1i ph\u00E2n t\u00EDch")}</button></div></> : <p>Không có proposal phân tích đang chờ. Quyết định merge không được mở trong màn hình này.</p>}
 {operation.message && <p role="status">{t(operation.message)}</p>}<p>Ghi quyết định không xác minh nội dung artifact hoặc danh tính owner. Native và merge vẫn tắt.</p>
 <h3>{t("Preview ph\u1EE5c h\u1ED3i workflow")}</h3>{recovery.status === 'preview' ? <div className="recovery-preview"><p>Plan đã được journal kiểm tra · {recovery.stage === 'enter' ? t("B\u1EAFt \u0111\u1EA7u \u0111\u1ED1i so\u00E1t") : t("Ti\u1EBFp t\u1EE5c sau \u0111\u1ED1i so\u00E1t")}</p><p>{t("Execution ngu\u1ED3n: ")}<code>{recovery.sourceExecutionId}</code></p>{[['Plan', recovery.planHash], ['Context', recovery.contextHash], ['Requirements', recovery.requirementsHash], ['Effects', recovery.effectsHash]].map(([label, value]) => <small key={label}>{label} SHA256: <code>{value}</code></small>)}<p>Chưa có trusted recovery supervisor. Không thể enter/resume từ giao diện; preview không chứng minh worker đã dừng hoặc dữ liệu checkpoint đã phục hồi.</p></div> : <p className="recovery-blocked">{t(recoveryReasons[recovery.reason])}</p>}
 </section>;
}
