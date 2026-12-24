import React,{useEffect,useState} from 'react';
const api=globalThis.window?.personal;
const labels={running:'Đang chạy',review:'Chờ duyệt',approved:'Đã duyệt',changes:'Cần làm lại',cancelled:'Đã dừng',failed:'Không hoàn tất',interrupted:'Gián đoạn',quota:'Tạm dừng do hạn mức'};
export function LiveView({go}){
 const [s,set]=useState(null),[message,say]=useState(''),[pending,wait]=useState(false);
 const [agent,choose]=useState(''),[brief,write]=useState(''),[rule,limit]=useState('');
 useEffect(()=>{
  let mounted=true;
  async function refresh(){try{const data=await api.read();if(mounted&&data.ok)set(data);}catch{if(mounted)say('Không đọc được trạng thái.');}}
  refresh();const timer=setInterval(refresh,1500);
  return ()=>{mounted=false;clearInterval(timer);};
 },[]);
 async function act(action){
  say('Đang xử lý…');wait(true);
  try{
   const result=await action();
   say(result.cancelled?'Đã hủy.':!result.ok?result.reason||'Không hoàn tất. Kiểm tra dự án, tài khoản, quyền và trạng thái công việc.':result.connected===false?'Chưa đăng nhập. Chọn Đăng nhập OpenAI để kết nối hồ sơ riêng.':'Đã cập nhật.');
   const data=await api.read();if(data.ok)set(data);
  }catch{say('Mất kết nối. Kiểm tra lịch sử trước khi thử lại.');}
  finally{wait(false);}
 }
 if(!s)return <p role="status">{message||'Đang mở không gian làm việc…'}</p>;
 const bound=s.members.find(m=>m.bound),selected=s.members.find(m=>m.id===agent)||bound||s.members[0],busy=pending||s.busy;
 return <div className="personal">
 <header><div><p className="eyebrow">AGENT STUDIO / PHASE 10</p><h1>Giao việc trực tiếp</h1></div>
 <button disabled={busy} onClick={()=>act(api.status)}>Kiểm tra Codex</button></header>
 <p>Mỗi lượt gửi đến OpenAI cần bạn xác nhận. Agent chỉ nhận nội dung bạn duyệt, không đọc hay sửa tệp dự án.</p>
 <div role="status">{s.stage||message}{s.active&&<button onClick={()=>api.cancel(s.active)}>Dừng tác vụ</button>}</div>
 <section><h2>1 · Dự án và tài khoản</h2>
 <div className="live-row"><strong>{s.project||'Chưa đăng ký dự án'}</strong><button disabled={busy} onClick={()=>go('projects')}>Dự án</button></div>
 <div className="live-row"><strong>Codex · {s.connected?'Đã xác minh':'Chưa xác minh phiên'}</strong>
 <button disabled={busy||s.connected} onClick={()=>act(api.login)}>Đăng nhập OpenAI</button></div>
 {!s.project&&<p>Vào Dự án, nhập tên và chọn thư mục con trong thư mục cá nhân. Chỉ lưu thông tin đăng ký sau khi bạn xác nhận.</p>}</section>
 <section><h2>2 · Phân công</h2>
 <div className="live-row"><span>{s.members.length} Agent trong danh sách</span>
 <button disabled={!s.project||busy} onClick={()=>go('roles')}>Roles</button><button disabled={!s.project||busy} onClick={()=>go('agents')}>Agents</button></div>
 <p>Tạo Role trước, sau đó tạo Agent và chọn Role. Mỗi lúc chỉ một Agent được liên kết với tài khoản cá nhân.</p>
 {!!s.members.length&&<div className="live-row"><select aria-label="Agent" value={selected.id} disabled={busy} onChange={e=>choose(e.target.value)}>
 {s.members.map(m=><option key={m.id} value={m.id}>{m.name} · {m.role}</option>)}</select>
 {bound?<button disabled={busy} onClick={()=>act(()=>api.unbind(bound.id))}>Gỡ liên kết · {bound.name}</button>:<button disabled={busy||!s.connected} onClick={()=>act(()=>api.bind(selected.id))}>Liên kết Codex</button>}</div>}</section>
 <section><h2>3 · Công việc mới</h2>
 {bound&&<p>Đã liên kết với <strong>{bound.name}</strong> · {bound.role}. Để đổi Agent, gỡ liên kết rồi xác nhận liên kết mới.</p>}
 <label>Quy tắc và tiêu chí nghiệm thu<textarea rows={2} maxLength={500} disabled={busy} value={rule} onChange={e=>limit(e.target.value)}/></label>
 <label>Yêu cầu và nội dung cần xử lý<textarea rows={5} maxLength={4000} disabled={busy} value={brief} onChange={e=>write(e.target.value)}/></label>
 <p>Không nhập mật khẩu, khóa API hoặc dữ liệu sản xuất. Nội dung và kết quả được lưu cục bộ. Chỉ duyệt văn bản, không tự chạy lại hay merge.</p>
 <button className="live-primary" disabled={busy||!s.connected||!selected?.bound||!brief.trim()||!rule.trim()} onClick={()=>act(()=>api.submit(selected.id,brief.trim(),rule.trim(),crypto.randomUUID()))}>Xem lại và gửi</button></section>
 <section><h2>4 · Kết quả gần đây</h2>{!s.jobs.length&&<p>Chưa có lượt giao việc trực tiếp.</p>}
 {s.jobs.map(job=><details key={job.id} open={job.state==='review'}><summary>{job.label} · {labels[job.state]} · {new Date(job.created).toLocaleString('vi-VN')}</summary>
 <pre>{job.input}</pre><pre>{job.output}</pre>
 {job.state==='approved'&&<button disabled={busy||!!brief||job.output.length>4000} onClick={()=>write(job.output)}>Đưa kết quả vào yêu cầu trống</button>}
 {job.state==='review'&&<div className="live-row"><button disabled={busy} onClick={()=>act(()=>api.review(job.id,true))}>Duyệt kết quả</button><button disabled={busy} onClick={()=>act(()=>api.review(job.id,false))}>Yêu cầu làm lại</button></div>}</details>)}</section></div>;
}
