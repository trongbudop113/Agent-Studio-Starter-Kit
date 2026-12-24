import {initFlutter,runFlutterTeam,reviewCode} from './flutter-team.mjs';
import {registryUuid} from '@agent-studio/database/registry-management-contract';
import {dialog,ipcMain,shell} from 'electron';
import {randomUUID} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {lstatSync,openSync,closeSync,constants} from 'node:fs';
import {join} from 'node:path';
import {AccountManager} from '@agent-studio/account-manager';
import {ProviderRegistry} from '@agent-studio/provider-sdk';
import {localCodex,profile} from './local-codex.mjs';
import {DOCUMENT_URL} from './policy.mjs';

const fields={flutter:['analyst','developer','tester','brief','rule','id'],read:[],login:[],status:[],bind:['agent'],unbind:['agent'],submit:['agent','brief','rule','id'],cancel:['id'],review:['id','accept']};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
function decode(wire){
 if(typeof wire!=='string'||Buffer.byteLength(wire)>32768)throw Error();
 const r=JSON.parse(wire);
 if(typeof r?.action!=='string'||!Object.hasOwn(fields,r.action))throw Error();
 const keys=fields[r.action];
 if(Object.keys(r).length!==keys.length+1||keys.some(k=>!Object.hasOwn(r,k)))throw Error();
 for(const key of keys){
  const v=r[key];
  if(key==='accept'){if(typeof v!=='boolean')throw Error();continue;}
  if(typeof v!=='string')throw Error();
  if(['agent','analyst','developer','tester'].includes(key)){if(!registryUuid(v))throw Error();continue;}
  if(key==='id'){if(!uuid.test(v))throw Error();continue;}
  if(!v.trim()||v.length>(key==='rule'?500:4000)||/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]|-----BEGIN .*PRIVATE KEY|sk-[a-z0-9_-]{20,}|bearer\s+\S+/i.test(v))throw Error();
 }
 return r;
}

export function liveSession({journal,projectHost,projectId,stateDirectory}){
 const file=join(stateDirectory,'personal-tasks.sqlite');
 closeSync(openSync(file,constants.O_CREAT|constants.O_RDWR|constants.O_NOFOLLOW,0o600));
 const stat=lstatSync(file);
 if(!stat.isFile()||stat.nlink!==1||stat.uid!==process.getuid()||(stat.mode&0o077))throw Error('PRIVATE_STORE_REQUIRED');
 const db=new DatabaseSync(file);
 db.exec(`CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,project TEXT,agent TEXT,binding TEXT,label TEXT,input TEXT,created INTEGER,state TEXT,output TEXT);
 UPDATE jobs SET state='interrupted' WHERE state='running'`);
 initFlutter(db);
 let teamStop=null,step=null;
 function stop(){
  if(teamStop){teamStop.abort();if(step)manager.cancel(step);return true;}
  return active?manager.cancel(active):false;
 }
 const registry=journal.registry;
 const account=()=>registry.listAccounts().find(a=>a.profileId===profile.id&&a.providerId===profile.providerId&&!a.archived);
 const providers=new ProviderRegistry(),manager=new AccountManager(journal,providers);
 let active=null,busy=false,connected=false,adapter,stage='';
 const authorized=()=>projectHost.authorize(projectId);
 const member=id=>{
  authorized();
  const agent=registry.getAgent(id),role=registry.getRole(agent.roleId);
  if(agent.archived||role.archived)throw Error();
  return {agent,role,binding:registry.activeBinding(id)};
 };
 function snapshot(){
  const project=projectHost.view(projectId),a=account();
  const available=project.registration==='registered';
  const members=available?registry.listAgents().filter(x=>!x.archived).map(x=>{
   const m=member(x.id);
   return {id:x.id,name:x.name,role:m.role.name,bound:!!a&&m.binding?.accountId===a.id};
  }):[];
  const jobs=available?db.prepare('SELECT id,label,input,created,state,output FROM jobs WHERE project=? ORDER BY created DESC LIMIT 30').all(projectId):[];
  return {ok:true,project:project.name,members,jobs,connected,stage,active,busy};
 }
 return {registryHost:{authorize:plan=>!busy&&plan.projectId===projectId&&plan.scope==='global'},attach(win){
  const wc=win.webContents;
  let generation=0;
  wc.on('did-start-navigation',()=>{generation++;if(active)stop();});
  wc.on('render-process-gone',()=>{generation++;if(active)stop();});
  win.on('close',e=>{if(busy){e.preventDefault();if(active)stop();}});
  win.once('closed',()=>{ipcMain.removeHandler('studio:personal');db.close();});
  ipcMain.handle('studio:personal',async(event,wire)=>{
   const epoch=generation,frame=event.senderFrame;
   const valid=()=>!win.isDestroyed()&&!wc.isDestroyed()&&wc===event.sender&&frame===wc.mainFrame&&frame?.url===DOCUMENT_URL&&generation===epoch;
   let owned=false;
   try{
    if(!valid())throw Error();
    const r=decode(wire);
    if(r.action==='read')return snapshot();
    if(r.action==='cancel')return {ok:r.id===active&&stop()};
    if(busy)return {ok:false};
    busy=owned=true;
    async function consent(message,detail,button){
     const start=performance.now();
     const answer=await dialog.showMessageBox(win,{message,detail,buttons:['Hủy',button],defaultId:0,cancelId:0,noLink:true});
     if(!valid()||performance.now()-start>120000||answer.response!==1)throw Error('CANCELLED');
    }
    if(r.action==='login'||r.action==='status'){
     if(r.action==='login')await consent('Kết nối Codex cá nhân?','Mở đăng nhập OpenAI chính thức. Codex quản lý phiên riêng trên máy. Chưa gửi công việc.','Tiếp tục');
     connected=false;stage='Đang kiểm tra Codex…';
     if(!adapter){
      const candidate=await localCodex(stateDirectory,url=>shell.openExternal(url));
      providers.register({id:profile.providerId,state:'enabled',policy:'verified',adapter:candidate});
      adapter=candidate;
     }
     if(!valid())throw Error();
     let a=account();
     if(r.action==='login'){
      stage='Hoàn tất đăng nhập trong trình duyệt…';
      a??=registry.createAccount({name:'Codex · ChatGPT',providerId:profile.providerId,profileId:profile.id});
      a=await manager.connectAccount(a.id);
     }else a=a?await manager.refreshAccount(a.id):await adapter.status(profile);
     connected=a.status==='ready'&&a.authenticated&&a.identityVerified&&!!account();
     return {ok:true,connected};
    }
    authorized();
    if(r.action==='flutter'){
     const a=account();
     if(!connected||!adapter||!a)throw Error('AUTH');
     teamStop=new AbortController();active=r.id;
     return await runFlutterTeam({db,registry,manager,member,projectId,authorized,adapter,account:a,consent,valid,
      signal:teamStop.signal,progress:(label,id)=>{stage=label;step=id;},
      pick:async root=>{
       const choice=await dialog.showOpenDialog(win,{title:'Chọn tệp Dart trong lib/ và test/ của dự án',defaultPath:root,
        filters:[{name:'Dart',extensions:['dart']}],properties:['openFile','multiSelections','dontAddToRecent']});
       if(choice.canceled)throw Error('CANCELLED');
       return choice.filePaths;
      }},r);
    }
    if(r.action==='review'){
     const job=db.prepare("SELECT * FROM jobs WHERE id=? AND project=? AND state='review'").get(r.id,projectId);
     if(!job)throw Error();
     const code=reviewCode(db,job,authorized().directory.path);
     if(job.label.startsWith('Flutter · ')&&!code)throw Error('STALE');
     if(code&&r.accept){
      await consent('Ghi bản diff đã kiểm thử vào dự án?',code.message+'\nChỉ áp dụng vào nhánh hiện tại. Không commit, merge hay triển khai.','Duyệt và áp dụng');
      authorized();
      const current=db.prepare("SELECT * FROM jobs WHERE id=? AND state='review'").get(r.id);
      if(!current||current.output!==job.output)throw Error('STALE');
      code.apply();
      return {ok:db.prepare("UPDATE jobs SET state='applied' WHERE id=? AND state='review'").run(r.id).changes===1};
     }
     await consent(r.accept?'Duyệt kết quả?':'Yêu cầu làm lại?',job.label+' · '+job.id+'\nChỉ lưu quyết định. Không gửi lại hay merge.',r.accept?'Duyệt':'Yêu cầu làm lại');
     authorized();
     return {ok:db.prepare("UPDATE jobs SET state=? WHERE id=? AND state='review'").run(r.accept?'approved':'changes',r.id).changes===1};
    }
    const m=member(r.agent),a=account(),label=m.agent.name+' · '+m.role.name;
    if(!a)throw Error();
    const fresh=()=>valid()&&JSON.stringify(member(r.agent))===JSON.stringify(m);
    if(r.action==='unbind'){
     if(m.binding?.accountId!==a.id)throw Error();
     await consent('Gỡ liên kết Codex?',label+'\nGiữ lịch sử và phiên đăng nhập.','Gỡ liên kết');
     if(!fresh())throw Error();
     registry.unbind(r.agent,m.binding.id);return {ok:true};
    }
    if(!connected||!adapter)throw Error();
    if(r.action==='bind'){
     if(m.binding)throw Error();
     await consent('Liên kết Codex với Agent?',label+'\nMỗi lần chạy cần xác nhận riêng.','Liên kết');
     if(!fresh())throw Error();
     registry.bind(r.agent,a.id,null,{approvalId:randomUUID(),policyRef:'personal-readonly-v1'});
     return {ok:true};
    }
    if(m.binding?.accountId!==a.id||db.prepare('SELECT 1 FROM jobs WHERE id=?').get(r.id))throw Error();
    const input='Vai trò: '+m.role.name+'\nChỉ trả lời bằng văn bản dựa trên nội dung được cung cấp.\nQuy tắc: '+r.rule+'\nYêu cầu: '+r.brief;
    await consent('Gửi công việc đến OpenAI qua Codex?',label+'\nCó thể sử dụng hạn mức. Lưu nội dung và kết quả trên máy. Không gửi thư mục dự án.\n\n'+input,'Gửi một lần');
    stage='Xác minh tài khoản…';
    const status=await manager.refreshAccount(a.id);
    connected=status.authenticated&&status.identityVerified&&status.status==='ready';
    if(!connected||!fresh())throw Error();
    db.prepare('INSERT INTO jobs VALUES(?,?,?,?,?,?,?,?,?)').run(r.id,projectId,r.agent,m.binding.id,label,input,Date.now(),'running','');
    active=r.id;stage='Codex đang xử lý…';
    let text='',state='failed';
    try{
     for await(const e of manager.execute({agentId:r.agent,projectId,taskId:r.id,executionId:r.id,input,
       trust:'untrusted',externalSandboxVerified:adapter.capabilities().sandbox===true,timeoutMs:300000,admissionGuard:fresh})){
      if(e.type==='message'){
       text+=e.text;
       if(text.length>64000){manager.cancel(r.id);break;}
       stage='Đang nhận kết quả · '+text.length+' ký tự';
      }else if(e.type==='completed'&&text.trim())state='review';
      else if(e.type==='error'){
       state=e.code==='RATE_LIMIT'?'quota':e.code==='CANCELLED'?'cancelled':'failed';
       if(e.code==='AUTH_REQUIRED')connected=false;
      }
     }
    }finally{
     db.prepare('UPDATE jobs SET output=?,state=? WHERE id=?').run(state==='review'?text:'',state,r.id);
    }
    return {ok:state==='review'};
   }catch(e){
    const errors={
     GIT:'Chọn thư mục gốc Git, có commit và nhánh làm việc riêng.',
     DIRTY:'Tệp đã thay đổi so với HEAD. Đã chặn ghi đè.',
     BRANCH:'Không ghi vào main, master, production hoặc release. Chạy lại trên nhánh riêng.',
     STALE:'Dự án hoặc bản duyệt đã thay đổi. Hãy chạy lại.',
     TEAM:'Chọn ba Agent với Role khác nhau và gỡ liên kết cá nhân trước khi chạy đội.',
     DEPS:'Cần flutter pub get trước khi chạy. Kiểm tra SDK và các gói phụ thuộc cục bộ.',
     SUITE:'Cần pubspec.yaml và test/*_test.dart được Git theo dõi tại thư mục dự án.',
     SELECTION:'Chọn từ 1 đến 10 tệp .dart do Git theo dõi, gồm ít nhất một tệp lib/.',
     LIMIT:'Nội dung vượt giới hạn. Hãy chọn ít tệp hơn.',
     EDIT:'Không thể xác thực chỉnh sửa. Bản gốc được giữ nguyên.',
     AUTH:'Kiểm tra lại phiên đăng nhập Codex.',
     LOCKED:'Không thể giải phóng liên kết. Đã dừng đội để giữ an toàn.',
     'sensitive-content':'Bị chặn vì phát hiện nội dung có thể nhạy cảm.',
     PATH:'Tệp không hợp lệ, quá lớn hoặc không có quyền đọc.',
     ENFORCEMENT_UNVERIFIED:'Không xác minh được sandbox. Đã chặn chạy.',UNSUPPORTED_PROTOCOL:'Phiên bản Codex CLI chưa tương thích.',ACCOUNT_SYNC_FAILED:'Không xác minh được phiên. Hãy đăng nhập lại và kiểm tra Codex.',REGISTRY_QUOTA_PAUSED:'Đã tạm dừng do hạn mức. Không tự đổi tài khoản.',INVALID_LAUNCH:'Không khởi động được Codex CLI đã xác minh.'};
    return {ok:false,cancelled:e.message==='CANCELLED',reason:Object.hasOwn(errors,e.message)?errors[e.message]:null};
   }
   finally{if(owned){teamStop=null;step=null;active=null;stage='';busy=false;}}
  });
 }};
}
