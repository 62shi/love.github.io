/* core.js v28 — 核心：闭包内 state / 存储 / sessionKey 双保险 / teardown / 定时器 / 导航栈 / FAB / 事件委托
   0.1 铁律：connect-src 'none'（index.html CSP）+ 全站无 fetch + 无生成式接口 + Math.random 仅用于抽索引/掷概率
   0.2 铁律：无模块级 currentMessages；threads 只在闭包内；所有读写签名带 sessionKey；ownerKey 双保险 */
(function(){
'use strict';
var A = window.APP = window.APP || {};
A.VERSION = 28;
A.pages = {}; A.handlers = {}; A.scoped = {}; A.listeners = {};

/* ---------- 基础工具 ---------- */
A.uid = function(p){ return p+'_'+Date.now().toString(36)+A.randomIndex(1e6).toString(36); };
A.randomIndex = function(n){ return Math.floor(Math.random()*n); };   // 仅抽索引
A.chance = function(p){ return Math.random() < p; };                    // 仅掷概率
A.esc = function(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); };
A.now = function(){ return Date.now(); };                                // 0.5 绝对毫秒
A.dayStart = function(ts){ var d=new Date(ts); d.setHours(0,0,0,0); return d.getTime(); };
A.daysBetween = function(a,b){ return Math.round((A.dayStart(b)-A.dayStart(a))/86400000); };
A.countdown = function(endsAt){ return Math.max(0,(endsAt||0)-A.now()); };// 倒计时
A.elapsed = function(startedAt){ return Math.max(0,A.now()-(startedAt||0)); };// 已用时
A.fmtDur = function(ms){ ms=Math.max(0,ms|0); var s=Math.floor(ms/1000),m=Math.floor(s/60),h=Math.floor(m/60),d=Math.floor(h/24);
  return d? d+'天'+(h%24)+'小时' : h? h+'小时'+(m%60)+'分' : m? m+'分'+(s%60)+'秒' : s+'秒'; };
A.fmtClock = function(ms){ var s=Math.floor(Math.max(0,ms)/1000),m=Math.floor(s/60); return String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); };
A.fmtTime = function(ts){ var d=new Date(ts),p=function(n){return String(n).padStart(2,'0');};
  return p(d.getMonth()+1)+'/'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes()); };
A.fmtDate = function(ts){ var d=new Date(ts),p=function(n){return String(n).padStart(2,'0');};
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); };
A.today = function(){ return A.dayStart(A.now()); };
A.money = function(n){ return '¥'+(Number(n)||0).toFixed(2); };

/* ---------- 轻量存储：配置与索引 ---------- */
var LS = {
  get:function(k,def){ try{ var v=localStorage.getItem(k); return v==null?def:JSON.parse(v); }catch(e){ return def; } },
  set:function(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }
    catch(e){ A.toast('写入失败：本地存储可能已满，请先到「设置 → 数据管理」导出备份','err'); return false; } },
  del:function(k){ try{ localStorage.removeItem(k); }catch(e){} },
  keys:function(prefix){ var o=[]; try{ for(var i=0;i<localStorage.length;i++){ var k=localStorage.key(i); if(!prefix||k.indexOf(prefix)===0)o.push(k); } }catch(e){} return o; },
  raw:function(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
};
A.LS = LS;

/* ---------- 大文件（图片/语音）分开存 IndexedDB，0.8 ---------- */
var IDB = {
  db:null,
  open:function(){ var self=this; return new Promise(function(res){ if(self.db)return res(self.db); var r;
    try{ r=indexedDB.open('zk_media_v28',1); }catch(e){ return res(null); }
    r.onupgradeneeded=function(){ try{ r.result.createObjectStore('files'); }catch(e){} };
    r.onsuccess=function(){ self.db=r.result; res(self.db); }; r.onerror=function(){ res(null); }; }); },
  put:function(id,val){ return this.open().then(function(db){ if(!db)return false; return new Promise(function(res){
    var t=db.transaction('files','readwrite'); t.objectStore('files').put(val,id); t.oncomplete=function(){res(true);}; t.onerror=function(){res(false);}; }); }); },
  get:function(id){ return this.open().then(function(db){ if(!db)return ''; return new Promise(function(res){
    var t=db.transaction('files','readonly'),q=t.objectStore('files').get(id); q.onsuccess=function(){res(q.result||'');}; q.onerror=function(){res('');}; }); }); },
  all:function(){ return this.open().then(function(db){ if(!db)return {}; return new Promise(function(res){
    var out={},t=db.transaction('files','readonly'),s=t.objectStore('files'),q=s.openCursor();
    q.onsuccess=function(e){ var c=e.target.result; if(c){ out[c.key]=c.value; c.continue(); }else res(out); }; q.onerror=function(){res(out);}; }); }); },
  del:function(id){ return this.open().then(function(db){ if(!db)return false; return new Promise(function(res){
    var t=db.transaction('files','readwrite'); t.objectStore('files').delete(id); t.oncomplete=function(){res(true);}; t.onerror=function(){res(false);}; }); }); }
};
A.media = {
  save:function(dataUrl){ var id=A.uid('media'); return IDB.put(id,dataUrl).then(function(ok){
    if(!ok){ A.toast('图片/语音保存失败，请先导出备份','err'); return null; } return id; }); },
  url:function(id){ return id?IDB.get(id):Promise.resolve(''); },
  remove:function(id){ return IDB.del(id); }
};
A.hydrateMedia = function(root){
  (root||document).querySelectorAll('[data-media]').forEach(function(el){ var id=el.getAttribute('data-media');
    A.media.url(id).then(function(u){ if(!u)return; if(el.tagName==='IMG')el.src=u; else el.style.backgroundImage='url('+JSON.stringify(u).slice(1,-1)+')'; }); });
};
A.readFile = function(file){ return new Promise(function(res){ var r=new FileReader(); r.onload=function(){res(r.result);}; r.onerror=function(){res('');}; r.readAsDataURL(file); }); };

/* ---------- 键名（一律带 owner，禁止单个 messages 大 key） ---------- */
var K = {
  thread:function(key){ return 'thread:'+key; }, ui:function(key){ return 'ui:'+key; },
  contact:function(cid){ return 'p:'+cid; }, group:function(gid){ return 'g:'+gid; },
  global:function(k){ return 'global.'+k; }, consent:function(key){ return 'consent:'+key; }
};
A.K = K;

/* ---------- 内存状态：闭包内，绝不挂 window，绝不设模块级 currentMessages ---------- */
var state = {
  active:{ type:'none', cid:null, gid:null, key:null },
  contacts:{}, groups:{}, threads:{ private:{}, group:{} }, ui:{}, globals:{},
  timers:{}, pending:{}, navStack:[], foreground:true, lastVisibleAt:A.now()
};
A.__debugStateShape = function(){ return Object.keys(state); }; // 仅给自检读结构，不暴露数据

/* 全局配置 global:* */
A.g = function(k,def){ if(k in state.globals) return state.globals[k];
  var v=LS.get(K.global(k),def); state.globals[k]=v; return v; };
A.setG = function(k,v){ state.globals[k]=v; LS.set(K.global(k),v); A.emit('global:changed',{key:k,value:v}); return v; };
A.allGlobals = function(){ var o={}; LS.keys('global.').forEach(function(k){ o[k.slice(7)]=LS.get(k); }); return o; };
A.gKeys = function(){ return LS.keys('global.'); };

/* 联系人与群 */
A.contacts = function(){ return (A.g('contacts',[])||[]).filter(function(c){return !c.deletedAt;}); };
A.contact = function(cid){ if(!state.contacts[cid]) state.contacts[cid]=Object.assign({id:cid},LS.get(K.contact(cid),{})); return state.contacts[cid]; };
A.saveContact = function(cid,patch){ var c=A.contact(cid); Object.assign(c,patch); LS.set(K.contact(cid),c); return c; };
A.addContact = function(name){ var cid=A.uid('c'), list=A.g('contacts',[])||[];
  list.push({id:cid,name:name||'新的梦角',createdAt:A.now()}); A.setG('contacts',list);
  A.saveContact(cid,{name:name||'新的梦角',startDate:A.today(),partnerName:name||'TA',myName:'我',status:'在线',distanceText:'距离',moodWidget:null,dailyQuote:null,nicknameLib:[],avatarLib:[],distanceOptions:[],invites:[],mute:null});
  A.emit('contact:added',cid); return cid; };
A.groups = function(){ return (A.g('groups',[])||[]).filter(function(g){return !g.deletedAt;}); };
A.group = function(gid){ if(!state.groups[gid]) state.groups[gid]=Object.assign({id:gid},LS.get(K.group(gid),{})); return state.groups[gid]; };
A.saveGroup = function(gid,patch){ var g=A.group(gid); Object.assign(g,patch); LS.set(K.group(gid),g); return g; };
A.addGroup = function(name,owner,mine){ var gid=A.uid('g'),list=A.g('groups',[])||[];
  list.push({id:gid,name:name||'新群',owner:owner||'me',mine:!!mine,createdAt:A.now()}); A.setG('groups',list);
  A.saveGroup(gid,{name:name||'新群',owner:owner||'me',mine:!!mine,members:[],consentQueue:[],mutes:[],bg:''});
  return gid; };
A.recycle = function(){ return A.g('recycle',{contacts:[],groups:[],moments:[],media:[]}); };
A.toRecycle = function(kind,obj){ var r=A.recycle(); (r[kind]=r[kind]||[]).push(Object.assign({},obj,{deletedAt:A.now()})); A.setG('recycle',r); };
A.restore = function(kind,idx){ var r=A.recycle(),arr=r[kind]||[]; if(idx<0||idx>=arr.length)return false;
  var o=arr.splice(idx,1)[0]; delete o.deletedAt; A.setG('recycle',r);
  var list=A.g(kind==='contacts'?'contacts':'groups',[])||[]; list.push(o); A.setG(kind==='contacts'?'contacts':'groups',list); return true; };

/* ---------- sessionKey / 消息（0.2 ①②⑩ 双保险） ---------- */
A.sessionKey = function(type,id){ return type==='private'?'p:'+id:'g:'+id; };
A.parseKey = function(key){ var t=key.slice(0,2)==='p:'?'private':'group'; return {type:t,id:key.slice(2),thread:t}; };
A.ownerOf = function(key){ return key; };
A.active = function(){ return {type:state.active.type,cid:state.active.cid,gid:state.active.gid,key:state.active.key}; };
A.readThread = function(key){ var p=A.parseKey(key);
  if(!state.threads[p.thread][p.id]) state.threads[p.thread][p.id]=
    (LS.get(K.thread(key),[])||[]).filter(function(m){ return m && m.ownerKey===key; });
  return state.threads[p.thread][p.id].slice(); };
A.visibleMessages = function(key){ return A.readThread(key).filter(function(m){ return m && m.ownerKey===key; }); };// 渲染前二次过滤
A.appendMessage = function(key,msg){
  if(!msg || msg.ownerKey!==key){ console.error('[ownerKey 校验失败] 拒绝写入：',key,msg); A.toast('写入被拒绝：ownerKey 不匹配（已阻止串台）','err'); return false; }
  var p=A.parseKey(key); if(!state.threads[p.thread][p.id]) A.readThread(key);
  var arr=state.threads[p.thread][p.id]; arr.push(msg);
  if(!LS.set(K.thread(key),arr)){ arr.pop(); return false; }
  A.emit('message:appended',{key:key,msg:msg}); return true;
};
A.updateMessage = function(key,id,patch){ var p=A.parseKey(key); if(!state.threads[p.thread][p.id])A.readThread(key);
  var arr=state.threads[p.thread][p.id],i=arr.findIndex(function(m){return m.id===id;}); if(i<0)return false;
  Object.assign(arr[i],patch); LS.set(K.thread(key),arr); A.emit('message:updated',{key:key,id:id}); return true; };
A.messageById = function(key,id){ return A.readThread(key).find(function(m){return m.id===id;})||null; };
A.forgetThread = function(key){ var p=A.parseKey(key); delete state.threads[p.thread][p.id]; };
A.newMessage = function(key,fields){ return Object.assign({id:A.uid('m'),ownerKey:key,senderId:'me',type:'text',text:'',timestamp:A.now(),displayTime:A.now()},fields||{}); };
A.threadKeys = function(){ return LS.keys('thread:').map(function(k){return k.slice(7);}); };

/* UI 态：draft / scrollTop / unread / countdowns[] / consentQueue[] */
function blankUI(){ return {draft:'',caret:0,scrollTop:0,unread:0,countdowns:[],consentQueue:[],counters:{},lastSeenVersion:0}; }
A.getUI = function(key){ if(!state.ui[key]) state.ui[key]=Object.assign(blankUI(),LS.get(K.ui(key),{})); return state.ui[key]; };
A.setUI = function(key,patch){ var u=A.getUI(key); Object.assign(u,patch); LS.set(K.ui(key),u); return u; };
A.addUnread = function(key,n){ var u=A.getUI(key); A.setUI(key,{unread:(u.unread||0)+(n||1)}); A.emit('unread:changed',key); };
A.clearUnread = function(key){ A.setUI(key,{unread:0}); A.emit('unread:changed',key); };
A.unread = function(key){ return A.getUI(key).unread||0; };
A.daily = function(key,field,delta){ var k='daily:'+key+':'+field,d=LS.get(k,{day:0,value:0});
  if(d.day!==A.today()){ d={day:A.today(),value:0}; } d.value+=(delta||0); LS.set(k,d); return d.value; };
A.dailyGet = function(key,field){ var d=LS.get('daily:'+key+':'+field,{day:0,value:0}); return d.day===A.today()?d.value:0; };

/* ---------- 会话切换：openSession 顺序固定 ③ teardown 六件事 ④ ---------- */
function teardown(oldKey){
  // ① 清该 key 所有定时器
  (state.timers[oldKey]||[]).forEach(function(id){ clearTimeout(id); clearInterval(id); }); state.timers[oldKey]=new Set();
  // ② 放弃未完成回调
  (state.pending[oldKey]||[]).forEach(function(b){ b.cancelled=true; }); state.pending[oldKey]=[];
  // ③ 草稿存入 ui[key].draft（含光标位置 ⑥）
  var ta=document.querySelector('#screen [data-draft]');
  if(ta){ var u=A.getUI(oldKey); u.draft=ta.value||''; u.caret=(ta.selectionStart||0);
    var sc=document.querySelector('#screen .msgs'); if(sc)u.scrollTop=u.scrollTop; LS.set(K.ui(oldKey),u); }
  // ④ 清空输入框
  if(ta) ta.value='';
  // ⑤ 清该 key 未读角标（DOM 视觉；数据保留，点进会话才清零）
  document.querySelectorAll('[data-unread-for]').forEach(function(el){ if(el.getAttribute('data-unread-for')===oldKey) el.remove(); });
  // ⑥ 解绑旧监听：全局用带 data-key 的事件委托，此处注销该 key 的 scoped 处理器
  delete A.scoped[oldKey];
  A.emit('teardown',oldKey);
}
function loadUI(newKey){ A.emit('ui:load',{key:newKey,ui:A.getUI(newKey)}); }
A.openSession = function(newKey,opts){
  opts=opts||{}; var old=state.active.key;
  if(old && old!==newKey) teardown(old);
  var p=A.parseKey(newKey);
  state.active = p.type==='private' ? {type:'private',cid:p.id,gid:null,key:newKey} : {type:'group',cid:null,gid:p.id,key:newKey};
  loadUI(newKey);
  A.emit('session:changed',newKey);
  if(!opts.silent) A.emit('thread:render',newKey);
  return state.active;
};
A.closeSession = function(){ if(state.active.key) teardown(state.active.key); state.active={type:'none',cid:null,gid:null,key:null}; };

/* ---------- 定时器：捕获 sessionKey，切后台不重复触发、不丢事件 ---------- */
A.scopedTimeout = function(key,fn,ms){ var box={cancelled:false};
  var id=setTimeout(function(){ if(box.cancelled)return; (state.timers[key]||new Set()).delete(id); fn(key); },ms);
  (state.timers[key]||(state.timers[key]=new Set())).add(id); (state.pending[key]||(state.pending[key]=[])).push(box); return id; };
A.scopedInterval = function(key,fn,ms){ var id=setInterval(function(){ if(!state.foreground)return; fn(key); },ms);
  (state.timers[key]||(state.timers[key]=new Set())).add(id); return id; };
/* ⑤ 异步回调执行时先判断：不是当前会话 → 只落库 + 累加未读，绝不改当前 DOM */
A.safeRun = function(key,fn){ if(key!==state.active.key){ return false; } fn(); return true; };
A.isCurrent = function(key){ return key===state.active.key; };

/* ---------- 事件委托（带 data-key，禁止缓存复用 DOM 节点） ---------- */
A.on = function(act,fn){ A.handlers[act]=fn; };
A.onKey = function(key,act,fn){ (A.scoped[key]||(A.scoped[key]={}))[act]=fn; };
A.offKey = function(key){ delete A.scoped[key]; };
A.emit = function(name,payload){ (A.listeners[name]||[]).forEach(function(f){ try{ f(payload); }catch(e){ console.error(e); } }); };
A.listen = function(name,fn){ (A.listeners[name]||(A.listeners[name]=[])).push(fn); };

document.addEventListener('click',function(ev){
  var el=ev.target.closest('[data-act]'); if(!el)return;
  var act=el.getAttribute('data-act'),key=el.getAttribute('data-key');
  if(key && state.active.key && key!==state.active.key && el.getAttribute('data-allow-stale')!=='1') return; // 不串台
  var skey=key||state.active.key, fn=(A.scoped[skey]&&A.scoped[skey][act])||A.handlers[act];
  if(fn){ ev.preventDefault(); fn(el,el.dataset,ev); }
  else if(el.getAttribute('data-quiet')!=='1') A.toast('该操作暂不可用','warn');
});
document.addEventListener('input',function(ev){
  var el=ev.target.closest('[data-input]'); if(!el)return; var fn=A.handlers['@'+el.getAttribute('data-input')]; if(fn)fn(el,el.dataset,ev);
});
document.addEventListener('change',function(ev){
  var el=ev.target.closest('[data-change]'); if(!el)return; var fn=A.handlers['#'+el.getAttribute('data-change')]; if(fn)fn(el,el.dataset,ev);
});

/* ---------- 导航栈 0.7 / 0.11 ---------- */
A.nav = {
  get stack(){ return state.navStack; },
  current:function(){ return state.navStack[state.navStack.length-1]||{panel:'home',params:{},backTarget:'root'}; },
  push:function(panel,params,opts){ opts=opts||{};
    if(opts.replace && state.navStack.length) state.navStack[state.navStack.length-1]={panel:panel,params:params||{},backTarget:opts.backTarget||'prev',title:opts.title||''};
    else state.navStack.push({panel:panel,params:params||{},backTarget:opts.backTarget||'prev',title:opts.title||''});
    if(!opts.noHistory && !opts.fromPop){ try{ history.pushState({panel:panel},'',(location.search||'')+'#'+panel); }catch(e){} }
    A.render(); },
  back:function(fromPop){
    var top=state.navStack.pop();
    var target=top&&top.backTarget||'prev';
    if(target==='home1'){ state.navStack.length=0; state.navStack.push({panel:'home',params:{page:1,forceDots:true},backTarget:'root'}); }
    else if(!state.navStack.length){ state.navStack.push({panel:'home',params:{},backTarget:'root'}); }
    A.render();
  },
  home1:function(){ state.navStack.length=0; state.navStack.push({panel:'home',params:{page:1,forceDots:true},backTarget:'root'});
    try{ history.pushState({panel:'home'},'',(location.search||'')+'#home'); }catch(e){} A.render(); },
  pop:function(){ if(state.navStack.length>1) state.navStack.pop(); A.render(); },
  reset:function(){ state.navStack=[{panel:'home',params:{page:1,forceDots:true},backTarget:'root'}]; A.render(); }
};
window.addEventListener('popstate',function(){ if(state.navStack.length>1||A.nav.current().panel!=='home') A.nav.back(true); });
A.on('nav.back',function(){ A.nav.back(); });
A.on('nav.home1',function(){ A.nav.home1(); });
A.on('nav.push',function(el,ds){ A.nav.push(ds.panel,{}, {backTarget:ds.back||'prev'}); });
A.on('nav.pop',function(){ A.nav.pop(); });

/* ---------- 渲染 ---------- */
A.page = function(name,obj){ A.pages[name]=obj; };
A._fab=null;
A.setFab = function(pageKey,buttons){ A._fab={pageKey:pageKey,buttons:buttons||[]}; };
A.render = function(){
  var top=A.nav.current(), screen=document.getElementById('screen'), fabRoot=document.getElementById('fab-root');
  var dots=document.getElementById('home-dots'); if(dots)dots.hidden = top.panel!=='home';
  fabRoot.innerHTML=''; A._fab=null; screen.innerHTML='';
  var page=A.pages[top.panel];
  if(!page){ screen.innerHTML='<div class="page"><div class="empty">暂无此页面</div></div>'; return; }
  var wrap=document.createElement('div'); wrap.className='page'; screen.appendChild(wrap);
  try{ page.render(wrap,top.params||{},top); }catch(e){ console.error(e); wrap.innerHTML='<div class="empty">页面渲染出错：'+A.esc(e.message)+'</div>'; }
  A.buildFab(); A.hydrateMedia(wrap); A.emit('rendered',top);
  var sb=document.getElementById('sb-time'); if(sb)sb.textContent=A.fmtTime(A.now()).slice(-5);
};
A.pageShell = function(title,opts){ opts=opts||{};
  return '<div class="topbar"><button class="icon-btn" data-act="nav.back" title="返回上一层">←</button>'+
    '<h1>'+A.esc(title)+(opts.sub?'<span class="sub">'+A.esc(opts.sub)+'</span>':'')+'</h1>'+
    (opts.right||'')+'</div>'; };

/* ---------- FAB：相对屏幕比例 + 边界钳制 + touch-action:none + 点击兜底 0.7 ---------- */
A.buildFab = function(){
  /* 0.7/0.11：只有朋友圈 / 八宫格 / 私聊 / 群聊用可移动 ←；其余面板固定 ← 不受影响 */
  var FAB_PAGES=['moments','grid','chat','groupChat'];
  if(!A._fab||!A._fab.buttons.length||FAB_PAGES.indexOf(A._fab.pageKey)<0)return;
  var root=document.getElementById('fab-root'), rect=root.getBoundingClientRect(), pk=A._fab.pageKey;
  var pos=A.g('fabPos',{})||{}; pos[pk]=pos[pk]||{};
  A._fab.buttons.forEach(function(b,i){
    var key=b.key||('b'+i), d=pos[pk][key]||b.def||{x:.06,y:.06};
    var el=document.createElement('div'); el.className='fab'+(b.primary?' primary':''); el.textContent=b.icon||'←';
    el.setAttribute('data-fab',pk+':'+key); el.style.left=(d.x*100)+'%'; el.style.top=(d.y*100)+'%';
    root.appendChild(el);
    var st=null;
    el.addEventListener('pointerdown',function(e){ st={sx:e.clientX,sy:e.clientY,ox:d.x,oy:d.y,moved:false}; el.setPointerCapture(e.pointerId); e.preventDefault(); });
    el.addEventListener('pointermove',function(e){ if(!st)return; var dx=(e.clientX-st.sx)/rect.width,dy=(e.clientY-st.sy)/rect.height;
      if(Math.abs(dx)+Math.abs(dy)>.012)st.moved=true;
      d.x=Math.min(.90,Math.max(.02,st.ox+dx)); d.y=Math.min(.92,Math.max(.02,st.oy+dy));
      el.style.left=(d.x*100)+'%'; el.style.top=(d.y*100)+'%'; });
    el.addEventListener('pointerup',function(e){ if(!st)return; var moved=st.moved; st=null;
      pos[pk][key]={x:d.x,y:d.y}; A.setG('fabPos',pos);
      if(!moved && b.act){ /* 点击兜底 */ var fake={dataset:{}}; var fn=A.handlers[b.act]; if(fn)fn(fake,fake.dataset,e); else A.toast('该操作暂不可用','warn'); } });
    el.addEventListener('pointercancel',function(){ st=null; });
  });
};
A.fabButtons = function(pageKey,opts){ opts=opts||{};
  var bs=[{key:'back',icon:'←',act:opts.backAct||'nav.back',def:{x:.06,y:.055}}];
  if(opts.plus)bs.push({key:'plus',icon:'＋',primary:true,act:opts.plusAct,def:{x:.86,y:.88}});
  return A.setFab(pageKey,bs); };

/* ---------- toast / modal / confirm / 表单 ---------- */
A.toast = function(msg,kind){ var w=document.getElementById('toast'),d=document.createElement('div');
  d.className='toast '+(kind||''); d.textContent=msg; w.appendChild(d); setTimeout(function(){ d.remove(); },3200); };
A.modal = function(cfg){
  var root=document.getElementById('modal-root'),mask=document.createElement('div'); mask.className='mask';
  var acts=(cfg.actions||[]).map(function(a,i){ return '<button class="btn '+(a.cls||'ghost')+'" data-i="'+i+'">'+A.esc(a.label)+'</button>'; }).join('');
  mask.innerHTML='<div class="modal"><h3>'+A.esc(cfg.title||'')+'</h3>'+
    (cfg.desc?'<div class="m-desc">'+cfg.desc+'</div>':'')+'<div class="m-body">'+(cfg.body||'')+'</div>'+
    '<div class="m-actions">'+acts+'</div></div>';
  root.appendChild(mask);
  mask.addEventListener('click',function(e){ if(e.target===mask && cfg.dismissible!==false) mask.remove(); });
  mask.querySelectorAll('[data-i]').forEach(function(btn){ btn.addEventListener('click',function(){
    var a=cfg.actions[+btn.getAttribute('data-i')]; var keep=a.fn&&a.fn(mask); if(a.close!==false&&!keep)mask.remove(); }); });
  if(cfg.onOpen)cfg.onOpen(mask);
  return mask;
};
A.confirm = function(text,onYes,title){ A.modal({title:title||'请确认',desc:'<div style="font-size:13px">'+A.esc(text)+'</div>',
  actions:[{label:'取消',cls:'ghost'},{label:'确定',cls:'primary',fn:function(){ if(onYes)onYes(); }}] }); };
A.closeModals = function(){ document.querySelectorAll('#modal-root .mask').forEach(function(m){ m.remove(); }); };
A.formModal = function(cfg){
  var fields=cfg.fields||[], html=fields.map(function(f,i){
    var v=f.value==null?(f['default']!=null?f['default']:''):f.value, id='fm'+i;
    var ctrl='';
    if(f.type==='textarea') ctrl='<textarea class="textarea" data-fi="'+i+'" placeholder="'+A.esc(f.placeholder||'')+'">'+A.esc(v)+'</textarea>';
    else if(f.type==='select') ctrl='<select class="select" data-fi="'+i+'">'+(f.options||[]).map(function(o){ var val=o.v!==undefined?o.v:o,lb=o.l!==undefined?o.l:o; return '<option value="'+A.esc(val)+'"'+(String(val)===String(v)?' selected':'')+'>'+A.esc(lb)+'</option>'; }).join('')+'</select>';
    else if(f.type==='switch') ctrl='<div class="switch'+(v?' on':'')+'" data-fi="'+i+'" data-switch="1"><i></i></div><input type="hidden" data-fi="'+i+'" value="'+(v?1:0)+'">';
    else if(f.type==='range') ctrl='<div class="row"><input type="range" data-fi="'+i+'" min="'+(f.min||0)+'" max="'+(f.max||100)+'" step="'+(f.step||1)+'" value="'+A.esc(v)+'"><span class="s-val" data-rv="'+i+'">'+A.esc(v)+'</span></div>';
    else if(f.type==='color') ctrl='<input type="color" data-fi="'+i+'" value="'+A.esc(v||'#EE7A93')+'">';
    else if(f.type==='date') ctrl='<input class="input" type="date" data-fi="'+i+'" value="'+A.esc(v)+'">';
    else if(f.type==='file') ctrl='<input class="input" type="file" data-fi="'+i+'" accept="'+A.esc(f.accept||'image/*')+'">';
    else ctrl='<input class="input" type="'+(f.type==='number'?'number':'text')+'" data-fi="'+i+'" value="'+A.esc(v)+'" placeholder="'+A.esc(f.placeholder||'')+'" '+(f.type==='number'?'step="any"':'')+'>';
    return '<div class="field"><label>'+A.esc(f.label)+(f.scope?' <span class="tag">'+A.esc(f.scope)+'</span>':'')+'</label>'+ctrl+
      (f.hint?'<div class="tiny muted">'+A.esc(f.hint)+'</div>':'')+
      (f['default']!==undefined?'<div class="tiny muted">默认值：'+A.esc(String(f['default']))+'</div>':'')+'</div>';
  }).join('');
  var m=A.modal({title:cfg.title||'填写',desc:cfg.desc||'',body:html,
    actions:[{label:'取消',cls:'ghost'},{label:cfg.okLabel||'保存',cls:'primary',fn:function(mask){
      var vals={}; fields.forEach(function(f,i){
        var sw=mask.querySelector('[data-fi="'+i+'"][data-switch]');
        if(sw){ vals[f.key]=sw.classList.contains('on')?1:0; return; }
        var el=mask.querySelector('[data-fi="'+i+'"]'); if(!el)return;
        if(f.type==='file') vals[f.key]=el.files&&el.files[0]||null;
        else if(f.type==='number') vals[f.key]=el.value===''?'':Number(el.value);
        else vals[f.key]=el.value;
      });
      return cfg.onSubmit&&cfg.onSubmit(vals,mask); }}]});
  m.querySelectorAll('.switch[data-switch]').forEach(function(s){ s.addEventListener('click',function(){ s.classList.toggle('on'); }); });
  m.querySelectorAll('input[type=range]').forEach(function(r){ r.addEventListener('input',function(){ var o=m.querySelector('[data-rv="'+r.getAttribute('data-fi')+'"]'); if(o)o.textContent=r.value; }); });
  return m;
};
A.sourceModal = function(src){
  if(!src){ A.toast('这条消息没有来源记录','warn'); return; }
  A.modal({title:'来源',desc:'TA 说出的每一句都从本地库按 id 整条取出，未做任何拼接或生成。',
    body:'<div class="kv"><span>所属库</span><b>'+A.esc(src.lib||'')+'</b></div>'+
      '<div class="kv"><span>记录 id</span><code>'+A.esc(src.id||'')+'</code></div>'+
      '<div class="kv"><span>原文</span><span>'+A.esc(src.text||'')+'</span></div>'+
      '<div class="kv"><span>取出方式</span><span>整条按 id 取出</span></div>',
    actions:[{label:'关闭',cls:'primary'}]});
};
A.on('msg.source',function(el,ds){
  var key=ds.key||A.active().key,id=ds.id; var m=A.messageById(key,id); if(m&&m.source)A.sourceModal(m.source); else A.toast('未找到来源','warn');
});

/* ---------- 时间与前台规则 0.5 ---------- */
A.isPanelVisible = function(name){ var t=A.nav.current(); return t.panel===name; };
A.accumulate = function(key,field,ms){ if(!state.foreground)return; var u=A.getUI(key); u.counters=u.counters||{};
  u.counters[field]=(u.counters[field]||0)+ms; LS.set(K.ui(key),u); };
document.addEventListener('visibilitychange',function(){
  if(document.visibilityState==='visible'){ state.foreground=true; state.lastVisibleAt=A.now(); A.emit('foreground',A.now()); }
  else { state.foreground=false; A.emit('background',A.now()); }
});
setInterval(function(){ if(!state.foreground)return; var now=A.now();
  A.emit('tick',now);
  document.querySelectorAll('[data-countdown]').forEach(function(el){ el.textContent=A.fmtDur(A.countdown(+el.getAttribute('data-countdown'))); });
  document.querySelectorAll('[data-elapsed]').forEach(function(el){ el.textContent=A.fmtClock(A.elapsed(+el.getAttribute('data-elapsed'))); });
  var sb=document.getElementById('sb-time'); if(sb)sb.textContent=A.fmtTime(now).slice(-5);
},1000);

/* ---------- 导出 / 导入 0.8 ---------- */
A.exportData = function(){ return IDB.all().then(function(files){
  var data={app:'字卡传讯',version:28,exportedAt:A.now(),entries:{},media:files};
  LS.keys('').forEach(function(k){ data.entries[k]=LS.raw(k); });
  return data; }); };
A.importData = function(obj){ if(!obj||obj.version!==28) throw new Error('版本不匹配（需要 v28）');
  var backup={at:A.now(),entries:{}}; LS.keys('').forEach(function(k){ backup.entries[k]=LS.raw(k); });
  LS.set('backup:'+A.now(),backup);   // 导入前先备份当前数据
  var ok=0,fail=0; Object.keys(obj.entries||{}).forEach(function(k){ if(LS.set(k,JSON.parse(obj.entries[k])))ok++; else fail++; });
  var files=obj.media||{}, total=Object.keys(files).length, done=0;
  return Promise.all(Object.keys(files).map(function(id){ return IDB.put(id,files[id]).then(function(r){ done++; if(r)ok++; else fail++; }); }))
    .then(function(){ return {success:ok,failed:fail,media:total,backupAt:A.now()}; }); };
A.wipeAll = function(){ LS.keys('').forEach(function(k){ LS.del(k); }); return IDB.all().then(function(f){ return Promise.all(Object.keys(f).map(IDB.del.bind(IDB))); }); };

/* 载入索引到内存（只读，不把消息数组挂 window） */
A.bootstrapStorage = function(){
  LS.keys('global.').forEach(function(k){ state.globals[k.slice(7)]=LS.get(k); });
  LS.keys('thread:').forEach(function(k){ var key=k.slice(7),p=A.parseKey(key);
    state.threads[p.thread][p.id]=(LS.get(k,[])||[]).filter(function(m){return m&&m.ownerKey===key;}); });
  LS.keys('ui:').forEach(function(k){ state.ui[k.slice(3)]=Object.assign(blankUI(),LS.get(k,{})); });
};
})();
