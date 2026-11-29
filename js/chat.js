/* chat.js v28 — 联系人 / 私聊 / 群聊 / 八宫格 / 禁言 / 主动消息补投 / 消息类型
   0.2：所有读写带 sessionKey；ownerKey 双保险；草稿/未读/滚动/倒计时按 key 分开 */
(function(){
'use strict';
var A=window.APP;

/* ================= 联系人辅助 ================= */
A.ensureMomentProfile = function(cid){ var m=A.g('momentBg',{}); if(!m[cid]){ m[cid]=''; A.setG('momentBg',m); }
  var s2=A.g('homeSlot2Cid',null); if(!s2){ A.setG('homeSlot2Cid',cid); } };
A.pickAvatar = function(cid,who){ var c=A.contact(cid),lib=c.avatarLib||[];
  if(!lib.length){ A.toast('头像库为空，请先到「设置 → 昵称与头像」添加一组','warn'); return; }
  var pair=lib[A.randomIndex(lib.length)].pair;
  A.saveContact(cid,{avatars:{ta:pair.ta,me:pair.me}}); A.toast('已按两人一组更换头像','ok'); };
function cname(cid){ var c=A.contacts().find(function(x){return x.id===cid;}); return c?c.name:'已删除联系人'; }
function avatarOf(key,sender){ var p=A.parseKey(key);
  if(p.type==='group'){ var g=A.group(p.id),mem=(g.members||[]).find(function(m){return m.memberId===sender;}); return mem?mem.name:'成员'; }
  var c=A.contact(p.id),pair=c.avatars||{}; return sender==='me'?pair.me||'我':pair.ta||c.partnerName||'TA'; }
function avatarMedia(key,sender){ var p=A.parseKey(key); if(p.type!=='private')return '';
  var c=A.contact(p.id),pair=c.avatars||{}; return sender==='me'?pair.me:pair.ta; }

/* ================= 消息渲染（1 分钟头像规则 + 来源 + 类型） ================= */
A.renderMsgs = function(key){
  var ms=A.visibleMessages(key), isGroup=A.parseKey(key).type==='group', gapMs=A.g('avatarGapSec',60)*1000,
      always=A.g('alwaysShowAvatar',0), out=[],prev=null;
  ms.forEach(function(m){
    if(m.type==='system'||m.type==='consent'){
      out.push('<div class="msg" style="justify-content:center"><div class="m-col" style="max-width:90%"><div class="bubble system">'+A.esc(m.text||'')+
        (m.durationText?'<div class="tiny">'+A.esc(m.durationText)+'</div>':'')+'</div></div></div>'); prev=m; return; }
    var dt=m.displayTime||m.timestamp, show=true;
    if(isGroup||always) show=true;
    else if(prev){ var pd=prev.displayTime||prev.timestamp;
      if(dt<pd) show=true;                       // 时间戳倒序一律显示
      else if(prev.senderId!==m.senderId) show=true; // 换人发言重新显示
      else if(Math.max(0,dt-pd)>gapMs) show=true;    // 超过 1 分钟必显示
      else show=false;
    }
    var me=m.senderId==='me',av=avatarMedia(key,m.senderId),avId=av||'';
    var inner='';
    if(m.revoked) inner='<span class="muted small">已撤回</span>';
    else if(m.type==='image') inner='<img class="m-img" data-media="'+A.esc(m.mediaId||'')+'" alt="图片" style="max-width:180px;border-radius:12px">';
    else if(m.type==='voice') inner='<span data-act="voice.play" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">🔊 语音 '+A.esc(m.durationText||'')+'</span>';
    else if(m.type==='emoji'||m.type==='sticker') inner='<span style="font-size:26px;line-height:1.3">'+A.esc(m.text)+'</span>';
    else if(m.type==='pat') inner='<span class="muted">拍了拍'+(me?'对方':'你')+'</span>';
    else if(m.type==='transfer'||m.type==='redpack') inner='<div style="min-width:150px"><div class="small">'+(m.type==='redpack'?'🧧 红包':'转账')+'</div><div class="big">'+A.money(m.amount)+'</div><div class="tiny muted">'+A.esc(m.text||'')+'</div>'+(m.claimed?'<div class="tiny">已领取</div>':'<button class="btn sm line" data-act="wallet.claim" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">领取</button>')+'</div>';
    else if(m.type==='share') inner='<div class="share-card" data-act="share.open" data-url="'+A.esc(m.url||'')+'"><div class="sc-thumb">🔗</div><div class="grow"><div class="title ell">'+A.esc(m.text||m.title||'分享卡片')+'</div><div class="tiny muted ell">'+A.esc(m.url||'')+'</div></div></div>';
    else if(m.type==='decision') inner='<div style="min-width:160px"><div class="small">决定</div><div>'+A.esc(m.text||'')+'</div>'+(m.options&&m.options.length?'<div class="tiny muted">'+m.options.map(A.esc).join(' / ')+'</div>':'')+(m.answer?'<div class="tiny">回答：'+A.esc(m.answer)+'</div>':'<button class="btn sm line" data-act="decision.answer" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">我来答</button>')+'</div>';
    else if(m.type==='groupInvite') inner='<div style="min-width:170px"><div class="small">群邀请卡片</div><div>'+A.esc(m.groupName||'')+'</div><div class="tiny muted">来自私聊 · 不含原群消息快照</div><div class="btn-row" style="padding:6px 0 0"><button class="btn sm primary" data-act="invite.accept" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">同意</button><button class="btn sm ghost" data-act="invite.reject" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">拒绝</button></div></div>';
    else inner=A.esc(m.text||'');
    var quote=m.quote?'<div class="tiny muted" style="border-left:2px solid var(--accent);padding-left:6px;margin-bottom:4px">引用：'+A.esc(m.quote.text||'')+'</div>':'';
    out.push('<div class="msg'+(me?' me':'')+'" data-mid="'+A.esc(m.id)+'">'+
      (show?'<div class="m-av">'+(avId?'<img class="av round" data-media="'+A.esc(avId)+'" alt="" style="width:32px;height:32px;border-radius:50%">':A.esc(avatarOf(key,m.senderId).slice(0,1)))+'</div>':'<div class="m-av hidden"></div>')+
      '<div class="m-col"><div class="bubble" data-act="msg.menu" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">'+quote+inner+'</div>'+
      '<div class="row" style="gap:6px"><span class="m-time">'+A.fmtTime(dt)+'</span>'+
      (m.source&&!me?'<span class="m-src" data-act="msg.source" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">来源</span>':'')+
      (m.durationText?'<span class="tiny muted">'+A.esc(m.durationText)+'</span>':'')+
      (isGroup&&m.senderName?'<span class="tiny muted">'+A.esc(m.senderName)+'</span>':'')+'</div></div></div>');
    prev=m;
  });
  return out.join('')||'<div class="empty"><span class="e-ico">🫧</span>还没有消息，发一句试试<br><span class="tiny">TA 的每句话都从本地字卡库整条取出</span></div>';
};
A.listen('thread:render',function(key){ if(key!==A.active().key)return;
  var p=A.nav.current().panel; if(p!=='chat'&&p!=='groupChat')return;
  var box=document.querySelector('#screen .msgs'); if(!box)return;
  box.innerHTML=A.renderMsgs(key); A.hydrateMedia(box); A.applyCardBg(box);
  box.scrollTop=A.getUI(key).scrollTop||0; refreshMuteFlag(key); });
A.listen('ui:load',function(o){ var ta=document.querySelector('#screen [data-draft]'); if(!ta)return;
  ta.value=o.ui.draft||''; try{ ta.setSelectionRange(o.ui.caret||0,o.ui.caret||0); }catch(e){} });

/* ================= 输入栏 ================= */
function inputBar(key,isGroup){ var p=A.parseKey(key),c=p.type==='private'?A.contact(p.id):null;
  var h=A.g('inputHeight',40),bg=A.g('inputBottomGap',10);
  var mic=!(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia);
  return '<div class="input-bar" style="padding-bottom:'+bg+'px">'+
    '<div class="ib-tools">'+
      '<button class="tool wide" data-act="grid.open" title="八宫格" style="font-size:13px">ᕑᗢᓫ</button>'+
      '<button class="tool" data-act="chat.image" data-key="'+A.esc(key)+'" title="发送图片">🖼</button>'+
      '<button class="tool" data-act="chat.emoji" data-key="'+A.esc(key)+'" title="表情">☺</button>'+
      '<button class="tool wide" data-act="chat.pat" data-key="'+A.esc(key)+'">拍一拍</button>'+
      (mic?'<button class="tool" data-act="chat.voice" data-key="'+A.esc(key)+'" title="语音">🎙</button>':'')+
      '<button class="tool wide" data-act="chat.more" data-key="'+A.esc(key)+'">引用/撤回</button>'+
      '<button class="tool wide" data-act="chat.continue" data-key="'+A.esc(key)+'">让梦角继续说</button>'+
    '</div><div class="ib-row"><textarea data-draft data-key="'+A.esc(key)+'" data-input="draft" placeholder="说点什么…" style="height:'+h+'px"></textarea>'+
    '<button class="send" data-act="chat.send" data-key="'+A.esc(key)+'">发送</button></div></div>';
}
A.on('@draft',function(el,ds){ var key=ds.key||A.active().key; if(!key)return;
  A.setUI(key,{draft:el.value,caret:el.selectionStart||0}); });   // 实时落盘，切会话草稿不丢

/* ================= 会话头 ================= */
function privateHead(key){ var cid=A.parseKey(key).id,c=A.contact(cid),pair=c.avatars||{};
  function side(who,name){ var id=who==='ta'?pair.ta:pair.me;
    return '<div class="dist-side'+(who==='me'?' right':'')+'">'+(id?'<img class="av" data-media="'+A.esc(id)+'" alt="">':'<div class="av">'+A.esc((name||'?').slice(0,1))+'</div>')+
      '<span class="dist-name" title="'+A.esc(name||'')+'">'+A.esc(name||'')+'</span></div>'; }
  return '<div class="chat-head"><div class="dist-bar" style="align-items:center;min-height:44px">'+
    side('ta',c.partnerName||c.name)+
    '<div class="dist-mid" data-act="distance.letChoose" data-key="'+A.esc(key)+'" title="距离由 🤍→距离 提供，我不能选">⌖ '+A.esc(c.distanceText||'距离')+'</div>'+
    side('me',c.myName||'我')+'</div>'+
    '<div class="row" style="justify-content:center;gap:6px;margin-top:2px"><span class="tiny muted">状态：'+A.esc(c.status||'在线')+'</span>'+
      '<button class="btn sm ghost" data-act="chat.switch" data-key="'+A.esc(key)+'">切换联系人</button></div></div>';
}
function groupHead(key){ var gid=A.parseKey(key).id,g=A.group(gid);
  return '<div class="chat-head"><div class="dist-bar" style="justify-content:center"><div class="title">'+A.esc(g.name||'群聊')+'</div></div>'+
    '<div class="row" style="justify-content:center;gap:6px"><button class="btn sm ghost" data-act="group.manage" data-key="'+A.esc(key)+'">本群管理</button>'+
    '<button class="btn sm ghost" data-act="group.mute" data-key="'+A.esc(key)+'">群禁言</button></div></div>'; }

/* ================= 禁言标识（只在该会话显示、可移动、每秒刷新） ================= */
function muteEndsAt(key){ var p=A.parseKey(key);
  if(p.type==='private'){ var c=A.contact(p.id); return c.mute&&c.mute.endsAt>A.now()?c.mute.endsAt:0; }
  var g=A.group(p.id),m=(g.mutes||[]).filter(function(x){return x.endsAt>A.now();});
  return m.length?Math.max.apply(null,m.map(function(x){return x.endsAt;})):0; }
function refreshMuteFlag(key){ var box=document.querySelector('#screen .msgs'); if(!box)return;
  var old=box.parentNode.querySelector('.mute-flag'); if(old)old.remove();
  if(key!==A.active().key)return; var ends=muteEndsAt(key); if(!ends)return;
  var d=document.createElement('div'); d.className='mute-flag'; d.setAttribute('data-countdown',ends);
  d.textContent='禁言中 · '+A.fmtDur(A.countdown(ends)); box.parentNode.appendChild(d);
  var pos=A.getUI(key).mutePos||{x:.08,y:.18},rect=box.parentNode.getBoundingClientRect();
  d.style.left=(pos.x*100)+'%'; d.style.top=(pos.y*100)+'%'; var st=null;
  d.addEventListener('pointerdown',function(e){ st={sx:e.clientX,sy:e.clientY,ox:pos.x,oy:pos.y}; d.setPointerCapture(e.pointerId); e.preventDefault(); });
  d.addEventListener('pointermove',function(e){ if(!st)return; pos.x=Math.min(.8,Math.max(.02,st.ox+(e.clientX-st.sx)/rect.width));
    pos.y=Math.min(.85,Math.max(.02,st.oy+(e.clientY-st.sy)/rect.height)); d.style.left=(pos.x*100)+'%'; d.style.top=(pos.y*100)+'%'; });
  d.addEventListener('pointerup',function(){ if(st){ st=null; A.setUI(key,{mutePos:{x:pos.x,y:pos.y}}); } });
  d.addEventListener('click',function(){ A.toast('禁言剩余 '+A.fmtDur(A.countdown(ends))); });
}

/* ================= 页面：联系人列表 ================= */
A.page('contacts',{render:function(wrap){ wrap.innerHTML=A.pageShell('聊天',{sub:'多个梦角 · 各自独立',
  right:'<button class="icon-btn" data-act="grid.open" title="八宫格" style="font-size:12px">ᕑᗢᓫ</button>'})+
  '<div class="scroll"><div class="btn-row"><button class="btn primary" data-act="contact.add">＋ 新建联系人</button>'+
  '<button class="btn ghost" data-act="recycle.open" data-kind="contacts">回收站</button></div>'+
  (A.contacts().length?A.contacts().map(function(c){ var key='p:'+c.id,n=A.unread(key);
    var last=A.visibleMessages(key).filter(function(m){return m.type!=='system';}).slice(-1)[0];
    return '<div class="list-item" data-act="contact.open" data-cid="'+A.esc(c.id)+'"><div class="av round">'+
      (c.avatars&&c.avatars.ta?'<img class="av round" data-media="'+A.esc(c.avatars.ta)+'" alt="" style="width:42px;height:42px">':A.esc(c.name.slice(0,1)))+'</div>'+
      '<div class="grow"><div class="title">'+A.esc(c.name)+'</div><div class="small muted ell">'+(last?A.esc((last.text||'[图片]').slice(0,20)):'还没有消息')+'</div></div>'+
      (n?'<span class="badge" data-unread-for="'+A.esc(key)+'">'+n+'</span>':'')+
      '<button class="btn sm ghost" data-act="contact.rename" data-cid="'+A.esc(c.id)+'">改名</button>'+
      '<button class="btn sm ghost" data-act="contact.del" data-cid="'+A.esc(c.id)+'">删除</button></div>'; }).join(''):
    '<div class="empty">还没有联系人，点「新建联系人」添加</div>')+
  '<div class="hint">共用：字卡库 / 表情库 / 素材库 / 主题 / 字体。独立：昵称、头像、状态、距离、聊天记录、统计、聊天背景、禁言、草稿、未读、滚动位置。</div></div>';
  A.setFab('contacts',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.16}}]); }});

/* ================= 页面：私聊 ================= */
A.page('chat',{render:function(wrap,params){
  var key=params.key||A.active().key; if(!key){ wrap.innerHTML='<div class="empty">未选择会话</div>'; return; }
  var cid=A.parseKey(key).id,c=A.contact(cid),bg=c.chatBg||'';
  wrap.innerHTML=privateHead(key)+'<div class="msgs"'+bgAttr2(bg)+'>'+A.renderMsgs(key)+'</div>'+inputBar(key,false);
  A.applyCardBg(wrap); A.hydrateMedia(wrap);
  var ta=wrap.querySelector('[data-draft]'),u=A.getUI(key); ta.value=u.draft||'';
  try{ ta.setSelectionRange(u.caret||0,u.caret||0); }catch(e){}
  var box=wrap.querySelector('.msgs'); box.addEventListener('scroll',function(){ A.setUI(key,{scrollTop:box.scrollTop}); },{passive:true});
  box.scrollTop=u.scrollTop||0; refreshMuteFlag(key);
  A.clearUnread(key);   // 未读计数点进会话清零，不逐条计
  A.setFab('chat',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.16}}]);
}});
function bgAttr2(id){ return id?' data-cardbg="'+A.esc(id)+'"':''; }

/* ================= 页面：群列表 ================= */
A.page('groups',{render:function(wrap){ var mine=A.groups().filter(function(g){return g.mine;}),owned=A.groups().filter(function(g){return !g.mine;});
  function list(arr){ return arr.length?arr.map(function(g){ return '<div class="list-item" data-act="group.open" data-gid="'+A.esc(g.id)+'"><div class="av">群</div>'+
    '<div class="grow"><div class="title">'+A.esc(g.name)+'</div><div class="small muted">'+(g.members||[]).length+' 位成员</div></div>'+
    (A.unread('g:'+g.id)?'<span class="badge">'+A.unread('g:'+g.id)+'</span>':'')+'</div>'; }).join(''):'<div class="empty" style="padding:20px">暂无</div>'; }
  wrap.innerHTML=A.pageShell('群聊',{right:'<button class="btn sm primary" data-act="group.create">＋ 新建群聊</button>'})+
    '<div class="tabs"><span class="tab on">我的群聊</span><span class="tab">拥有群聊</span></div>'+
    '<div class="scroll"><div class="section-h">我的群聊（我建的）</div>'+list(mine)+
    '<div class="section-h">拥有群聊（他们邀请我进的）</div>'+list(owned)+
    '<div class="hint">群成员上限 '+A.g('groupMemberMax',20)+' 位；每位成员 memberId 独立；顶部只显示群名，无距离栏 / 昵称 / 状态栏。</div></div>';
  A.setFab('groups',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.16}}]); }});

/* ================= 页面：群聊 ================= */
A.page('groupChat',{render:function(wrap,params){
  var key=params.key||A.active().key; if(!key){wrap.innerHTML='<div class="empty">未选择会话</div>';return;}
  var g=A.group(A.parseKey(key).id),bg=g.bg||'';
  wrap.innerHTML=groupHead(key)+'<div class="msgs"'+bgAttr2(bg)+'>'+A.renderMsgs(key)+'</div>'+inputBar(key,true);
  A.applyCardBg(wrap); A.hydrateMedia(wrap);
  var ta=wrap.querySelector('[data-draft]'),u=A.getUI(key); ta.value=u.draft||''; try{ta.setSelectionRange(u.caret||0,u.caret||0);}catch(e){}
  var box=wrap.querySelector('.msgs'); box.addEventListener('scroll',function(){A.setUI(key,{scrollTop:box.scrollTop});},{passive:true});
  box.scrollTop=u.scrollTop||0; refreshMuteFlag(key); A.clearUnread(key);
  A.setFab('groupChat',[{key:'back',icon:'←',act:'nav.home1',def:{x:.06,y:.16}}]);  // 退出直接回主页 1，无「退出群聊」按钮
}});

/* ================= 联系人群聊操作 ================= */
A.on('contact.open',function(el,ds){ var key='p:'+ds.cid; A.openSession(key); A.nav.push('chat',{key:key},{backTarget:'prev'}); });
A.on('contact.add',function(){ A.formModal({title:'新建联系人',fields:[{key:'name',label:'昵称',type:'text',value:'新的梦角'}],
  onSubmit:function(v){ var cid=A.addContact(v.name||'新的梦角'); A.ensureMomentProfile(cid);
    A.toast('已新建；槽位 2 与空朋友圈已自动分配','ok'); A.render(); }}); });
A.on('contact.rename',function(el,ds){ var c=A.contact(ds.cid);
  A.formModal({title:'改名',fields:[{key:'name',label:'昵称',type:'text',value:c.name}],onSubmit:function(v){
    var list=A.g('contacts',[]); var x=list.find(function(o){return o.id===ds.cid;}); if(x)x.name=v.name; A.setG('contacts',list);
    A.saveContact(ds.cid,{name:v.name}); A.toast('顶部距离栏已同步','ok'); A.render(); }}); });
A.on('contact.del',function(el,ds){ A.confirm('删除后进入回收站（可恢复），其数据不会串给其他联系人。确认删除？',function(){
  var list=A.g('contacts',[]),i=list.findIndex(function(o){return o.id===ds.cid;}); if(i<0)return;
  var o=list.splice(i,1)[0]; A.setG('contacts',list); A.toRecycle('contacts',o);
  if(A.g('homeSlot1Cid')===ds.cid)A.setG('homeSlot1Cid',null);
  if(A.g('homeSlot2Cid')===ds.cid)A.setG('homeSlot2Cid',null);
  /* 删除联系人：其朋友圈动态软删进回收站，不再出现在任何视图；会话/统计按有效会话过滤 */
  var ms=A.g('moments',[]); ms.forEach(function(m){ if(m.authorId===ds.cid&&!m.deletedAt){ m.deletedAt=A.now(); A.toRecycle('moments',m); } });
  A.setG('moments',ms);
  A.toast('已移入回收站；会话、统计、情话、朋友圈都不再出现该联系人','ok'); A.render(); }); });
A.on('chat.switch',function(){ A.nav.push('contacts',{},{backTarget:'prev'}); });
A.on('recycle.open',function(el,ds){ var kind=ds.kind||'contacts',r=A.recycle(),arr=r[kind]||[];
  A.modal({title:'回收站',body:arr.length?arr.map(function(o,i){ return '<div class="list-item"><div class="grow small">'+A.esc(o.name||o.id)+'</div>'+
    '<button class="btn sm line" data-act="recycle.restore" data-kind="'+kind+'" data-i="'+i+'">恢复</button></div>'; }).join(''):'<div class="empty">回收站是空的</div>',
    actions:[{label:'关闭',cls:'primary'}]}); });
A.on('recycle.restore',function(el,ds){ A.toast(A.restore(ds.kind,+ds.i)?'已恢复':'恢复失败','ok'); A.render(); });

/* ================= 消息发送与类型 ================= */
function sendText(key,text,extra){ text=(text||'').trim(); if(!text){A.toast('请输入内容','warn');return;}
  A.appendMessage(key,A.newMessage(key,Object.assign({senderId:'me',type:'text',text:text},extra||{})));
  var u=A.getUI(key); A.setUI(key,{draft:'',caret:0,scrollTop:999999});
  var ta=document.querySelector('#screen [data-draft]'); if(ta)ta.value=''; A.emit('thread:render',key); }
A.on('chat.send',function(el,ds){ var ta=document.querySelector('#screen [data-draft]');
  var q=A.getUI(ds.key).quote; if(q){ A.setUI(ds.key,{quote:null}); sendText(ds.key,ta?ta.value:'',{quote:q}); }
  else sendText(ds.key,ta?ta.value:''); });
A.on('chat.continue',function(el,ds){ A.taSay(ds.key); });
A.on('chat.emoji',function(el,ds){ var rec=A.pick('emoji',A.parseKey(ds.key).id); if(!rec){A.noLibTip('emoji');return;}
  A.appendMessage(ds.key,A.newMessage(ds.key,{senderId:'me',type:'emoji',text:rec.text,source:{lib:'emoji',id:rec.id,text:rec.text}})); A.emit('thread:render',ds.key); });
A.on('chat.pat',function(el,ds){ A.appendMessage(ds.key,A.newMessage(ds.key,{senderId:'me',type:'pat',text:'拍一拍'})); A.emit('thread:render',ds.key); });
function pickImage(key,kind){ var input=document.createElement('input'); input.type='file'; input.accept='image/*';
  input.addEventListener('change',function(){ var f=input.files&&input.files[0]; if(!f)return;
    A.readFile(f).then(A.media.save).then(function(id){ if(!id)return;
      A.appendMessage(key,A.newMessage(key,{senderId:'me',type:'image',mediaId:id,text:'[图片]'}));
      if(kind)A.addLib('media',{type:'image',text:'添加的图片',mediaId:id,source:'我添加'});
      A.emit('thread:render',key); A.toast('图片已单独存入媒体库','ok'); }); }); input.click(); }
A.on('chat.image',function(el,ds){ pickImage(ds.key,false); });
A.on('chat.more',function(el,ds){ var key=ds.key,ms=A.visibleMessages(key).filter(function(m){return m.senderId==='me'&&!m.revoked;}).slice(-6);
  A.modal({title:'引用 / 撤回',body:ms.length?ms.map(function(m){ return '<div class="list-item"><div class="grow small ell">'+A.esc(m.text||'[消息]')+'</div>'+
    '<button class="btn sm ghost" data-act="msg.quote" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">引用</button>'+
    '<button class="btn sm ghost" data-act="msg.revoke" data-id="'+A.esc(m.id)+'" data-key="'+A.esc(key)+'">撤回</button></div>'; }).join(''):'<div class="empty">暂无可引用消息</div>',
    actions:[{label:'关闭',cls:'primary'}]}); });
A.on('msg.quote',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m)return;
  A.setUI(ds.key,{quote:{id:m.id,text:m.text}}); A.closeModals(); A.toast('已引用，下一条发送会带上','ok'); });
A.on('msg.revoke',function(el,ds){ A.updateMessage(ds.key,ds.id,{revoked:1}); A.closeModals(); A.emit('thread:render',ds.key); A.toast('已撤回','ok'); });
A.on('msg.menu',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m)return;
  A.modal({title:'消息操作',body:'<div class="kv"><span>内容</span><span>'+A.esc(m.text||'')+'</span></div>'+
    '<div class="kv"><span>ownerKey</span><code>'+A.esc(m.ownerKey)+'</code></div>'+
    (m.source?'<div class="kv"><span>来源</span><code>'+A.esc(m.source.lib+' #'+m.source.id)+'</code></div>':''),
    actions:[{label:'查看来源',cls:'ghost',fn:function(){ if(m.source)A.sourceModal(m.source); else A.toast('这条是我发的，无来源记录'); return true; }},
      {label:'收藏',cls:'ghost',fn:function(){ var s=A.g('stats',{favorites:[]}); if(s.favorites.indexOf(m.id)<0)s.favorites.push(m.id); A.setG('stats',s); A.toast('已收藏','ok'); }},
      {label:'关闭',cls:'primary'}]}); });
/* 引用发送已合并进 chat.send：发送时读取 ui[key].quote 并附带，不生成新句子 */
/* 语音：录音 → 试听 → 发送；无麦克风权限时按钮已隐藏；文件单独存 */
A.on('chat.voice',function(el,ds){ var key=ds.key,max=A.g('voiceMaxSec',60),tid=null;
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){A.toast('无麦克风权限，已隐藏该按钮','warn');return;}
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    var rec=null,chunks=[],started=A.now(); try{ rec=new MediaRecorder(stream); }catch(e){ stream.getTracks().forEach(function(t){t.stop();}); A.toast('此设备不支持录音','warn'); return; }
    rec.ondataavailable=function(e){chunks.push(e.data);};
    rec.onstop=function(){ if(tid)clearTimeout(tid); stream.getTracks().forEach(function(t){t.stop();});
      var blob=new Blob(chunks,{type:rec.mimeType||'audio/webm'});
      A.readFile(blob).then(function(u){ var audio=new Audio(u);
        A.modal({title:'试听录音',desc:'时长上限 '+max+' 秒（设置里可调）',body:'<div class="hint">点「试听」播放，确认后再发送；录音文件单独存。</div>',
          actions:[{label:'试听',cls:'ghost',fn:function(){ audio.currentTime=0; audio.play(); return true; }},
            {label:'发送',cls:'primary',fn:function(){ A.media.save(u).then(function(id){ if(!id)return;
              A.appendMessage(key,A.newMessage(key,{senderId:'me',type:'voice',mediaId:id,text:'[语音]',durationText:'时长 '+Math.round((A.now()-started)/1000)+' 秒'}));
              A.emit('thread:render',key); A.toast('语音已单独存入媒体库','ok'); }); }},
            {label:'取消',cls:'ghost'}]}); }); };
    rec.start(); tid=setTimeout(function(){ if(rec.state!=='inactive')rec.stop(); },max*1000);
    A.modal({title:'正在录音',desc:'最长 '+max+' 秒，到时自动结束并进入试听。',
      actions:[{label:'结束并试听',cls:'primary',fn:function(){ if(rec.state!=='inactive')rec.stop(); }}]});
  }).catch(function(){ A.toast('麦克风权限被拒绝，已隐藏该按钮','warn'); }); });
A.on('voice.play',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m||!m.mediaId)return;
  A.media.url(m.mediaId).then(function(u){ if(u)new Audio(u).play(); else A.toast('语音文件已丢失','err'); }); });

/* ================= 距离：我无法选，只能他们选或补充 ================= */
A.on('distance.letChoose',function(el,ds){ var key=ds.key,cid=A.parseKey(key).id;
  A.modal({title:'距离',desc:'距离由 🤍→距离 提供，我不能选，只能他们选或补充；换距离需他们同意。',
    body:'<div class="kv"><span>当前</span><b>'+A.esc(A.contact(cid).distanceText||'距离')+'</b></div>'+
      '<div class="btn-row" style="padding:8px 0 0;flex-direction:column;align-items:stretch">'+
      '<button class="btn ghost" data-act="distance.ask" data-key="'+A.esc(key)+'">让他们选 / 补充（限时申请）</button>'+
      '<button class="btn ghost" data-act="distance.add" data-key="'+A.esc(key)+'">补充一条距离文字到库</button></div>',
    actions:[{label:'关闭',cls:'primary'}]}); });
A.on('distance.add',function(el,ds){ A.formModal({title:'补充距离文字',fields:[{key:'text',label:'原文',type:'text'}],
  onSubmit:function(v){ if(!v.text.trim())return true; A.addLib('distance',{text:v.text.trim(),source:'我添加'}); A.toast('已补充','ok'); }}); });
A.on('distance.ask',function(el,ds){ var key=ds.key,cid=A.parseKey(key).id,pool=A.lib('distance',cid);
  if(!pool.length){A.toast('暂无可用字卡，请先添加','warn');return;}
  var r=A.consent.request({action:'distanceChange',objKey:'distance:'+cid,label:'换距离',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(){ var rec=pool[A.randomIndex(pool.length)];
    A.saveContact(cid,{distanceText:rec.text});
    A.appendMessage(key,A.newMessage(key,{senderId:'ta',type:'text',text:rec.text,source:{lib:'distance',id:rec.id,text:rec.text}}));
    A.toast('距离已更新','ok'); A.render(); }); });

/* ================= 私聊禁言 ================= */
A.on('mute.apply',function(el,ds){ var key=ds.key,cid=A.parseKey(key).id,c=A.contact(cid),max=A.g('muteMaxMin',30);
  A.formModal({title:'私聊禁言',desc:'最长 '+max+' 分钟；多个禁言叠加取最晚到期时间；倒计时只在该私聊显示。',
    fields:[{key:'who',label:'禁言谁',type:'select',options:['我','TA'],value:'TA'},
      {key:'min',label:'时长（分钟）',type:'number',value:5,'default':5,hint:'1–'+max+'，超出按 '+max+' 处理'}],
    onSubmit:function(v){ var m=Math.min(max,Math.max(1,Number(v.min)||5)),ends=A.now()+m*60000;
      var old=c.mute&&c.mute.endsAt>A.now()?c.mute.endsAt:0;
      A.saveContact(cid,{mute:{by:v.who,endsAt:Math.max(old,ends),requests:c.mute&&c.mute.requests||[]}});
      A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'禁言已生效（'+v.who+' · '+m+' 分钟）'}));
      A.toast('禁言已生效','ok'); A.emit('thread:render',key); }}); });
A.on('mute.unmute',function(el,ds){ var key=ds.key,cid=A.parseKey(key).id,c=A.contact(cid),m=c.mute||{},cd=A.g('muteCooldownSec',30)*1000;
  if(!m.endsAt||m.endsAt<=A.now()){A.toast('当前没有生效的禁言','warn');return;}
  if(m.lastRequestAt&&A.now()-m.lastRequestAt<cd){A.toast('冷却中，请 '+A.fmtDur(cd-(A.now()-m.lastRequestAt))+' 后再试','warn');return;}
  m.lastRequestAt=A.now(); A.saveContact(cid,{mute:m});
  var r=A.consent.request({action:'unmute',objKey:'unmute:'+cid,label:'申请解除禁言',ownerKey:key,mine:false,
    initiator:'被禁方',approver:'禁言发起方（'+A.esc(m.by||'TA')+'）',limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){
    A.saveContact(cid,{mute:null}); A.toast('禁言已解除','ok'); refreshMuteFlag(key); A.render(); } }); });
A.on('mute.status',function(el,ds){ var key=ds.key,ends=muteEndsAt(key);
  A.toast(ends?'禁言剩余 '+A.fmtDur(A.countdown(ends)):'当前无禁言',ends?'':'ok'); });

/* ================= 群：创建 / 管理 / 拉踢 / 改名 / 删群 / 邀请卡 ================= */
A.on('group.create',function(){ A.formModal({title:'新建群聊',fields:[{key:'name',label:'群名',type:'text',value:'我们的群'}],
  onSubmit:function(v){ var gid=A.addGroup(v.name||'我们的群','me',true); A.toast('已创建，进「我的群聊」','ok'); A.render(); }}); });
A.on('group.open',function(el,ds){ var key='g:'+ds.gid; A.openSession(key); A.nav.push('groupChat',{key:key},{backTarget:'prev'}); });
A.on('group.manage',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id,g=A.group(gid),max=A.g('groupMemberMax',20);
  A.modal({title:'本群管理',desc:'群名：'+A.esc(g.name||'')+' · 成员 '+(g.members||[]).length+'/'+max+' · 群系统消息只落在 '+A.esc(key),
    body:'<div class="btn-row" style="padding:0;flex-direction:column;align-items:stretch">'+
      '<button class="btn ghost" data-act="group.rename" data-key="'+A.esc(key)+'">改群名（需他们同意）</button>'+
      '<button class="btn ghost" data-act="group.addMember" data-key="'+A.esc(key)+'">拉人 / 邀请谁（需同意）</button>'+
      '<button class="btn ghost" data-act="group.kick" data-key="'+A.esc(key)+'">踢人（需同意）</button>'+
      '<button class="btn ghost" data-act="group.inviteCard" data-key="'+A.esc(key)+'">在私聊里发邀请我进群卡片</button>'+
      '<button class="btn ghost" data-act="group.del1" data-key="'+A.esc(key)+'">① 直接删除群（二次确认）</button>'+
      '<button class="btn ghost" data-act="group.del2" data-key="'+A.esc(key)+'">② 等他们同意后删除群</button></div>',
    actions:[{label:'关闭',cls:'primary'}]}); });
function groupConsent(key,action,label,apply){ var r=A.consent.request({action:action,objKey:action+':'+key,label:label,ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved')apply(); }); }
A.on('group.rename',function(el,ds){ var key=ds.key,g=A.group(A.parseKey(key).id);
  A.formModal({title:'改群名',fields:[{key:'name',label:'新群名',type:'text',value:g.name}],onSubmit:function(v){
    if(!v.name.trim())return true; groupConsent(key,'groupRename','改群名',function(){ A.saveGroup(A.parseKey(key).id,{name:v.name.trim()});
      A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'群名已修改'})); A.render(); }); }}); });
A.on('group.addMember',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id,g=A.group(gid),max=A.g('groupMemberMax',20);
  if((g.members||[]).length>=max){A.toast('成员已达上限 '+max+' 人','warn');return;}
  var cs=A.contacts(); if(!cs.length){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'拉人 / 邀请谁',desc:'我拉人 / 成员互拉都需他们同意；不是我建的群，邀人需建群人同意。',
    fields:[{key:'cid',label:'选择成员（用那一位的字卡）',type:'select',options:cs.map(function(c){return {v:c.id,l:c.name};})}],
    onSubmit:function(v){ var c=cs.find(function(x){return x.id===v.cid;}); if(!c)return true;
      groupConsent(key,'groupAdd','拉人：'+c.name,function(){ var m=g.members||[]; m.push({memberId:A.uid('mem'),cid:c.id,name:c.name});
        A.saveGroup(gid,{members:m}); A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'已拉入 '+c.name})); A.render(); }); }}); });
A.on('group.kick',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id,g=A.group(gid),ms=g.members||[];
  if(!ms.length){A.toast('群内暂无可踢成员','warn');return;}
  A.formModal({title:'踢人',fields:[{key:'mid',label:'成员',type:'select',options:ms.map(function(m){return {v:m.memberId,l:m.name};})}],
    onSubmit:function(v){ var m=ms.find(function(x){return x.memberId===v.mid;}); if(!m)return true;
      groupConsent(key,'groupKick','踢人：'+m.name,function(){ A.saveGroup(gid,{members:ms.filter(function(x){return x.memberId!==v.mid;})});
        A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'已移出 '+m.name})); A.render(); }); }}); });
/* 邀请我进群：只在私聊里发卡片，带 targetGid，不含原群消息快照 */
A.on('group.inviteCard',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id,g=A.group(gid),cs=A.contacts();
  if(!cs.length){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'邀请我进群',fields:[{key:'cid',label:'发到哪个私聊',type:'select',options:cs.map(function(c){return {v:c.id,l:c.name};})}],
    onSubmit:function(v){ var pk='p:'+v.cid;       A.appendMessage(pk,A.newMessage(pk,{senderId:'ta',type:'groupInvite',
      text:'邀请你进群',groupName:g.name,targetGid:gid}));
      A.toast('邀请卡已发到该私聊（不含原群消息）','ok'); }}); });
A.on('invite.accept',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m||!m.targetGid)return;
  var src=A.group(m.targetGid),ng=A.addGroup(src.name||'邀请群',src.owner,false);  // 新的空群，消息完全隔离
  A.saveGroup(ng,{members:(src.members||[]).slice(),bg:''});
  A.updateMessage(ds.key,ds.id,{revoked:1,text:'已同意群邀请'});
  A.toast('已加入「拥有群聊」，新群是空的','ok'); A.emit('thread:render',ds.key); });
A.on('invite.reject',function(el,ds){ A.updateMessage(ds.key,ds.id,{revoked:1,text:'已拒绝群邀请'}); A.emit('thread:render',ds.key); A.toast('已拒绝','ok'); });
function softDeleteGroup(gid){ var list=A.g('groups',[]),i=list.findIndex(function(g){return g.id===gid;}); if(i<0)return;
  var o=list.splice(i,1)[0]; A.setG('groups',list); A.toRecycle('groups',o);
  A.setUI('g:'+gid,{unread:0,countdowns:[],consentQueue:[]}); A.LS.del('thread:g:'+gid); A.forgetThread('g:'+gid);
  A.toast('群已软删进回收站，未读 / 消息 / 禁言倒计时一并清理','ok'); }
A.on('group.del1',function(el,ds){ var gid=A.parseKey(ds.key).id;
  A.confirm('直接删除群（二次确认）：删除后进回收站，主页【群名】未读一并清理。确认？',function(){ softDeleteGroup(gid); A.nav.home1(); }); });
A.on('group.del2',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id;
  A.formModal({title:'等他们同意后删除群',fields:[{key:'min',label:'自定义限时（分钟）',type:'number',value:6,'default':6,hint:'空 / 0 / 负数按 6 分钟；1–60'}],
    onSubmit:function(v){ var r=A.consent.request({action:'groupDelete2',objKey:'delGroup:'+gid,label:'等他们同意后删除群',ownerKey:key,mine:true,limitMin:v.min});
      if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){
        var g=(A.groups()||[]).find(function(x){return x.id===gid;}); if(!g){ rr.final='expired'; return; } // 群已被删 → 结果丢弃
        softDeleteGroup(gid); } }); }}); });

/* ================= 群禁言 ================= */
A.on('group.mute',function(el,ds){ var key=ds.key,gid=A.parseKey(key).id,g=A.group(gid),max=A.g('muteMaxMin',30);
  A.formModal({title:'群聊禁言',desc:'他们之间互禁不需我同意；最长 '+max+' 分钟；叠加取最晚 endsAt；标识只在群聊界面。',
    fields:[{key:'who',label:'禁言对象',type:'text',value:'成员 A'},{key:'by',label:'发起方',type:'text',value:'成员 B'},
      {key:'min',label:'时长（分钟）',type:'number',value:5,'default':5}],
    onSubmit:function(v){ var m=Math.min(max,Math.max(1,Number(v.min)||5)),ends=A.now()+m*60000,ms=g.mutes||[];
      var ex=ms.find(function(x){return x.who===v.who;}); if(ex)ex.endsAt=Math.max(ex.endsAt,ends); else ms.push({who:v.who,by:v.by,endsAt:ends});
      A.saveGroup(gid,{mutes:ms}); A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'群禁言已生效（'+A.esc(v.who)+'）'}));
      A.toast('已生效','ok'); A.emit('thread:render',key); }}); });

/* ================= 八宫格 ᕑᗢᓫ ================= */
var GRID8=[{n:'朋友圈',p:'moments'},{n:'转账',a:'grid.transfer'},{n:'红包',a:'grid.redpack'},
  {n:'决定',p:'decisions'},{n:'分享',p:'shares'},{n:'听音乐',p:'music'},{n:'今日公告',a:'grid.announce'},
  {n:'视频通话',a:'grid.video'}];
A.page('grid',{render:function(wrap,params){
  wrap.innerHTML='<div class="topbar"><h1>ᕑᗢᓫ</h1></div>'+
    '<div class="scroll"><div class="grid8">'+GRID8.map(function(g){
      return '<div class="g8" data-act="'+(g.a||'grid.go')+'"'+(g.p?' data-panel="'+g.p+'"':'')+'><div class="g-ico" style="font-size:13px;font-weight:600">'+A.esc(g.n)+'</div></div>'; }).join('')+'</div>'+
    '<div class="hint">点任意一项进入；视频通话只做界面，点击会给出明确提示。</div></div>';
  A.setFab('grid',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.72}}]); }});
A.on('grid.open',function(){ A.nav.push('grid',{},{backTarget:A.g('gridBack','prev')}); });
A.on('grid.go',function(el,ds){ A.nav.push(ds.panel,{fromGrid:true},{backTarget:ds.panel==='moments'?'home1':'prev'}); });
A.on('grid.video',function(){ A.toast('纯静态站点不支持真实音视频传输（仅界面）','warn');
  A.modal({title:'视频通话',desc:'仅界面，无真实音视频传输，也不联网。',body:'<div class="empty">此功能为界面占位，不做音视频采集。</div>',actions:[{label:'知道了',cls:'primary'}]}); });
A.on('grid.announce',function(){ var key=A.active().key; if(!key){A.toast('请先进入一个会话','warn');return;}
  var rec=A.pick('cards',A.parseKey(key).type==='private'?A.parseKey(key).id:'me');
  if(!rec){A.toast('暂无可用字卡，请先添加','warn');return;}
  A.appendMessage(key,A.newMessage(key,{senderId:'system',type:'system',text:'今日公告：'+rec.text,source:{lib:'cards',id:rec.id,text:rec.text}}));
  A.toast('公告已从字卡库整条取出','ok'); A.emit('thread:render',key); });

/* ================= 主动消息补投（0.5 / 0.8 后台消息推送） ================= */
function deliverBacklog(from,to){ var max=A.g('proactiveMax',20),win=A.g('proactiveWindowMin',10)*60000,
  ch=A.g('proactiveChance',0.35),span=Math.min(to-from,Math.max(win,60000));
  var n=Math.min(max,Math.max(1,Math.floor((span/60000)*ch))); if(from<=0||span<30000)return 0;
  var plans=[]; for(var i=0;i<n;i++){ plans.push({endsAt:from+Math.floor(span*(i+1)/(n+1)),key:pickSessionKey()}); }
  plans.sort(function(a,b){return a.endsAt-b.endsAt;});
  plans.forEach(function(p){ if(!p.key)return; var rec=A.pick('cards',A.parseKey(p.key).type==='private'?A.parseKey(p.key).id:'me');
    if(!rec){ A.appendMessage(p.key,A.newMessage(p.key,{senderId:'system',type:'system',text:'暂无可用字卡，请先添加'})); return; }
    A.appendMessage(p.key,A.newMessage(p.key,{senderId:'ta',type:'text',text:rec.text,displayTime:p.endsAt,
      source:{lib:'cards',id:rec.id,text:rec.text}}));
    if(!A.isCurrent(p.key))A.addUnread(p.key); });   // ⑤ 非当前会话：只落库 + 累加未读
  if(A.g('notifyPerm','default')==='denied')A.toast('通知权限未开启 · 已用站内未读提示','warn');
  A.emit('thread:render',A.active().key); A.emit('unread:changed'); return plans.length; }
function pickSessionKey(){ var cs=A.contacts(),gs=A.groups(),pool=cs.map(function(c){return 'p:'+c.id;}).concat(gs.map(function(g){return 'g:'+g.id;}));
  return pool.length?pool[A.randomIndex(pool.length)]:null; }
A.listen('background',function(now){ A.setG('lastBackgroundAt',now); });
A.listen('foreground',function(now){ var from=A.g('lastBackgroundAt',0); if(!from)return;
  var n=deliverBacklog(from,now); A.setG('lastBackgroundAt',0); if(n)A.toast('回前台补投 '+n+' 条积压主动消息','ok'); });
A.on('proactive.simulate',function(){ var min=A.g('proactiveWindowMin',10);
  A.setG('lastBackgroundAt',A.now()-min*60000); var n=deliverBacklog(A.g('lastBackgroundAt'),A.now()); A.setG('lastBackgroundAt',0);
  A.toast('模拟离开 '+min+' 分钟后回来：补投 '+n+' 条','ok'); A.render(); });

/* ================= 禁言面板（主页 2 入口） ================= */
A.page('mutePanel',{render:function(wrap){ var cs=A.contacts(),gs=A.groups();
  wrap.innerHTML=A.pageShell('禁言',{sub:'私聊 / 群聊'})+'<div class="scroll">'+
    '<div class="section-h">私聊禁言（最长 '+A.g('muteMaxMin',30)+' 分钟）</div>'+
    (cs.length?cs.map(function(c){ var m=A.contact(c.id).mute,on=m&&m.endsAt>A.now();
      return '<div class="list-item"><div class="grow"><div class="title">'+A.esc(c.name)+'</div><div class="small muted">'+(on?'禁言中 · 剩余 <span data-countdown="'+m.endsAt+'">'+A.fmtDur(A.countdown(m.endsAt))+'</span>':'未禁言')+'</div></div>'+
      '<button class="btn sm ghost" data-act="mute.apply" data-key="p:'+A.esc(c.id)+'">禁言</button>'+
      (on?'<button class="btn sm line" data-act="mute.unmute" data-key="p:'+A.esc(c.id)+'">申请解除</button>':'')+'</div>'; }).join(''):'<div class="empty">暂无联系人</div>')+
    '<div class="section-h">群聊禁言</div>'+
    (gs.length?gs.map(function(g){ return '<div class="list-item"><div class="grow title">'+A.esc(g.name)+'</div>'+
      '<button class="btn sm ghost" data-act="group.mute" data-key="g:'+A.esc(g.id)+'">设置禁言</button></div>'; }).join(''):'<div class="empty">暂无群聊</div>')+
    '</div>'; A.setFab('mutePanel',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.16}}]); }});
})();
