/* home.js v28 — 主页 1/2、顶部三块、8 格网格、五态、情话/心情/经期/在一起的日子、主页未读 */
(function(){
'use strict';
var A=window.APP;

/* 异步把 IndexedDB 里的背景图挂到 CSS 变量（日夜色调叠加在背景图之上，不替换） */
A.applyCardBg = function(root){ (root||document).querySelectorAll('[data-cardbg]').forEach(function(el){
  var id=el.getAttribute('data-cardbg'); if(!id)return;
  A.media.url(id).then(function(u){ if(u)el.style.setProperty('--card-bg','url("'+u+'")'); }); }); };

function widgetCfg(id){ var all=A.g('widgets',{})||{};
  return Object.assign({bg:'',opacity:A.g('widgetOpacity',1),radius:A.g('widgetRadius',18),
    fontScale:A.g('widgetFontScale',1),fontSize:A.g('widgetFontSize',14),
    fontColor:A.g('widgetFontColor',''),scale:A.g('widgetScale',0.92)},all[id]||{}); }
function bgAttr(id){ return id?' data-cardbg="'+A.esc(id)+'"':''; }
function commonStyle(cfg,extra){ return 'style="opacity:'+cfg.opacity+';border-radius:'+cfg.radius+'px;'+
  'font-size:'+(cfg.fontSize*cfg.fontScale)+'px;'+(cfg.fontColor?'color:'+A.esc(cfg.fontColor)+';':'')+
  'transform:scale('+cfg.scale+');'+(extra||'')+'"'; }
function slotFor(page){ return page===1?A.g('homeSlot1Cid',null):A.g('homeSlot2Cid',null); }
function currentCid(){ var a=A.active(); return a.cid||A.g('homeSlot1Cid',null)||(A.contacts()[0]||{}).id; }
function contactName(cid){ var c=A.contacts().find(function(x){return x.id===cid;}); return c?c.name:'未设置'; }
function avatarHtml(who,cid){ var c=A.contact(cid),lib=c.avatarLib||[],
  pair=c.avatars||(lib.length&&lib[lib.length-1].pair)||{};
  var id=pair[who]||''; return id?'<img class="av" data-media="'+A.esc(id)+'" alt="">':
    '<div class="av">'+(who==='ta'?'TA':'我')+'</div>'; }

/* ---------- 顶部三块（两页都有，单独一行且更大，内部尺寸两页一致） ---------- */
function trioHtml(page){
  var h=A.g('trioHeight',112),cid=currentCid(),c=A.contact(cid);
  var start=c.startDate||A.g('firstUseAt',A.today()),days=Math.max(0,A.daysBetween(start,A.now()));
  var qc=A.g('widgets',{}).days||{},q1=widgetCfg('days');
  var quoteCid=slotFor(page), quote=quoteCid?A.contact(quoteCid).dailyQuote:null;
  var period=A.g('period',{cycle:28,start:A.today()}),cy=Math.max(1,Number(period.cycle)||28);
  var passed=Math.max(0,A.daysBetween(period.start,A.now())),left=cy-(passed%cy);
  var srcRatio=A.g('quoteSourceRatio',0.6);
  var quoteTxt=quote?quote.text:(quoteCid?'还没选':'未设置');
  var quoteSrc=quote?'<div class="t-src" style="font-size:'+(A.g('widgetFontSize',14)*srcRatio)+'px">来源：'+A.esc(quote.source||'本地库')+'</div>':
    '<div class="t-src" style="font-size:'+(A.g('widgetFontSize',14)*srcRatio)+'px">来源：暂无</div>';
  return '<div class="trio">'+
    '<div class="tcard"'+bgAttr(qc.bg)+' '+commonStyle(q1,'min-height:'+h+'px')+'>'+
      '<div class="avatars2"><span data-act="days.avatar" data-who="ta" data-key="p:'+A.esc(cid)+'">'+avatarHtml('ta',cid)+'</span>'+
      '<span data-act="days.avatar" data-who="me" data-key="p:'+A.esc(cid)+'">'+avatarHtml('me',cid)+'</span></div>'+
      '<div class="t-main">'+days+' 天</div><div class="t-label">在一起的日子</div>'+
      '<div class="t-sub">'+A.esc(contactName(cid))+'</div></div>'+
    '<div class="tcard"'+bgAttr((A.g('widgets',{}).quote||{}).bg)+' '+commonStyle(widgetCfg('quote'),'min-height:'+h+'px')+'>'+
      '<div class="t-label">今日情话</div><div class="t-inner" style="font-size:'+(A.g('widgetFontSize',14)*0.92)+'px;line-height:1.5;max-height:44px;overflow:hidden">'+A.esc(quoteTxt)+'</div>'+
      quoteSrc+'<div class="t-sub">槽位：'+(quoteCid?A.esc(contactName(quoteCid)):'未设置')+'</div></div>'+
    '<div class="tcard"'+bgAttr((A.g('widgets',{}).period||{}).bg)+' '+commonStyle(widgetCfg('period'),'min-height:'+h+'px')+'>'+
      '<div class="t-label">距离经期</div><div class="t-main">'+left+' 天</div>'+
      '<div class="t-sub">周期 '+cy+' 天 · 仅显示</div></div>'+
    '</div>';
}

/* ---------- 组件网格：一行 4 个、一页两行；主页 2 第 8 格留空白不拉伸 ---------- */
var PALETTE=['linear-gradient(145deg,#FDECEF,#F9E2E8)','linear-gradient(145deg,#F3EDFB,#E9E2F6)',
 'linear-gradient(145deg,#E9F3F0,#DDEEE9)','linear-gradient(145deg,#FFF2E4,#FBE7D3)',
 'linear-gradient(145deg,#EAF0FA,#DEE7F6)','linear-gradient(145deg,#FBE9EE,#F6DDE5)',
 'linear-gradient(145deg,#EFF3E7,#E4ECD8)','linear-gradient(145deg,#F0EAE6,#E8DED7)'];
function widgetInner(id,page){ var cid=slotFor(page),c=cid?A.contact(cid):null;
  if(id==='mood'){ var m=c&&c.moodWidget; return m?'<div class="w-sym">'+A.esc(m.text)+'</div>':'<div class="w-inner muted">还没选</div>'; }
  return ''; }
function widgetHtml(id,page,i){ var w=A.WIDGETS[id]||{name:id,panel:id},cfg=widgetCfg(id);
  return '<div class="widget-slot"><div class="widget-card"'+bgAttr(cfg.bg)+' '+commonStyle(cfg,
    '--grad:'+PALETTE[i%8]+';')+
    ' data-act="widget.open" data-panel="'+A.esc(w.panel)+'" data-wid="'+A.esc(id)+'">'+
    widgetInner(id,page)+'</div><div class="widget-label" style="font-size:'+(cfg.fontSize*cfg.fontScale*0.8)+'px">'+A.esc(w.name)+'</div></div>';
}
function gridHtml(page){ var order=(page===1?A.g('widgetOrder1',A.WIDGET_ORDER_1):A.g('widgetOrder2',A.WIDGET_ORDER_2))||[];
  var gap=A.g('widgetGap',12),s='<div class="grid4" style="gap:'+gap+'px">';
  order.forEach(function(id,i){ s+=widgetHtml(id,page,i); });
  if(page===2&&order.length===7) s+='<div class="widget-slot"><div class="widget-card widget-empty"></div><div class="widget-label"></div></div>';
  return s+'</div>'; }

/* ---------- 主页未读：私聊只取 threads.private[cid]；群只取群线程 ---------- */
function unreadHtml(){
  var scale=A.g('unreadBoxScale',1),parts=[];
  A.contacts().forEach(function(c){ var key='p:'+c.id,n=A.unread(key); if(!n)return;
    var ms=A.visibleMessages(key).filter(function(m){return m.senderId!=='me'&&m.type!=='system';});
    var last=ms[ms.length-1]; parts.push('<div data-act="unread.open" data-target="'+A.esc(key)+'"><b>'+A.esc(c.name)+'</b> · '+n+' 条未读'+(last?'：'+A.esc((last.text||'').slice(0,14)):'')+'</div>'); });
  A.groups().forEach(function(g){ var key='g:'+g.id,n=A.unread(key); if(!n)return;
    var ms=A.visibleMessages(key).filter(function(m){return m.senderId!=='me'&&m.type!=='system';});
    var last=ms[ms.length-1]; parts.push('<div data-act="unread.open" data-target="'+A.esc(key)+'"><b>【'+A.esc(g.name)+'】</b>'+A.esc((last&&last.senderName)||'成员')+'：'+A.esc((last&&last.text||'').slice(0,14))+'</div>'); });
  if(!parts.length)return '';
  return '<div class="unread-box" style="font-size:'+(11/scale).toFixed(1)+'px;width:'+Math.round(100*scale)+'%;max-width:100%">'+parts.join('')+'</div>';
}
function pendingHtml(){ var p=A.consent.forHome(); if(!p.length)return '';
  return '<div class="section-h">待同意 · '+p.length+'</div>'+p.slice(-3).map(A.consent.card).join(''); }

function pageHtml(page){ var bg=page===1?A.g('homeBg1',''):A.g('homeBg2','');
  return '<div class="home-page" data-page="'+page+'"'+bgAttr(bg)+' style="padding-top:'+(14+A.g('widgetOffsetY',16))+'px;font-size:'+A.g('widgetFontSize',14)+'px;'+
    (A.g('widgetFontColor','')?'color:'+A.esc(A.g('widgetFontColor',''))+';':'')+'">'+
    trioHtml(page)+gridHtml(page)+unreadHtml()+pendingHtml()+
    '<div style="height:60px"></div></div>'; }

A.page('home',{render:function(wrap,params){
  var dots=document.getElementById('home-dots'); dots.hidden=false;
  var page=(params&&params.forceDots)?1:(A.g('homePage',1)||1);
  wrap.innerHTML='<div class="pager" id="pager">'+pageHtml(1)+pageHtml(2)+'</div>';
  A.applyCardBg(wrap); A.hydrateMedia(wrap);
  var pager=wrap.querySelector('#pager');
  function upd(){ var p=Math.round(pager.scrollLeft/pager.clientWidth)+1;
    dots.innerHTML='<i class="'+(p===1?'on':'')+'"></i><i class="'+(p===2?'on':'')+'"></i>';
    if(p!==A.g('homePage',1))A.setG('homePage',p); }
  pager.addEventListener('scroll',upd,{passive:true});
  requestAnimationFrame(function(){ pager.scrollLeft=(page-1)*pager.clientWidth; upd(); });
  /* 悬浮播放器：主页 2 不点进去也能上一首/下一首/暂停 */
  if(A.g('musicFloating',1)&&A.miniPlayerHTML){ var d=document.createElement('div'); d.innerHTML=A.miniPlayerHTML(); wrap.appendChild(d.firstElementChild); }
}});

/* ---------- 交互 ---------- */
A.on('widget.open',function(el,ds){ var panel=ds.panel;
  A.nav.push(panel,{fromHome:true},{backTarget:panel==='moments'?'home1':'prev'}); });
A.on('unread.open',function(el,ds){ A.openSession(ds.target); A.clearUnread(ds.target);
  A.nav.push(A.parseKey(ds.target).type==='private'?'chat':'groupChat',{key:ds.target},{backTarget:'prev'}); });
A.on('days.avatar',function(el,ds){ var who=ds.who,cid=A.parseKey(ds.key).id;
  if(who==='me'){ A.pickAvatar(cid,'me'); A.toast('我自己的头像直接生效','ok'); }
  else { A.consent.request({action:'iChangeTa',objKey:'avatar:'+cid,label:'给 TA 换头像',ownerKey:ds.key,mine:true,
    payload:{cid:cid,field:'avatar'}}); } A.render(); });
A.on('quote.add',function(){ A.closeModals(); A.formModal({title:'添加情话到库',desc:'我只能往库里添加，不能替他们选。',
  fields:[{key:'text',label:'情话原文',type:'textarea'},{key:'source',label:'来源',type:'select',options:['我发的链接','我们聊过的话','内置'],value:'我发的链接'}],
  onSubmit:function(v){ if(!v.text.trim()){A.toast('内容不能为空','warn');return true;}
    var q=A.g('quoteLibrary',[]); q.push({id:A.uid('q'),text:v.text.trim(),source:v.source,createdAt:A.now()}); A.setG('quoteLibrary',q);
    A.toast('已添加，共 '+q.length+' 条','ok'); A.render(); }}); });
A.on('quote.letChoose',function(el,ds){ A.closeModals(); var page=+ds.page,cid=slotFor(page);
  if(!cid){ A.toast('该槽位未设置联系人','warn'); return; }
  var pool=(A.g('quoteLibrary',[])||[]).filter(function(q){return q.source==='我发的链接'||q.source==='我们聊过的话';});
  if(!pool.length){ A.toast('暂无可用情话，请先添加','warn'); return; }
  var r=A.consent.request({action:'letTaChoose',objKey:'quote:'+cid,label:'让他们选今日情话',ownerKey:'p:'+cid,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ var pick=pool[A.randomIndex(pool.length)];
    A.saveContact(cid,{dailyQuote:{text:pick.text,source:pick.source,id:pick.id}});
    var k='p:'+cid; A.appendMessage(k,A.newMessage(k,{senderId:'ta',type:'text',text:pick.text,source:{lib:'quoteLibrary',id:pick.id,text:pick.text}}));
    A.toast('已按来源整条选出','ok'); A.render(); }); });
A.on('quote.source',function(el,ds){ A.closeModals(); var cid=slotFor(+ds.page),q=cid&&A.contact(cid).dailyQuote;
  if(!q){A.toast('还没有选中的情话','warn');return;}
  A.sourceModal({lib:'情话库',id:q.id||'—',text:q.text}); });
A.on('mood.change',function(el,ds){ A.closeModals(); var page=+ds.page,cid=slotFor(page); if(!cid){A.toast('槽位未设置','warn');return;}
  var key='p:'+cid,pool=A.lib('emoji',cid); if(!pool.length){A.toast('暂无可用字卡，请先添加','warn');return;}
  var r=A.consent.request({action:'moodChange',objKey:'mood:'+cid,label:'换心情',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(){ var rec=pool[A.randomIndex(pool.length)];
    A.saveContact(cid,{moodWidget:{id:rec.id,text:rec.text},status:rec.text});
    var k='p:'+cid; A.appendMessage(k,A.newMessage(k,{senderId:'ta',type:'emoji',text:rec.text,source:{lib:'emoji',id:rec.id,text:rec.text}})); A.render(); }); });
A.on('mood.addImg',function(el,ds){ A.closeModals(); var input=document.createElement('input'); input.type='file'; input.accept='image/*';
  input.addEventListener('change',function(){ var f=input.files&&input.files[0]; if(!f)return;
    A.readFile(f).then(function(u){ return A.media.save(u); }).then(function(id){ if(!id)return;
      A.addLib('media',{type:'image',text:'添加的心情图片',mediaId:id,source:'我添加'});
      A.toast('已添加图片，可发起让他们选的申请','ok'); }); }); input.click(); });
A.on('period.set',function(){ A.closeModals(); var p=A.g('period',{cycle:28,start:A.today()});
  A.formModal({title:'距离经期（仅显示，不做医学预测）',fields:[
    {key:'cycle',label:'周期（天）',type:'number',value:p.cycle,'default':28},
    {key:'start',label:'起始日',type:'date',value:A.fmtDate(p.start)}],
    onSubmit:function(v){ var c=Math.max(20,Math.min(45,Number(v.cycle)||28));
      A.setG('period',{cycle:c,start:v.start?A.dayStart(new Date(v.start).getTime()):p.start}); A.toast('已保存','ok'); A.render(); }}); });
A.on('dn.set',function(el,ds){ A.setG('dayNight',ds.v); A.applyDayNight(); A.toast('已切换：'+ds.label+'（全站统一）','ok'); A.render(); });

/* 主页顶部三块的说明与操作条（放在分页下方，不占网格） */
A.on('home.actions',function(el,ds){ A.closeModals(); var page=+ds.page;
  A.modal({title:'主页 '+page+' · 组件操作',desc:'情话槽位：'+(page===1?'主页 1':'主页 2')+' 独立绑定；我只能往库里添加，不能替他们选。',
    body:'<div class="btn-row" style="padding:0;flex-direction:column;align-items:stretch">'+
      '<button class="btn ghost block" data-act="quote.add">添加情话到库</button>'+
      '<button class="btn ghost block" data-act="quote.letChoose" data-page="'+page+'">让他们选一条（限时申请）</button>'+
      '<button class="btn ghost block" data-act="quote.source" data-page="'+page+'">查看当前情话来源</button>'+
      '<button class="btn ghost block" data-act="mood.change" data-page="'+page+'">换心情（发申请）</button>'+
      '<button class="btn ghost block" data-act="mood.addImg" data-page="'+page+'">添加图片让他们选</button>'+
      '<button class="btn ghost block" data-act="period.set">设置经期周期 / 起始日</button></div>',
    actions:[{label:'关闭',cls:'primary'}]}); });

/* 日夜五态全屏页 */
A.page('daynight',{render:function(wrap){
  var cur=A.g('dayNight','day'),opts=[{v:'day',l:'日间'},{v:'night',l:'夜间'},{v:'sunset',l:'傍晚'},{v:'dusk',l:'黄昏'},{v:'rain',l:'雨天'}];
  wrap.innerHTML=A.pageShell('日夜五态',{sub:'全站统一'})+'<div class="scroll"><div class="hint">五态各自改一组变量（背景色、文字色、气泡色、组件色、状态栏色），主页 / 聊天 / 朋友圈 / 设置一起变；背景图之上叠加半透明色调，不替换背景图。</div>'+
    opts.map(function(o){ return '<div class="list-item" data-act="dn.set" data-v="'+o.v+'" data-label="'+o.l+'"><div class="grow title">'+o.l+'</div>'+(cur===o.v?'<span class="badge">当前</span>':'<span class="muted small">点击切换</span>')+'</div>'; }).join('')+
    '</div>'; A.setFab('daynight',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});

/* 心情组件全屏页 */
A.page('mood',{render:function(wrap,params){ var page=params.page||1,cid=slotFor(page),c=cid?A.contact(cid):null;
  wrap.innerHTML=A.pageShell('🌧️心情',{sub:'槽位 '+(cid?A.esc(contactName(cid)):'未设置')})+'<div class="scroll">'+
    '<div class="card" style="text-align:center;padding:26px"><div style="font-size:46px;line-height:1.3">'+(c&&c.moodWidget?A.esc(c.moodWidget.text):'—')+'</div>'+
    '<div class="muted small">'+(c&&c.moodWidget?'来自 '+(A.LIB_META[c.moodWidget.lib]||'表情库')+' · '+A.esc(c.moodWidget.id):'还没选')+'</div></div>'+
    '<div class="hint">各自只显示一个表情，从「他自己的表情包」或「我的表情包」里整条取；换心情要发申请、给他们时间；可「添加图片」让他们选别的；与状态栏关联。</div>'+
    '<div class="btn-row"><button class="btn primary" data-act="mood.change" data-page="'+page+'">换心情（发申请）</button>'+
    '<button class="btn ghost" data-act="mood.addImg" data-page="'+page+'">添加图片</button></div>'+
    '<div class="section-h">状态栏</div><div class="card tight small">当前状态：'+A.esc((c&&c.status)||'在线')+'（与私聊「在线」联动）</div>'+
    '</div>'; A.setFab('mood',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});

/* 主页每页右上角的三块操作入口（挂到 statusbar 品牌区，用点按触发） */
A.on('home.more',function(){ A.nav.current().params=A.nav.current().params||{}; A.modal({title:'主页小工具',
  body:'<div class="btn-row" style="padding:0;flex-direction:column;align-items:stretch">'+
   '<button class="btn ghost block" data-act="home.actions" data-page="1">主页 1 · 情话 / 心情 / 经期</button>'+
   '<button class="btn ghost block" data-act="home.actions" data-page="2">主页 2 · 情话 / 心情 / 经期</button>'+
   '<button class="btn ghost block" data-act="consent.showAll">查看待同意与已决定</button>'+
   '<button class="btn ghost block" data-act="selftest.run">交付自检</button></div>',actions:[{label:'关闭',cls:'primary'}]}); });
})();
