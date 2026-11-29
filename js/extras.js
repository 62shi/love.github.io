/* extras.js v28 — 游戏 / 音乐·一起听 / 信箱 / 钱包 / 决定 / 分享 / 转账红包 / 重要日 / 心情手账 / 消息统计 */
(function(){
'use strict';
var A=window.APP;
function cs(){ return A.contacts(); }
function cname(cid){ var c=cs().find(function(x){return x.id===cid;}); return c?c.name:'已删除联系人'; }
function shell(t,right,sub){ return A.pageShell(t,{right:right||'',sub:sub||''}); }
function fab(name,back){ A.setFab(name,[{key:'back',icon:'←',act:back||'nav.back',def:{x:.06,y:.055}}]); }
function openLink(u){ try{ window.open(u,'_blank','noopener'); }catch(e){ A.toast('链接打不开，已显示纯文字卡片','warn'); } }

/* ================= 转账 / 红包 / 钱包 ================= */
function validAmount(v){ var n=Number(v),min=A.g('transferMin',0.01),max=A.g('transferMax',99999);
  if(!isFinite(n)||n<min||n>max)return null; if(Math.round(n*100)!==n*100)return null; return Math.round(n*100)/100; }
function walletAdd(e){ var w=A.g('wallet',[]); w.push(Object.assign({id:A.uid('w'),at:A.now()},e)); A.setG('wallet',w); }
A.on('grid.transfer',function(){ sendMoney('transfer'); });
A.on('grid.redpack',function(){ sendMoney('redpack'); });
function sendMoney(kind){ var key=A.active().key; if(!key){A.toast('请先进入一个会话','warn');return;}
  var cid=key.slice(0,2)==='p:'?key.slice(2):'';
  A.formModal({title:kind==='redpack'?'发红包':'转账',desc:'金额 '+A.g('transferMin',0.01)+'–'+A.g('transferMax',99999)+'、两位小数、不许负数；未领取 / 退回不计入钱包。',
    fields:[{key:'amount',label:'金额（¥）',type:'number',value:''},{key:'note',label:'留言',type:'text',value:''},
      {key:'cover',label:'红包封面（可选）',type:'file',accept:'image/*'}],
    onSubmit:function(v){ var amt=validAmount(v.amount); if(amt==null){A.toast('金额不合法：需 0.01–99999、最多两位小数、非负数','err');return true;}
      var go=function(cover){ A.appendMessage(key,A.newMessage(key,{senderId:'me',type:kind,amount:amt,text:v.note||'',
        coverId:cover||'',claimed:kind==='transfer'}));
        if(kind==='transfer')walletAdd({dir:'out',who:cid||'群聊',kind:'transfer',amount:amt,note:v.note||''});
        A.toast(kind==='transfer'?'转账已发，钱包多一条支出':'红包已发，领取后才计入钱包','ok'); A.emit('thread:render',key); };
      if(v.cover)A.readFile(v.cover).then(A.media.save).then(go); else go(''); }}); }
A.on('wallet.claim',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m)return; if(m.claimed){A.toast('已领取过','warn');return;}
  A.updateMessage(ds.key,ds.id,{claimed:1}); var cid=ds.key.slice(0,2)==='p:'?ds.key.slice(2):'群聊';
  if(m.senderId==='me')walletAdd({dir:'out',who:cid,kind:'redpack',amount:m.amount,note:m.text||''});
  else walletAdd({dir:'in',who:m.senderName||cid,kind:m.type,amount:m.amount,note:m.text||''});
  A.toast('已领取，钱包多一条流水','ok'); A.emit('thread:render',ds.key); });
A.page('wallet',{render:function(wrap){ var w=A.g('wallet',[]),inc=0,out=0;
  w.forEach(function(x){ if(x.dir==='in')inc+=x.amount; else out+=x.amount; });
  var byWho={}; w.forEach(function(x){ var k=x.who+'|'+x.dir+'|'+x.kind; byWho[k]=(byWho[k]||0)+x.amount; });
  wrap.innerHTML=shell('钱包')+'<div class="scroll">'+
    '<div class="card"><div class="row between"><div><div class="small muted">总收入</div><div class="big" style="color:var(--accent)">'+A.money(inc)+'</div></div>'+
    '<div><div class="small muted">总支出</div><div class="big">'+A.money(out)+'</div></div>'+
    '<div><div class="small muted">结余</div><div class="big">'+A.money(inc-out)+'</div></div></div></div>'+
    '<div class="section-h">按人展开 · 分项小计</div>'+
    (Object.keys(byWho).length?'<div class="list">'+Object.keys(byWho).map(function(k){ var p=k.split('|'),del=p[0]!=='群聊'&&!cs().some(function(c){return c.name===p[0]||c.id===p[0];});
      return '<div class="list-item"><div class="grow"><div class="title">'+(del?'<span class="tag">已删除联系人</span> ':'')+A.esc(p[0])+'</div>'+
        '<div class="small muted">'+(p[1]==='in'?'来自':'转给')+' · '+(p[2]==='redpack'?'红包':'转账')+'</div></div><b>'+A.money(byWho[k])+'</b></div>'; }).join('')+'</div>':
      '<div class="empty">还没有流水，去聊天里发一笔转账或红包</div>')+
    '<div class="section-h">全部流水</div>'+(w.length?'<div class="list">'+w.slice().reverse().map(function(x){
      return '<div class="list-item"><div class="grow"><div class="small">'+(x.dir==='in'?'收入 · 来自 ':'支出 · 转给 ')+A.esc(x.who)+' · '+(x.kind==='redpack'?'红包':'转账')+'</div>'+
        '<div class="tiny muted">'+A.fmtTime(x.at)+' '+(x.note?A.esc(x.note):'')+'</div></div><b>'+(x.dir==='in'?'+':'-')+A.money(x.amount)+'</b></div>'; }).join('')+'</div>':'')+
    '<div class="btn-row"><button class="btn ghost" data-act="wallet.simIn">模拟收到一笔（收入）</button></div>'+
    '</div>'; fab('wallet'); }});
A.on('wallet.simIn',function(){ var c=cs()[0]; if(!c){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'模拟收到一笔',fields:[{key:'amount',label:'金额',type:'number',value:'6.66'},
    {key:'kind',label:'类型',type:'select',options:['红包','转账']}],onSubmit:function(v){ var amt=validAmount(v.amount); if(amt==null){A.toast('金额不合法','err');return true;}
    walletAdd({dir:'in',who:c.name,kind:v.kind==='红包'?'redpack':'transfer',amount:amt,note:'模拟收款'}); A.toast('钱包多一条收入','ok'); A.render(); }}); });

/* ================= 决定 ================= */
A.page('decisions',{render:function(wrap){ var d=A.g('decisions',[]);
  wrap.innerHTML=shell('决定','<button class="btn sm primary" data-act="decision.new">＋ 新建</button>')+'<div class="scroll">'+
    '<div class="hint">「问题」+「选项1/2…」，也可不给选项让他答；不给选项时的回答只能从已保存回应库整条取一条并标注来源。结果以一条消息回到发起会话。</div>'+
    (d.length?d.slice().reverse().map(function(x){ return '<div class="card tight"><div class="title">'+A.esc(x.q)+'</div>'+
      '<div class="small muted">'+(x.options.length?x.options.map(A.esc).join(' / '):'不给选项 · 从回应库整条取')+'</div>'+
      '<div class="small">'+(x.answer?'结果：'+A.esc(x.answer)+(x.source?' <span class="tiny muted">来源 '+A.esc(x.source.id)+'</span>':''):'等待回答')+'</div>'+
      '<div class="btn-row" style="padding:6px 0 0"><button class="btn sm ghost" data-act="decision.send" data-id="'+A.esc(x.id)+'">发到聊天</button>'+
      '<button class="btn sm line" data-act="decision.fill" data-id="'+A.esc(x.id)+'">梦角填好 / 我来答</button></div></div>'; }).join(''):'<div class="empty">还没有决定</div>')+'</div>'; fab('decisions'); }});
A.on('decision.new',function(){ A.formModal({title:'新建决定',fields:[{key:'q',label:'问题',type:'text'},
    {key:'opts',label:'选项（用 / 分隔，留空 = 不给选项）',type:'text',placeholder:'选项1 / 选项2'}],
    onSubmit:function(v){ if(!v.q.trim()){A.toast('请填问题','warn');return true;}
      var d=A.g('decisions',[]); d.push({id:A.uid('dc'),q:v.q.trim(),options:(v.opts||'').split('/').map(function(s){return s.trim();}).filter(Boolean),answer:'',source:null});
      A.setG('decisions',d); A.toast('已新增','ok'); A.render(); }}); });
A.on('decision.send',function(el,ds){ var key=A.active().key||('p:'+(A.g('homeSlot1Cid')||'')); if(!key){A.toast('请先进入会话','warn');return;}
  var d=A.g('decisions',[]).find(function(x){return x.id===ds.id;}); if(!d)return;
  A.appendMessage(key,A.newMessage(key,{senderId:'me',type:'decision',text:d.q,options:d.options,decisionId:d.id}));
  A.toast('已发到聊天','ok'); A.emit('thread:render',key); });
function fillDecision(id,key){ var d=A.g('decisions',[]),x=d.find(function(o){return o.id===id;}); if(!x)return;
  var answer,source=null;
  if(x.options.length){ answer=x.options[A.randomIndex(x.options.length)]; }
  else { var rec=A.pick('reply','me'); if(!rec){A.toast('暂无可用字卡，请先添加','warn');return;} answer=rec.text; source={lib:'reply',id:rec.id,text:rec.text}; }
  x.answer=answer; x.source=source; A.setG('decisions',d);
  if(key){ A.appendMessage(key,A.newMessage(key,{senderId:'ta',type:'text',text:answer,source:source})); A.emit('thread:render',key); }
  A.toast('结果已回到发起会话','ok'); A.render(); }
A.on('decision.fill',function(el,ds){ fillDecision(ds.id,A.active().key); });
A.on('decision.answer',function(el,ds){ var m=A.messageById(ds.key,ds.id); if(!m||!m.decisionId)return;
  A.updateMessage(ds.key,ds.id,{answer:'已回答'}); fillDecision(m.decisionId,ds.key); });

/* ================= 分享 ================= */
A.page('shares',{render:function(wrap){ var s=A.g('shares',[]);
  wrap.innerHTML=shell('分享','<button class="btn sm primary" data-act="share.new">＋ 新建</button>')+'<div class="scroll">'+
    '<div class="hint">输入小红书 / 哔哩哔哩 / 网易云等网址，标题由我手填（封面可选），渲染成微信式卡片；点击跳新标签，打不开显示纯文字卡片。不自动抓封面、不嵌入网页。</div>'+
    (s.length?s.slice().reverse().map(function(x){ return '<div class="card tight"><div class="share-card" data-act="share.open" data-url="'+A.esc(x.url)+'">'+
      '<div class="sc-thumb">'+(x.coverId?'<img data-media="'+A.esc(x.coverId)+'" style="width:52px;height:52px;border-radius:12px;object-fit:cover">':'🔗')+'</div>'+
      '<div class="grow"><div class="title ell">'+A.esc(x.title)+'</div><div class="tiny muted ell">'+A.esc(x.url)+'</div></div></div>'+
      '<div class="btn-row" style="padding:6px 0 0"><button class="btn sm ghost" data-act="share.send" data-id="'+A.esc(x.id)+'">发到聊天</button></div></div>'; }).join(''):
      '<div class="empty">还没有分享卡片</div>')+'</div>'; fab('shares'); }});
A.on('share.new',function(){ A.formModal({title:'新建分享卡片',fields:[{key:'url',label:'网址',type:'text',placeholder:'https://...'},
    {key:'title',label:'标题（我手填）',type:'text'},{key:'cover',label:'封面（可选）',type:'file',accept:'image/*'}],
    onSubmit:function(v){ if(!v.url.trim()||!v.title.trim()){A.toast('网址与标题必填','warn');return true;}
      var go=function(cover){ var s=A.g('shares',[]); s.push({id:A.uid('sh'),url:v.url.trim(),title:v.title.trim(),coverId:cover||'',createdAt:A.now()});
        A.setG('shares',s); A.toast('卡片已生成','ok'); A.render(); };
      if(v.cover)A.readFile(v.cover).then(A.media.save).then(go); else go(''); }}); });
A.on('share.send',function(el,ds){ var key=A.active().key; if(!key){A.toast('请先进入会话','warn');return;}
  var x=A.g('shares',[]).find(function(o){return o.id===ds.id;}); if(!x)return;
  A.appendMessage(key,A.newMessage(key,{senderId:'me',type:'share',text:x.title,url:x.url})); A.toast('已发到聊天','ok'); A.emit('thread:render',key); });
A.on('share.open',function(el,ds){ var u=ds.url||'';
  if(!/^https?:\/\//i.test(u)){ A.toast('链接打不开，显示纯文字卡片：'+u,'warn'); return; } openLink(u); });

/* ================= 信箱 ================= */
function mailPlans(){ return A.g('mailPlans',[]); }
A.page('mailbox',{render:function(wrap){ var b=A.g('mailbox',{out:[],inbox:[],drafts:[]}),tab=A.g('mailTab','out');
  var arr=b[tab]||[];
  wrap.innerHTML=shell('信箱','<button class="btn sm primary" data-act="mail.write">＋ 写信</button>')+
    '<div class="tabs">'+[['out','寄出 · 给…'],['inbox','收到 · 来自…'],['drafts','草稿']].map(function(t){
      return '<button class="tab'+(tab===t[0]?' on':'')+'" data-act="mail.tab" data-v="'+t[0]+'">'+t[1]+'</button>'; }).join('')+'</div>'+
    '<div class="scroll">'+(arr.length?arr.slice().reverse().map(function(x){ return '<div class="card tight">'+
      '<div class="row between"><div class="title">'+(tab==='out'?'给 ':'来自 ')+A.esc(cname(x.cid))+'</div><span class="tiny muted">'+A.fmtTime(x.at||A.now())+'</span></div>'+
      '<div class="small" style="line-height:1.9;white-space:pre-wrap;margin-top:6px">'+A.esc(x.text)+'</div>'+
      (x.source?'<div class="tiny muted" style="text-decoration:underline dotted" data-act="mail.source" data-id="'+A.esc(x.id)+'">每句都可查来源</div>':'')+
      (tab==='drafts'?'<div class="btn-row" style="padding:6px 0 0"><button class="btn sm primary" data-act="mail.sendDraft" data-id="'+A.esc(x.id)+'">寄出</button></div>':'')+
      '</div>'; }).join(''):'<div class="empty">'+(tab==='drafts'?'暂无草稿':'还没有信件')+'</div>')+
    '<div class="hint">回信延迟 '+A.g('mailDelayMinH',10)+'–'+A.g('mailDelayMaxH',24)+' 小时、'+A.g('mailSentencesMin',8)+'–'+A.g('mailSentencesMax',12)+' 句，按 endsAt 绝对时间戳补投；回来单次最多补 '+A.g('mailMaxPerReturn',3)+' 封；句子只从已保存回信库整条取且去重。</div>'+
    '<div class="btn-row"><button class="btn ghost" data-act="mail.simDay">模拟过了一天（补投回信）</button></div></div>'; fab('mailbox'); }});
A.on('mail.tab',function(el,ds){ A.setG('mailTab',ds.v); A.render(); });
A.on('mail.write',function(){ if(!cs().length){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'写信',fields:[{key:'cid',label:'给谁',type:'select',options:cs().map(function(c){return {v:c.id,l:c.name};})},
    {key:'text',label:'正文',type:'textarea'},{key:'draft',label:'先存草稿',type:'switch',value:0},
    {key:'toChat',label:'同时发到聊天记录',type:'switch',value:0}],
    onSubmit:function(v){ if(!v.text.trim())return true; var b=A.g('mailbox',{out:[],inbox:[],drafts:[]});
      var item={id:A.uid('ml'),cid:v.cid,text:v.text.trim(),at:A.now()};
      if(v.draft){ b.drafts.push(item); A.setG('mailbox',b); A.toast('已存草稿','ok'); }
      else { b.out.push(item); A.setG('mailbox',b); planReply(v.cid,!!v.toChat); A.toast('已寄出，等待回信','ok'); }
      A.render(); }}); });
A.on('mail.sendDraft',function(el,ds){ var b=A.g('mailbox',{out:[],inbox:[],drafts:[]}),i=b.drafts.findIndex(function(x){return x.id===ds.id;});
  if(i<0)return; var x=b.drafts.splice(i,1)[0]; x.at=A.now(); b.out.push(x); A.setG('mailbox',b);
  planReply(x.cid,false); A.toast('草稿已寄出','ok'); A.render(); });
function planReply(cid,toChat){ var lo=A.g('mailDelayMinH',10),hi=A.g('mailDelayMaxH',24),h=lo+A.randomIndex(Math.max(1,hi-lo+1));
  var p=mailPlans(); p.push({id:A.uid('mp'),cid:cid,endsAt:A.now()+h*3600000,toChat:!!toChat}); A.setG('mailPlans',p); }
function deliverMails(){ var p=mailPlans(),now=A.now(),due=p.filter(function(x){return x.endsAt<=now;}).slice(0,A.g('mailMaxPerReturn',3));
  if(!due.length)return 0; var b=A.g('mailbox',{out:[],inbox:[],drafts:[]}),pool=A.libAll('mail').filter(function(r){return !r.deletedAt;});
  due.forEach(function(x){ var lo=A.g('mailSentencesMin',8),hi=A.g('mailSentencesMax',12),n=lo+A.randomIndex(Math.max(1,hi-lo+1));
    var used=[],lines=[];
    for(var i=0;i<n&&pool.length;i++){ var candidates=pool.filter(function(r){return used.indexOf(r.id)<0;});
      if(!candidates.length)break; var rec=candidates[A.randomIndex(candidates.length)]; used.push(rec.id); lines.push(rec.text); }
    if(!lines.length){ A.toast('暂无可用字卡，请先添加','warn'); return; }
    b.inbox.push({id:A.uid('ml'),cid:x.cid,text:lines.join('\n'),at:now,source:{lib:'mail',ids:used}});
    if(x.toChat){ var key='p:'+x.cid; lines.forEach(function(t,j){ A.appendMessage(key,A.newMessage(key,{senderId:'ta',type:'text',text:t,
      source:{lib:'mail',id:used[j],text:t}})); }); if(!A.isCurrent(key))A.addUnread(key); } });
  A.setG('mailbox',b); A.setG('mailPlans',p.filter(function(x){return x.endsAt>now;})); return due.length; }
A.listen('foreground',function(){ var n=deliverMails(); if(n)A.toast('收到 '+n+' 封回信，每句都能查到库里原文','ok'); });
A.on('mail.simDay',function(){ var p=mailPlans(); p.forEach(function(x){ x.endsAt=A.now()-1000; }); A.setG('mailPlans',p);
  if(!p.length){ planReply((cs()[0]||{}).id,false); p=mailPlans(); p.forEach(function(x){x.endsAt=A.now()-1000;}); A.setG('mailPlans',p); }
  var n=deliverMails(); A.toast('模拟第二天回来：补投 '+n+' 封回信','ok'); A.render(); });
A.on('mail.source',function(el,ds){ var b=A.g('mailbox',{inbox:[]}),x=(b.inbox||[]).find(function(o){return o.id===ds.id;});
  if(!x||!x.source){A.toast('无来源','warn');return;}
  A.modal({title:'回信来源',desc:'每句都从已保存回信库按 id 整条取出，句内不重复，未生成新句子。',
    body:(x.source.ids||[]).map(function(id){ var r=A.findById('mail',id); return '<div class="kv"><code>'+A.esc(id)+'</code><span>'+A.esc(r?r.text:'')+'</span></div>'; }).join(''),
    actions:[{label:'关闭',cls:'primary'}]}); });

/* ================= 重要日 / 纪念日 ================= */
A.page('anniversary',{render:function(wrap){ var list=A.g('anniversaries',[]),view=A.g('annView','card'),
  cid=A.active().cid||A.g('homeSlot1Cid')||(cs()[0]||{}).id,c=cid?A.contact(cid):{startDate:A.today()};
  var days=Math.max(0,A.daysBetween(c.startDate||A.today(),A.now()));
  wrap.innerHTML=shell('重要日','<button class="btn sm primary" data-act="ann.new">＋ 新增</button>')+
    '<div class="tabs"><button class="tab'+(view==='card'?' on':'')+'" data-act="ann.view" data-v="card">卡片</button>'+
    '<button class="tab'+(view==='data'?' on':'')+'" data-act="ann.view" data-v="data">数据</button></div>'+
    '<div class="scroll"><div class="card" style="text-align:center"><div class="small muted">相伴天数</div>'+
    '<div class="big" style="font-size:38px;animation:pop .5s ease both">'+days+'</div><div class="tiny muted">按本地 00:00 计算</div>'+
    '<button class="btn sm ghost" data-act="ann.startDate">改「在一起的日子」起始日</button></div>'+
    (list.length?list.map(function(x){ var d=x.type==='past'?Math.max(0,A.daysBetween(x.date,A.now())):Math.max(0,-A.daysBetween(A.now(),x.date));
      return '<div class="card tight">'+(x.coverId?'<img class="cover" data-media="'+A.esc(x.coverId)+'">':'')+
        '<div class="row between"><div class="title">'+A.esc(x.title)+'</div><span class="chip">'+(x.type==='past'?'已经 ':'还有 ')+d+' 天</span></div>'+
        '<div class="small muted">'+A.fmtDate(x.date)+' · '+(x.type==='past'?'过去 → 今天':'倒数日')+'</div>'+
        '<div class="btn-row" style="padding:6px 0 0"><button class="btn sm ghost" data-act="ann.cover" data-id="'+A.esc(x.id)+'">更换封面</button></div></div>'; }).join(''):
      '<div class="empty">还没有纪念日</div>')+'</div>'; A.hydrateMedia(wrap); A.applyCardBg(wrap); fab('anniversary'); }});
A.on('ann.view',function(el,ds){ A.setG('annView',ds.v); A.render(); });
A.on('ann.new',function(){ A.formModal({title:'新增纪念日',fields:[{key:'title',label:'标题',type:'text'},
    {key:'date',label:'日期',type:'date',value:A.fmtDate(A.today())},
    {key:'type',label:'类型',type:'select',options:[{v:'past',l:'过去 → 今天'},{v:'future',l:'倒数日'}]}],
    onSubmit:function(v){ if(!v.title.trim())return true; var l=A.g('anniversaries',[]);
      l.push({id:A.uid('an'),title:v.title.trim(),date:A.dayStart(new Date(v.date||A.fmtDate(A.today())).getTime()),type:v.type,coverId:''});
      A.setG('anniversaries',l); A.toast('已新增','ok'); A.render(); }}); });
A.on('ann.cover',function(el,ds){ var i=document.createElement('input'); i.type='file'; i.accept='image/*';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
    A.readFile(f).then(A.media.save).then(function(id){ if(!id)return; var l=A.g('anniversaries',[]),x=l.find(function(o){return o.id===ds.id;});
      if(x){x.coverId=id;A.setG('anniversaries',l);A.toast('封面已换','ok');A.render();} }); }); i.click(); });
A.on('ann.startDate',function(){ var cid=A.active().cid||A.g('homeSlot1Cid')||(cs()[0]||{}).id,c=cid?A.contact(cid):{};
  A.formModal({title:'「在一起的日子」起始日',fields:[{key:'d',label:'起始日',type:'date',value:A.fmtDate(c.startDate||A.today())}],
    onSubmit:function(v){ if(!cid)return; A.saveContact(cid,{startDate:A.dayStart(new Date(v.d).getTime())}); A.toast('已更新，主页天数同步','ok'); A.render(); }}); });

/* ================= 🤍 心情手账：固定我 / 槽1 / 槽2 三人 ================= */
function slots(){ return ['me',A.g('homeSlot1Cid',null),A.g('homeSlot2Cid',null)]; }
function slotName(s){ if(s==='me')return '我'; if(!s)return '未设置'; var c=cs().find(function(x){return x.id===s;}); return c?c.name:'未设置'; }
A.page('diary',{render:function(wrap){ var d=A.g('diary',{}),ss=slots(),now=new Date(),y=now.getFullYear(),m=now.getMonth(),
  days=new Date(y,m+1,0).getDate(),sel=A.g('diarySel',A.fmtDate(A.today()));
  var cells=''; for(var i=1;i<=days;i++){ var ds=A.fmtDate(new Date(y,m,i).getTime()),has=ss.some(function(s){return s&&d[ds]&&d[ds][s];});
    cells+='<div class="'+(has?'has':'')+'" data-act="diary.day" data-d="'+ds+'" style="'+(sel===ds?'outline:2px solid var(--accent)':'')+'">'+i+'</div>'; }
  var rec=d[sel]||{},counts=ss.map(function(s){ var n=0; Object.keys(d).forEach(function(k){if(s&&d[k][s])n++;}); return n; });
  var bars=counts.map(function(n,i){ return '<div style="flex:1;text-align:center"><div class="bar-chart"><i style="height:'+Math.min(90,n*14+2)+'px"></i></div>'+
    '<div class="tiny muted">'+A.esc(slotName(ss[i]))+'</div><div class="tiny">'+n+'</div></div>'; }).join('');
  wrap.innerHTML=shell('🤍心情手账',{sub:'我 / 槽1 / 槽2 三人'})+'<div class="scroll">'+
    '<div class="card"><div class="title">'+y+' 年 '+(m+1)+' 月</div><div class="cal" style="margin-top:10px">'+
    ['一','二','三','四','五','六','日'].map(function(w){return '<div class="muted">'+w+'</div>';}).join('')+cells+'</div></div>'+
    '<div class="section-h">'+A.esc(sel)+' · 三人当天记录</div>'+
    ss.map(function(s,i){ return '<div class="list-item"><div class="av round">'+A.esc(slotName(s).slice(0,1))+'</div>'+
      '<div class="grow"><div class="title">'+A.esc(slotName(s))+'</div><div class="small muted">'+(s?A.esc(rec[s]||'今天还没记'):'未设置')+'</div></div>'+
      (s?'<button class="btn sm ghost" data-act="diary.record" data-s="'+A.esc(s)+'" data-d="'+sel+'">记一条</button>':'')+'</div>'; }).join('')+
    '<div class="section-h">月度曲线（三人都要）</div><div class="card"><div class="row">'+bars+'</div></div>'+
    '<div class="hint">删掉某位后该槽显示「未设置」不顶替；第 3 位起不进手账。</div></div>'; fab('diary'); }});
A.on('diary.day',function(el,ds){ A.setG('diarySel',ds.d); A.render(); });
A.on('diary.record',function(el,ds){ var s=ds.s,d=A.g('diary',{}); d[ds.d]=d[ds.d]||{};
  if(s==='me'){ A.formModal({title:'我今天的记录',fields:[{key:'t',label:'内容',type:'text'}],onSubmit:function(v){
    if(!v.t.trim())return true; d[ds.d][s]=v.t.trim(); A.setG('diary',d); A.toast('已记录','ok'); A.render(); }}); }
  else { var rec=A.pick('status',s); if(!rec){A.toast('暂无可用字卡，请先添加','warn');return;}
    d[ds.d][s]=rec.text+'（来源 '+rec.id+'）'; A.setG('diary',d); A.toast('已从状态库整条取出','ok'); A.render(); } });

/* ================= 消息统计：搜索默认当前会话；全部会话按会话分组 ================= */
A.page('stats',{render:function(wrap){ var scope=A.g('searchScope','current'),q=A.g('statQuery',''),from=A.g('statFrom',''),
  fav=A.g('stats',{favorites:[]}).favorites||[],
  keys=A.threadKeys().filter(function(k){ var p=A.parseKey(k);
    return p.type==='private'?A.contacts().some(function(c){return c.id===p.id;}):A.groups().some(function(g){return g.id===p.id;}); }),
  cur=A.active().key;
  var use=scope==='current'?[cur].filter(Boolean):keys;
  var groups=use.map(function(k){ var ms=A.visibleMessages(k).filter(function(m){
      if(from&&A.fmtDate(m.timestamp)<from)return false; if(q&&(m.text||'').indexOf(q)<0)return false; return true; });
    return {key:k,label:scope==='current'?'当前会话':sessionLabel(k),ms:ms}; }).filter(function(g){return g.ms.length;});
  var total=keys.reduce(function(n,k){return n+A.visibleMessages(k).length;},0);
  wrap.innerHTML=shell('消息统计',{sub:'搜索范围：'+(scope==='current'?'当前会话':'全部会话 · 按会话分组')})+'<div class="scroll">'+
    '<div class="card"><div class="kv"><span>全部消息</span><b>'+total+'</b></div><div class="kv"><span>收藏</span><b>'+fav.length+'</b></div>'+
    '<div class="kv"><span>会话数</span><b>'+keys.length+'</b></div></div>'+
    '<div class="field"><label>搜索关键词</label><input class="input" data-input="statQuery" value="'+A.esc(q)+'" placeholder="输入即筛选"></div>'+
    '<div class="row" style="padding:0 14px;gap:8px"><input class="input" type="date" data-change="statFrom" value="'+A.esc(from)+'" style="flex:1">'+
    '<button class="btn sm primary" data-act="stat.search">搜索</button>'+
    '<button class="btn sm '+(scope==='current'?'primary':'ghost')+'" data-act="stat.scope" data-v="current">当前会话</button>'+
    '<button class="btn sm '+(scope==='all'?'primary':'ghost')+'" data-act="stat.scope" data-v="all">全部会话</button></div>'+
    '<div class="btn-row"><button class="btn sm ghost" data-act="stat.batchFav">批量收藏当前结果</button>'+
    '<button class="btn sm ghost" data-act="stat.favList">收藏列表 ('+fav.length+')</button></div>'+
    groups.map(function(g){ return '<div class="section-h">'+A.esc(g.label)+' · '+g.ms.length+' 条</div>'+
      g.ms.slice(0,12).map(function(m){ return '<div class="list-item"><div class="grow small ell">'+A.esc(m.text||'[消息]')+'</div>'+
        '<span class="tiny muted">'+A.fmtTime(m.timestamp)+'</span></div>'; }).join(''); }).join('')+
    (groups.length?'':'<div class="empty">没有匹配的消息</div>')+'</div>'; fab('stats'); }});
function sessionLabel(k){ var p=A.parseKey(k); return p.type==='private'?('私聊 · '+cname(p.id)):('群聊 · '+((A.group(p.id)||{}).name||'')); }
A.on('@statQuery',function(el){ A.setG('statQuery',el.value); });
A.on('stat.search',function(){ A.render(); });
A.on('#statFrom',function(el){ A.setG('statFrom',el.value); A.render(); });
A.on('stat.scope',function(el,ds){ A.setG('searchScope',ds.v); A.render(); });
A.on('stat.batchFav',function(){ var s=A.g('stats',{favorites:[]}),q=A.g('statQuery',''),
  keys=A.g('searchScope','current')==='current'?[A.active().key].filter(Boolean):A.threadKeys().filter(function(k){ var p=A.parseKey(k);
    return p.type==='private'?A.contacts().some(function(c){return c.id===p.id;}):A.groups().some(function(g){return g.id===p.id;}); }),n=0;
  keys.forEach(function(k){ A.visibleMessages(k).forEach(function(m){ if(q&&(m.text||'').indexOf(q)<0)return;
    if(s.favorites.indexOf(m.id)<0){s.favorites.push(m.id);n++;} }); }); A.setG('stats',s); A.toast('批量收藏 '+n+' 条','ok'); A.render(); });
A.on('stat.favList',function(){ var s=A.g('stats',{favorites:[]}); var all=[]; A.threadKeys().forEach(function(k){
  A.visibleMessages(k).forEach(function(m){ if(s.favorites.indexOf(m.id)>=0)all.push({k:k,m:m}); }); });
  A.modal({title:'收藏列表（'+all.length+'）',body:all.map(function(o){ return '<div class="list-item"><div class="grow small ell">'+A.esc(o.m.text||'')+'</div>'+
    '<span class="tiny muted">'+A.esc(sessionLabel(o.k))+'</span></div>'; }).join('')||'<div class="empty">暂无收藏</div>',actions:[{label:'关闭',cls:'primary'}]}); });

/* ================= 游戏 ================= */
A.page('game',{render:function(wrap){ var g=A.g('games',{pending:[],played:[],durations:{}}),tab=A.g('gameTab','pending');
  wrap.innerHTML=shell('游戏','<button class="btn sm primary" data-act="game.new">＋ 粘贴链接邀请</button>')+
    '<div class="tabs"><button class="tab'+(tab==='pending'?' on':'')+'" data-act="game.tab" data-v="pending">待玩游戏</button>'+
    '<button class="tab'+(tab==='played'?' on':'')+'" data-act="game.tab" data-v="played">玩过游戏</button></div>'+
    '<div class="scroll"><div class="hint">粘贴任意平台链接只负责打开游玩（新标签）；结果由「结束并记分」弹窗手填，不自动读取外链状态；没有 AI，双人互动 = 本地按已保存字卡整条抽取与手填结果。</div>'+
    (tab==='pending'?(g.pending.length?g.pending.map(function(x){ return '<div class="card tight"><div class="row between"><div class="title ell">'+A.esc(x.url)+'</div>'+
      '<button class="btn sm ghost" data-act="game.play" data-url="'+A.esc(x.url)+'">打开游玩</button></div>'+
      '<div class="small muted">'+A.esc(x.with)+' · '+(x.status||'待同意 / 待玩')+'</div>'+
      '<div class="btn-row" style="padding:6px 0 0"><button class="btn sm primary" data-act="game.finish" data-id="'+A.esc(x.id)+'">结束并记分</button>'+
      '<button class="btn sm ghost" data-act="game.drop" data-id="'+A.esc(x.id)+'">移除</button></div></div>'; }).join(''):
      '<div class="empty">暂无待玩游戏</div>'):
      (g.played.length?g.played.map(function(x){ return '<div class="card tight"><div class="title">'+A.esc(x.with)+'</div>'+
        '<div class="small">谁与谁玩：'+A.esc(x.pair)+' · 结果谁赢：<b>'+A.esc(x.win)+'</b> · 总分：'+A.esc(x.score)+'</div>'+
        '<div class="tiny muted">时长 '+A.esc(x.duration)+' 分钟 · '+A.fmtTime(x.at)+'</div></div>'; }).join(''):'<div class="empty">还没有玩过的记录</div>'))+
    '<div class="section-h">游戏时长（按联系人累计）</div>'+
    (Object.keys(g.durations||{}).length?'<div class="list">'+Object.keys(g.durations).map(function(k){
      return '<div class="list-item"><div class="grow">'+A.esc(k==='me'?'我':cname(k))+'</div><b>'+g.durations[k]+' 分钟</b></div>'; }).join('')+'</div>':
      '<div class="empty">暂无时长</div>')+'</div>'; fab('game'); }});
A.on('game.tab',function(el,ds){ A.setG('gameTab',ds.v); A.render(); });
A.on('game.new',function(){ if(!cs().length){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'发送游戏邀请',desc:'双方可同意 / 拒绝；他们两人之间也能互邀；没同意也没拒绝的留「待玩」。',
    fields:[{key:'url',label:'任意平台链接',type:'text',placeholder:'https://...'},
      {key:'cid',label:'选哪个联系人',type:'select',options:cs().map(function(c){return {v:c.id,l:c.name};})},
      {key:'limit',label:'同意限时（分钟）',type:'number',value:6,'default':6}],
    onSubmit:function(v){ if(!/^https?:\/\//i.test(v.url)){A.toast('请粘贴 http(s) 链接','warn');return true;}
      var key=A.active().key||('p:'+v.cid);
      var r=A.consent.request({action:'gameInvite',objKey:'game:'+v.url,label:'游戏邀请',ownerKey:key,mine:true,limitMin:v.limit});
      var g=A.g('games',{pending:[],played:[],durations:{}}),item={id:A.uid('gm'),url:v.url,with:cname(v.cid),cid:v.cid,status:'待同意',at:A.now()};
      g.pending.push(item); A.setG('games',g);
      if(r&&!r.direct)A.consent.attach(r.id,function(rr){ var gg=A.g('games',{pending:[],played:[],durations:{}}),it=gg.pending.find(function(o){return o.id===item.id;});
        if(!it)return; if(rr.final==='rejected'){gg.pending=gg.pending.filter(function(o){return o.id!==item.id;});}
        else it.status='待玩'; A.setG('games',gg); A.render(); });
      A.toast('邀请已发（我发出的申请无提醒）','ok'); A.render(); }}); });
A.on('game.play',function(el,ds){ openLink(ds.url); });
A.on('game.drop',function(el,ds){ var g=A.g('games',{pending:[],played:[],durations:{}}); g.pending=g.pending.filter(function(o){return o.id!==ds.id;}); A.setG('games',g); A.render(); });
A.on('game.finish',function(el,ds){ A.formModal({title:'结束并记分（手填）',fields:[
    {key:'pair',label:'谁与谁玩',type:'text',value:'我 与 '+(cs()[0]||{}).name},
    {key:'win',label:'结果谁赢',type:'text',value:'我'},{key:'score',label:'总分',type:'text',value:'0'},
    {key:'duration',label:'时长（分钟）',type:'number',value:10,'default':10}],
    onSubmit:function(v){ var g=A.g('games',{pending:[],played:[],durations:{}}),x=g.pending.find(function(o){return o.id===ds.id;});
      g.pending=g.pending.filter(function(o){return o.id!==ds.id;});
      g.played.push({id:A.uid('gp'),with:x?x.with:'游戏',pair:v.pair,win:v.win,score:v.score,duration:v.duration,at:A.now()});
      var who=x?x.cid:'me',dur=Math.max(0,Number(v.duration)||0); g.durations[who]=(g.durations[who]||0)+dur;
      A.setG('games',g); A.toast('「玩过游戏」多一条，游戏时长已累加','ok'); A.render(); }}); });

/* ================= 音乐 / 一起听（与八宫格共用同一份数据） ================= */
function music(){ return A.g('music',{songs:[],playlists:[],listened:[],together:null,current:0,playing:false}); }
function saveMusic(m){ A.setG('music',m); }
function isDirect(u){ return /^https?:\/\/\S+\.(mp3|m4a|wav|ogg|aac|flac|opus)(\?\S*)?$/i.test(u)||/^data:audio\//i.test(u); }
A.page('music',{render:function(wrap){ var m=music(),t=m.together,cid=t&&t.cid,dist=cid?(A.contact(cid).distanceText||'距离'):'';
  wrap.innerHTML=shell('音乐 · 一起听','<button class="btn sm primary" data-act="music.add">＋ 添加直链</button>')+'<div class="scroll">'+
    '<div class="hint">只接受音频直链（.mp3 / .m4a / .wav / .ogg / .aac）；平台分享页会提示「请用直链」。链接来自已保存库，不联网拉歌单；听过的保留。</div>'+
    (t?'<div class="card"><div class="title">正在一起听</div><div class="kv"><span>歌名</span><b>'+A.esc((m.songs.find(function(s){return s.id===t.songId;})||{}).title||'')+'</b></div>'+
      '<div class="kv"><span>一起听时长</span><b>'+A.fmtClock(t.elapsedMs||0)+'</b></div>'+
      '<div class="kv"><span>头像</span><span>'+A.esc(cname(cid))+'</span></div>'+
      '<div class="kv"><span>距离</span><span>'+A.esc(dist)+'（与距离栏同步）</span></div>'+
      '<div class="btn-row" style="padding:8px 0 0"><button class="btn sm ghost" data-act="music.stop">退出一起听（缩成小标识）</button>'+
      '<button class="btn sm ghost" data-act="music.x">联系人点 × 关闭</button></div></div>':'')+
    '<div class="section-h">歌曲库（'+m.songs.length+'）</div>'+
    (m.songs.length?m.songs.map(function(s,i){ return '<div class="list-item"><div class="grow"><div class="title ell">'+A.esc(s.title)+'</div>'+
      '<div class="tiny muted ell">'+A.esc(s.url)+'</div></div>'+
      '<button class="btn sm ghost" data-act="music.play" data-i="'+i+'">播放</button>'+
      '<button class="btn sm ghost" data-act="music.invite" data-i="'+i+'">邀请一起听</button></div>'; }).join(''):'<div class="empty">还没有歌曲，粘贴一条音频直链</div>')+
    '<div class="section-h">歌单（我 / 联系人都能自建）</div>'+
    '<div class="btn-row"><button class="btn sm primary" data-act="music.newList">＋ 新建歌单并命名</button></div>'+
    (m.playlists.length?m.playlists.map(function(p,i){ return '<div class="list-item"><div class="grow"><div class="title">'+A.esc(p.name)+'</div>'+
      '<div class="tiny muted">'+p.songIds.length+' 首 · '+(p.owner==='me'?'我':cname(p.owner))+'</div></div>'+
      '<button class="btn sm ghost" data-act="music.addToList" data-i="'+i+'">加入听过的</button></div>'; }).join(''):'')+
    '<div class="section-h">听过的（保留）</div>'+
    (m.listened.length?m.listened.map(function(id){ var s=m.songs.find(function(x){return x.id===id;});
      return '<div class="list-item"><div class="grow small">'+A.esc(s?s.title:id)+'</div></div>'; }).join(''):'<div class="empty">暂无</div>')+
    '</div>'; fab('music'); A.renderMini(); }});
A.on('music.add',function(){ A.formModal({title:'添加音频直链',fields:[{key:'url',label:'音频直链',type:'text',placeholder:'https://.../song.mp3'},
    {key:'title',label:'歌名',type:'text'}],onSubmit:function(v){ if(!isDirect(v.url)){A.toast('请用直链：粘贴 .mp3 / .m4a / .wav 等音频文件地址，平台分享页不支持','err');return true;}
    var m=music(); m.songs.push({id:A.uid('sg'),url:v.url.trim(),title:v.title.trim()||'未命名'}); saveMusic(m);
    A.toast('已添加，立刻能播','ok'); A.render(); }}); });
A.on('music.newList',function(){ A.formModal({title:'新建歌单',fields:[{key:'name',label:'歌单名',type:'text'},
    {key:'owner',label:'谁建的',type:'select',options:[{v:'me',l:'我'}].concat(cs().map(function(c){return {v:c.id,l:c.name};}))}],
    onSubmit:function(v){ if(!v.name.trim())return true; var m=music(); m.playlists.push({id:A.uid('pl'),name:v.name.trim(),owner:v.owner,songIds:[]});
      saveMusic(m); A.toast('歌单已建','ok'); A.render(); }}); });
A.on('music.addToList',function(el,ds){ var m=music(),p=m.playlists[+ds.i]; if(!p)return;
  m.listened.forEach(function(id){ if(p.songIds.indexOf(id)<0)p.songIds.push(id); }); saveMusic(m);
  A.toast('听过的 '+m.listened.length+' 首已加入','ok'); A.render(); });
A.on('music.play',function(el,ds){ var m=music(),s=m.songs[+ds.i]; if(!s)return;
  m.current=+ds.i; m.playing=true; if(m.listened.indexOf(s.id)<0)m.listened.push(s.id); saveMusic(m);
  playCurrent(); A.toast('正在播放：'+s.title,'ok'); A.render(); });
function playCurrent(){ var m=music(),s=m.songs[m.current]; if(!s)return;
  if(!A._audio)A._audio=new Audio(); A._audio.src=s.url; if(m.playing)A._audio.play().catch(function(){A.toast('该直链无法播放，请检查地址','err');}); else A._audio.pause(); }
A.on('music.toggle',function(){ var m=music(); m.playing=!m.playing; saveMusic(m); playCurrent(); A.renderMini(); A.toast(m.playing?'播放':'暂停','ok'); });
A.on('music.prev',function(){ var m=music(); if(!m.songs.length)return; m.current=(m.current-1+m.songs.length)%m.songs.length; saveMusic(m); playCurrent(); A.renderMini(); });
A.on('music.next',function(){ var m=music(); if(!m.songs.length)return; m.current=(m.current+1)%m.songs.length; saveMusic(m); playCurrent(); A.renderMini(); });
A.on('music.invite',function(el,ds){ if(!cs().length){A.toast('请先新建联系人','warn');return;}
  A.formModal({title:'邀请一起听',fields:[{key:'cid',label:'邀请谁',type:'select',options:cs().map(function(c){return {v:c.id,l:c.name};})},
    {key:'limit',label:'同意限时（分钟）',type:'number',value:6,'default':6}],
    onSubmit:function(v){ var key=A.active().key||('p:'+v.cid),m=music(),song=m.songs[+ds.i];
      var r=A.consent.request({action:'musicInvite',objKey:'listen:'+song.id,label:'邀请一起听',ownerKey:key,mine:true,limitMin:v.limit});
      if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){
        var mm=music(); mm.together={cid:v.cid,songId:song.id,startedAt:A.now(),elapsedMs:0}; mm.playing=true; mm.current=+ds.i;
        saveMusic(mm); playCurrent(); A.toast('一起听已开始','ok'); A.render(); } }); }}); });
A.on('music.stop',function(){ var m=music(); m.together=null; saveMusic(m); A.toast('已缩成小标识继续放（点 × 才停）','ok'); A.renderMini(); A.render(); });
A.on('music.x',function(){ var m=music(); m.together=null; m.playing=false; saveMusic(m); if(A._audio)A._audio.pause(); A.renderMini(); A.render(); A.toast('已关闭','ok'); });
/* 0.5 一起听时长只累计前台可见期间，暂停不计 */
A.listen('tick',function(){ var m=music(); if(!m.together||!m.playing)return;
  if(!A.isPanelVisible('music')&&!A.isPanelVisible('home'))return;
  m.together.elapsedMs=(m.together.elapsedMs||0)+1000; saveMusic(m);
  var el=document.querySelector('#screen [data-together-clock]'); if(el)el.textContent=A.fmtClock(m.together.elapsedMs); });
A.miniPlayerHTML = function(){ if(!A.g('musicFloating',1))return '<div></div>';
  var m=music(),s=m.songs[m.current]; return '<div class="mini-player"><div class="grow ell">'+(s?'♪ '+A.esc(s.title):'♪ 暂无歌曲')+'</div>'+
    '<button class="btn sm ghost" data-act="music.prev">‹</button><button class="btn sm ghost" data-act="music.toggle">'+(m.playing?'❚❚':'▶')+'</button>'+
    '<button class="btn sm ghost" data-act="music.next">›</button><button class="btn sm ghost" data-act="music.x">×</button></div>'; };
A.renderMini = function(){ var old=document.querySelector('#screen .mini-player'); if(old)old.remove();
  var box=document.querySelector('#screen .page'); if(box&&A.g('musicFloating',1)){ var d=document.createElement('div'); d.innerHTML=A.miniPlayerHTML(); if(d.firstElementChild)box.appendChild(d.firstElementChild); } };

/* ================= 悬浮播放器入口（从「高级功能」移出，独立） ================= */
A.page('floatingPlayer',{render:function(wrap){ var on=A.g('musicFloating',1);
  wrap.innerHTML=shell('悬浮音乐播放器')+'<div class="scroll"><div class="card"><div class="row between"><div class="title">显隐开关</div>'+
    '<div class="switch'+(on?' on':'')+'" data-act="music.floatToggle"><i></i></div></div>'+
    '<div class="small muted" style="margin-top:8px">独立入口；显隐开关也可在设置里改。主页 2 不点进音乐页就能上一首 / 下一首 / 暂停。</div></div>'+
    A.miniPlayerHTML()+'</div>'; fab('floatingPlayer'); }});
A.on('music.floatToggle',function(){ A.setG('musicFloating',A.g('musicFloating',1)?0:1); A.toast('已切换','ok'); A.render(); });
})();
