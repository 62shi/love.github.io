/* consent.js v28 — 0.6 同意引擎状态机：pending → approved|rejected|auto_approved|expired → decided
   矩阵先行；endsAt 绝对毫秒；手动优先；结果按 ownerKey 落库（群系统消息永不进私聊） */
(function(){
'use strict';
var A=window.APP;
var RESULT_TEXT={approved:'已同意',rejected:'已拒绝',auto_approved:'超时自动同意',expired:'已过期（结果丢弃）'};

/* 操作矩阵：需同意 / 发起方 / 受理方 / 结果发到 */
var FLOWS={
  iChangeTa:{need:1,initiator:'me',approver:'ta',to:'发起时所在会话',label:'我给 TA 换头像/昵称/状态/字体/朋友圈背景'},
  taChangeMe:{need:1,initiator:'ta',approver:'me',to:'我与该 TA 的私聊',label:'TA 给我换头像/昵称/状态'},
  letTaChoose:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'让他自己选'},
  letWhoChooseForMe:{need:1,initiator:'me',approver:'me',to:'发起会话',label:'让谁帮我选（需我同意）'},
  helpChange:{need:0,initiator:'me',approver:'—',to:'发起会话',label:'帮他换（不需同意）'},
  groupRename:{need:1,initiator:'me',approver:'members',to:'该群',label:'改群名'},
  groupAdd:{need:1,initiator:'me',approver:'members',to:'该群',label:'拉人'},
  groupKick:{need:1,initiator:'me',approver:'members',to:'该群',label:'踢人'},
  groupDelete2:{need:1,initiator:'me',approver:'members',to:'该群',label:'等他们同意后删除群'},
  unmute:{need:1,initiator:'被禁方',approver:'禁言发起方',to:'发起会话',label:'解除禁言'},
  mediaDelete:{need:1,initiator:'任一方',approver:'另一方',to:'发起会话',label:'素材删除'},
  distanceChange:{need:1,initiator:'任一方',approver:'另一方',to:'发起会话',label:'换距离'},
  moodChange:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'换心情'},
  statusChange:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'换状态'},
  fontChangeTa:{need:1,initiator:'ta',approver:'me',to:'我与该 TA 的私聊',label:'他们改字体（需我同意）'},
  bgChangeTa:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'我改他们的朋友圈背景'},
  bgChangeMe:{need:1,initiator:'ta',approver:'me',to:'我与该 TA 的私聊',label:'他们改我的朋友圈背景'},
  gameInvite:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'发送游戏邀请'},
  musicInvite:{need:1,initiator:'me',approver:'ta',to:'发起会话',label:'邀请一起听'},
  groupInviteMe:{need:1,initiator:'ta',approver:'me',to:'该私聊',label:'邀请我进群'}
};
A.CONSENT_FLOWS=FLOWS;

function idx(){ return A.g('consentIdx',{}); }
function setIdx(o){ A.setG('consentIdx',o); }
function bucket(key){ return A.LS.get(A.K.consent(key),[])||[]; }
function saveBucket(key,arr){ A.LS.set(A.K.consent(key),arr); }
function all(){ var o=idx(),out=[]; Object.keys(o).forEach(function(id){ var arr=bucket(o[id]);
  var r=arr.find(function(x){return x.id===id;}); if(r)out.push(r); }); return out; }
function byId(id){ var k=idx()[id]; if(!k)return null; return bucket(k).find(function(r){return r.id===id;})||null; }
function save(r){ var arr=bucket(r.ownerKey),i=arr.findIndex(function(x){return x.id===r.id;});
  if(i<0)arr.push(r); else arr[i]=r; saveBucket(r.ownerKey,arr);
  var o=idx(); o[r.id]=r.ownerKey; setIdx(o); }
function resolveKey(cfg){ if(cfg.ownerKey)return cfg.ownerKey;
  var act=A.active(); if(act.key)return act.key;
  var c=A.g('homeSlot1Cid',null)||(A.contacts()[0]||{}).id; return c?'p:'+c:null; }
function limitMs(v){ var d=A.def('consentLimitMin'),n=Number(v==null||v===''?d:v);
  if(!isFinite(n)||n<=0)n=d; n=Math.min(60,Math.max(1,Math.round(n))); return n; }

var timers={};
function clearT(id){ if(timers[id]){ clearTimeout(timers[id]); delete timers[id]; } }

function create(cfg){
  var flow=FLOWS[cfg.action]||{need:1,initiator:'me',approver:'ta',to:'发起会话',label:cfg.action};
  if(!flow.need){ if(cfg.apply)cfg.apply(); A.toast('已直接生效（该操作不需同意）','ok'); return {direct:true}; }
  var key=resolveKey(cfg); if(!key){ A.toast('没有可用的会话，结果无法落库','err'); return null; }
  var objKey=cfg.objKey||cfg.action;
  var dup=all().find(function(r){ return r.ownerKey===key&&r.objKey===objKey&&r.action===cfg.action&&r.status==='pending'; });
  if(dup){ A.toast('已有待同意申请','warn'); return null; }
  var mins=limitMs(cfg.limitMin),now=A.now();
  var r={id:A.uid('cs'),ownerKey:key,objKey:objKey,action:cfg.action,label:cfg.label||flow.label,
    initiator:cfg.initiator||flow.initiator,approver:cfg.approver||flow.approver,to:flow.to,
    status:'pending',final:'',createdAt:now,endsAt:now+mins*60000,limitMin:mins,decidedAt:0,usedMs:0,
    mine:!!cfg.mine,payload:cfg.payload||{},apply:null};
  save(r);
  /* 我发出的申请：无提醒、只显示「我发送了一条信息」；收到的才提醒 */
  if(r.mine){ A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'我发送了一条信息'})); }
  else { if(A.isCurrent(key))A.toast('收到一条待同意申请'); else A.addUnread(key); }
  timers[r.id]=setTimeout(function(){ var cur=byId(r.id); if(cur&&cur.status==='pending')settle(cur,'auto_approved'); },mins*60000);
  if(A.isCurrent(key))A.emit('thread:render',key);
  A.emit('consent:changed',r);
  return r;
}

function pushResult(r){
  var key=r.ownerKey;
  /* ⑥ 群系统消息 ownerKey='g:<gid>'，永不写入任何私聊线程；A.appendMessage 会再校验一次 */
  if(key.slice(0,2)==='g:'){ var g=(A.groups()||[]).find(function(x){return x.id===key.slice(2);});
    if(!g){ r.final='expired'; r.status='decided'; r.decidedAt=A.now(); r.usedMs=r.decidedAt-r.createdAt; save(r); return; } }
  var sys=A.newMessage(key,{senderId:'system',type:'consent',text:RESULT_TEXT[r.final]||'已决定',
    durationText:'用时 '+A.fmtDur(r.usedMs),consentId:r.id,final:r.final});
  A.appendMessage(key,sys);
  /* 同意或拒绝都要有回复消息：TA 的话从 reply 库整条取，带来源，不生成 */
  var rep=A.pick('reply',A.parseKey(key).type==='private'?A.parseKey(key).id:'me');
  if(rep){ A.appendMessage(key,A.newMessage(key,{senderId:'ta',type:'text',text:rep.text,
    source:{lib:'reply',id:rep.id,text:rep.text}})); }
  else { A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'暂无可用字卡，请先添加'})); }
  if(r.final==='expired')return;
  if(r.onDecide)r.onDecide(r);
  if(A.isCurrent(key))A.emit('thread:render',key); else A.addUnread(key); // ⑤ 非当前会话只落库 + 累加未读
  A.emit('consent:decided',r);
}
function settle(r,final){
  var cur=byId(r.id); if(!cur||cur.status==='decided')return; // 手动优先：同秒已手动决定则跳过
  clearT(r.id);
  cur.status='decided'; cur.final=final; cur.decidedAt=A.now(); cur.usedMs=cur.decidedAt-cur.createdAt;
  save(cur); pushResult(cur);
}
function decide(id,choice){ var r=byId(id); if(!r){ A.toast('申请不存在','warn'); return; }
  if(r.status==='decided'){ A.toast('已决定','warn'); return; }
  clearT(id); r.status='decided'; r.final=choice; r.decidedAt=A.now(); r.usedMs=r.decidedAt-r.createdAt;
  save(r); pushResult(r); A.toast(choice==='approved'?'已同意':'已拒绝','ok'); }
function reapply(id){ var r=byId(id); if(!r)return; var n=create({action:r.action,objKey:r.objKey,label:r.label,
  ownerKey:r.ownerKey,mine:r.mine,limitMin:r.limitMin,initiator:r.initiator,approver:r.approver,payload:r.payload});
  if(n)A.toast('已重新发起并重置计时','ok'); }
function tick(){ var now=A.now(); all().forEach(function(r){ if(r.status==='pending'&&r.endsAt<=now)settle(r,'auto_approved'); }); }
A.listen('tick',tick);

/* 注册回调：同意/拒绝的副作用由发起方提供，decided 后执行一次 */
function attach(id,fn){ var r=byId(id); if(r){ r.onDecide=fn; save(r); } }

A.consent = {
  request:create, approve:function(id){decide(id,'approved');}, reject:function(id){decide(id,'rejected');},
  reapply:reapply, attach:attach, all:all, byId:byId,
  expire:function(id){ var r=byId(id); if(r&&r.status==='pending'){ r.endsAt=A.now(); save(r); settle(byId(id),'auto_approved'); } },
  pending:function(){ return all().filter(function(r){return r.status==='pending';}); },
  forOwner:function(key){ return all().filter(function(r){return r.ownerKey===key;}); },
  forHome:function(){ return all().filter(function(r){return r.status==='pending'&&!r.mine;}); },
  tick:tick, flows:FLOWS,
  card:function(r){
    var pending=r.status==='pending', dt=r.decidedAt?r.decidedAt-r.createdAt:A.elapsed(r.createdAt);
    return '<div class="setting" data-key="'+A.esc(r.ownerKey)+'"><div class="s-head"><div class="grow"><div class="s-label">'+A.esc(r.label)+'</div>'+
      '<div class="s-meta">发起：'+A.esc(r.initiator)+' · 受理：'+A.esc(r.approver)+' · 结果发到：'+A.esc(r.to)+
      ' · <span class="tag">'+A.esc(r.ownerKey)+'</span></div></div>'+
      '<span class="chip">'+(pending?'待同意':'已决定')+'</span></div>'+
      '<div class="s-meta" style="margin-top:8px">'+(pending?'剩余 <b data-countdown="'+r.endsAt+'">'+A.fmtDur(A.countdown(r.endsAt))+'</b>':
      '结果：'+A.esc(RESULT_TEXT[r.final]||'已决定'))+' · <span class="tiny">用时 '+A.fmtDur(dt)+'</span></div>'+
      (pending?'<div class="s-foot"><button class="btn sm primary" data-act="consent.approve" data-key="'+A.esc(r.ownerKey)+'" data-id="'+r.id+'" data-allow-stale="1">同意</button>'+
        '<button class="btn sm ghost" data-act="consent.reject" data-key="'+A.esc(r.ownerKey)+'" data-id="'+r.id+'" data-allow-stale="1">拒绝</button></div>':
       (r.final==='rejected'?'<div class="s-foot"><button class="btn sm line" data-act="consent.reapply" data-key="'+A.esc(r.ownerKey)+'" data-id="'+r.id+'" data-allow-stale="1">再次申请</button></div>':''))+
      '</div>';
  }
};
A.on('consent.approve',function(el,ds){ A.consent.approve(ds.id); A.closeModals(); A.render(); });
A.on('consent.reject',function(el,ds){ A.consent.reject(ds.id); A.closeModals(); A.render(); });
A.on('consent.reapply',function(el,ds){ A.consent.reapply(ds.id); A.closeModals(); A.render(); });
/* 主页可见的待同意条目；聊天 / 群聊界面不渲染（由各页面自行决定） */
A.on('consent.showAll',function(){ A.closeModals(); A.modal({title:'待同意与已决定',
  body:A.consent.all().slice().reverse().map(A.consent.card).join('')||'<div class="empty">暂无申请</div>',
  actions:[{label:'关闭',cls:'primary'}]}); });
})();
