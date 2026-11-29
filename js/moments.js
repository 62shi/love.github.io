/* moments.js v28 — 朋友圈：全局一份、三视图、素材整条抽取、三方互通、软删、可移动 ←/＋ */
(function(){
'use strict';
var A=window.APP;
function moments(){ return A.g('moments',[])||[]; }
function save(list){ A.setG('moments',list); bump(); }
function bump(){ A.setG('momentVersion',(A.g('momentVersion',1)||1)+1); }
function authors(){ return [{v:'me',l:'我'}].concat(A.contacts().map(function(c){return {v:c.id,l:c.name};})); }
function authorName(id){ if(id==='me')return '我'; var c=A.contacts().find(function(x){return x.id===id;}); return c?c.name:'已删除联系人'; }
function validAuthor(id){ return id==='me'||A.contacts().some(function(c){return c.id===id;}); }
function mediaPool(cid){ return A.lib('media',cid).filter(function(r){return !r.deletedAt;}); }
function pickContent(cid){ var pool=mediaPool(cid); if(!pool.length)return null; return pool[A.randomIndex(pool.length)]; }
function bgFor(view,cid){ var m=A.g('momentBg',{});
  if(view==='all')return A.g('momentBgAll','')||m.all||'';
  if(view==='me')return m.me||''; return m[cid]||''; }
function setBg(view,cid,id){ if(view==='all'){ A.setG('momentBgAll',id); return; }
  var m=A.g('momentBg',{}); m[view==='me'?'me':cid]=id; A.setG('momentBg',m); }

A.page('moments',{render:function(wrap,params){
  var view=A.g('momentsView','all'),cid=A.active().cid||A.g('homeSlot1Cid',null)||(A.contacts()[0]||{}).id;
  var list=moments().filter(function(m){ return !m.deletedAt && validAuthor(m.authorId) &&
    (view==='all'||(view==='me'?m.authorId==='me':m.authorId!=='me')); });
  list.sort(function(a,b){return b.createdAt-a.createdAt;});
  var bg=bgFor(view,cid);
  A.setG('momentSeenVersion',A.g('momentVersion',1));
  wrap.innerHTML='<div class="topbar"><h1>朋友圈</h1>'+
    '<button class="btn sm ghost" data-act="moments.bg" data-view="'+view+'" data-cid="'+A.esc(cid||'')+'">换背景</button></div>'+
    '<div class="tabs">'+[['all','全部'],['me','我的'],['ta','他们的']].map(function(t){
      return '<button class="tab'+(view===t[0]?' on':'')+'" data-act="moments.view" data-v="'+t[0]+'">'+t[1]+'</button>'; }).join('')+'</div>'+
    '<div class="scroll"'+(bg?' data-cardbg="'+A.esc(bg)+'" style="background-image:linear-gradient(var(--tint),var(--tint)),var(--card-bg,none);background-size:cover"':'')+'>'+
      (list.length?list.map(cardHtml).join(''):'<div class="empty"><span class="e-ico">🫧</span>这里还没有动态<br><span class="tiny">点右下 ＋ 发表，或让梦角从可用内容里整条抽一条</span></div>')+
    '<div style="height:70px"></div></div>';
  A.applyCardBg(wrap); A.hydrateMedia(wrap);
  A.setFab('moments',[{key:'back',icon:'←',act:'nav.home1',def:{x:.06,y:.72}},
    {key:'plus',icon:'＋',primary:true,act:'moments.compose',def:{x:.86,y:.88}}]);
}});

function cardHtml(m){
  var likes=m.likes||[],comments=(m.comments||[]).filter(function(c){return !c.deletedAt;});
  var likeMine=likes.some(function(l){return l.authorId==='me';});
  return '<div class="moment" data-mid="'+A.esc(m.momentId)+'">'+
    '<div class="m-top"><div class="av round">'+A.esc(authorName(m.authorId).slice(0,1))+'</div>'+
      '<div class="grow"><div class="title">'+A.esc(authorName(m.authorId))+'</div><div class="tiny muted">'+A.fmtTime(m.createdAt)+'</div></div>'+
      '<button class="btn sm ghost" data-act="moments.del" data-id="'+A.esc(m.momentId)+'">删除</button></div>'+
    (m.text?'<div class="m-text">'+A.esc(m.text)+'</div>':'')+
    (m.mediaId?'<img class="m-img" data-media="'+A.esc(m.mediaId)+'" alt="动态图片">':'')+
    (m.source?'<div class="tiny muted" data-act="moments.source" data-id="'+A.esc(m.momentId)+'" style="text-decoration:underline dotted;cursor:pointer">来源：'+A.esc(m.source.lib||'')+' #'+A.esc(m.source.id||'')+'</div>':'')+
    (likes.length?'<div class="tiny" style="margin-top:8px"><span class="like-heart">🤍</span> '+likes.map(function(l){return A.esc(authorName(l.authorId));}).join('、')+'</div>':'')+
    (comments.length?'<div style="background:var(--bg2);border-radius:12px;padding:6px 10px;margin-top:8px">'+comments.map(function(c){
      return '<div class="cmt"><span class="cn">'+A.esc(authorName(c.authorId))+'</span>'+(c.replyTo?' <span class="muted">@'+A.esc(authorName(c.replyTo))+'</span>':'')+
        '：'+A.esc(c.text)+' <span class="tiny muted" data-act="moments.reply" data-id="'+A.esc(m.momentId)+'" data-to="'+A.esc(c.authorId)+'" style="cursor:pointer;text-decoration:underline dotted">回复</span>'+
        (c.source?' <span class="tiny muted">·来源</span>':'')+'</div>'; }).join('')+'</div>':'')+
    '<div class="m-acts"><span data-act="moments.like" data-id="'+A.esc(m.momentId)+'">'+(likeMine?'🤍':'♡')+' 点赞 ('+likes.length+')</span>'+
      '<span data-act="moments.comment" data-id="'+A.esc(m.momentId)+'">评论</span>'+
      '<span data-act="moments.reply" data-id="'+A.esc(m.momentId)+'" data-to="">回复</span></div></div>';
}

/* ---------- 发表：我从相册选图；TA 从可用内容整条抽取（我不能替他选、不生成图片、不联网） ---------- */
A.on('moments.compose',function(){ var cs=A.contacts();
  A.modal({title:'发表动态',desc:'我从手机相册选图或纯文字；梦角从自己的可用内容里整条抽取。点开每条动态的「来源」能看到来自哪个库哪一条。',
    body:'<div class="btn-row" style="padding:0;flex-direction:column;align-items:stretch">'+
      '<button class="btn primary block" data-act="moments.mine">我发一条（相册 / 纯文字）</button>'+
      (cs.length?cs.map(function(c){ return '<button class="btn ghost block" data-act="moments.ta" data-cid="'+A.esc(c.id)+'">'+A.esc(c.name)+' 发一条（本地规则整条抽取）</button>'; }).join(''):
        '<div class="hint">还没有梦角，先到「聊天」新建一位</div>')+
      '<button class="btn ghost block" data-act="moments.addMedia">往库里添加内容（文字 / 图片 / 表情 / 截屏）</button>'+
      '</div>',actions:[{label:'关闭',cls:'primary'}]}); });
A.on('moments.mine',function(){ A.closeModals();
  A.formModal({title:'我发一条',fields:[{key:'text',label:'文字（可留空发纯图片）',type:'textarea'},
    {key:'img',label:'从手机相册选图（可选）',type:'file',accept:'image/*'}],
    onSubmit:function(v){ var go=function(mediaId){ save(moments().concat([{momentId:A.uid('mo'),authorId:'me',createdAt:A.now(),
      text:v.text.trim(),mediaId:mediaId||'',source:null,likes:[],comments:[],version:A.g('momentVersion',1)}]));
      A.toast('已发表，刷新仍在','ok'); A.render(); };
      if(v.img)A.readFile(v.img).then(A.media.save).then(go); else go(''); }}); });
A.on('moments.ta',function(el,ds){ A.closeModals(); var cid=ds.cid,rec=pickContent(cid);
  if(!rec){ A.toast('暂无可用内容，请先添加','warn'); return; }
  save(moments().concat([{momentId:A.uid('mo'),authorId:cid,createdAt:A.now(),
    text:rec.type==='image'||rec.type==='screenshot'?'':rec.text,
    mediaId:rec.mediaId||'',type:rec.type,
    source:{lib:'media',id:rec.id,text:rec.text},likes:[],comments:[],version:A.g('momentVersion',1)}]));
  A.toast('已从 '+A.esc(authorName(cid))+' 的可用内容整条抽取','ok'); A.render(); });
A.on('moments.source',function(el,ds){ var m=moments().find(function(x){return x.momentId===ds.id;});
  if(m&&m.source)A.sourceModal(m.source); else A.toast('这条没有来源记录','warn'); });

/* ---------- 库：谁都能补充；给谁用（未勾选 = 所有人）；删除需同意 + 软删不裂图 ---------- */
A.on('moments.addMedia',function(){ A.closeModals(); var cs=A.contacts();
  A.formModal({title:'添加可用内容',desc:'文字 / 图片 / 表情 / 截屏。未勾选「给谁用」= 所有人可用。',
    fields:[{key:'kind',label:'类型',type:'select',options:[{v:'text',l:'文字'},{v:'image',l:'图片/截屏'},{v:'emoji',l:'表情'}]},
      {key:'text',label:'文字 / 表情原文',type:'text',hint:'图片类型可留空'},
      {key:'img',label:'图片或截屏文件',type:'file',accept:'image/*'},
      {key:'to',label:'给谁用（多选；不勾=所有人）',type:'textarea',placeholder:'留空 = 所有人；多人用逗号分隔联系人 id',hint:'当前联系人：'+cs.map(function(c){return c.name+'='+c.id;}).join('，')}],
    onSubmit:function(v){ var go=function(mediaId){ var to=(v.to||'').split(/[,，]/).map(function(s){return s.trim();}).filter(Boolean);
        A.addLib('media',{type:v.kind,text:v.text||'',mediaId:mediaId||'',visibleTo:to,source:'我添加'});
        A.toast('已添加到库','ok'); A.render(); };
      if(v.img)A.readFile(v.img).then(A.media.save).then(go); else go(''); }}); });
A.on('moments.del',function(el,ds){ var m=moments().find(function(x){return x.momentId===ds.id;}); if(!m)return;
  if(m.authorId==='me'){ A.confirm('删除这条动态？其评论一并软删。',function(){ doSoftDel(ds.id); }); }
  else { A.confirm('删除梦角的内容需对方同意，确认发起申请？',function(){
    var key=A.active().key||('p:'+(A.g('homeSlot1Cid',null)||''));
    var r=A.consent.request({action:'mediaDelete',objKey:'moment:'+ds.id,label:'删除一条动态',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
    if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved')doSoftDel(ds.id); }); }); } });
function doSoftDel(id){ var l=moments(),i=l.findIndex(function(m){return m.momentId===id;}); if(i<0)return;
  l[i].deletedAt=A.now(); (l[i].comments||[]).forEach(function(c){c.deletedAt=A.now();});
  A.toRecycle('moments',l[i]); save(l); A.toast('已软删，引用到的图片不会裂图','ok'); A.render(); }

/* ---------- 三方互通：点赞按 authorId 去重；回复两层平铺 + @谁；梦角的话整条取 ---------- */
function identityModal(title,cb){ var au=authors();
  A.formModal({title:title,fields:[{key:'who',label:'以谁的身份',type:'select',options:au}],
    onSubmit:function(v){ cb(v.who); }}); }
A.on('moments.like',function(el,ds){ identityModal('点赞（按作者去重）',function(who){
  var l=moments(),m=l.find(function(x){return x.momentId===ds.id;}); if(!m)return;
  m.likes=m.likes||[]; if(m.likes.some(function(x){return x.authorId===who;})){ A.toast('已点过赞（authorId 去重）','warn'); return; }
  m.likes.push({authorId:who,at:A.now()}); save(l); A.toast('已点赞','ok'); A.render();
  var h=document.querySelector('.moment[data-mid="'+ds.id+'"] .like-heart');
  if(h){h.classList.add('beat');setTimeout(function(){h.classList.remove('beat');},450);} }); });
function taLine(kind){ var rec=A.pick('reply','me'); return rec?rec:null; }
A.on('moments.comment',function(el,ds){ identityModal('评论',function(who){
  if(who!=='me'){ var rec=taLine(); if(!rec){A.toast('暂无可用字卡，请先添加','warn');return;}
    addComment(ds.id,who,rec.text,{lib:'reply',id:rec.id,text:rec.text},''); return; }
  A.formModal({title:'我的评论',fields:[{key:'text',label:'内容',type:'text'}],onSubmit:function(v){
    if(!v.text.trim())return true; addComment(ds.id,'me',v.text.trim(),null,''); }}); }); });
A.on('moments.reply',function(el,ds){ var to=ds.to||''; identityModal('回复（两层平铺 + @谁）',function(who){
  if(who!=='me'){ var rec=taLine(); if(!rec){A.toast('暂无可用字卡，请先添加','warn');return;}
    addComment(ds.id,who,rec.text,{lib:'reply',id:rec.id,text:rec.text},to); return; }
  A.formModal({title:'我的回复'+(to?' @'+A.esc(authorName(to)):''),fields:[{key:'text',label:'内容',type:'text'}],onSubmit:function(v){
    if(!v.text.trim())return true; addComment(ds.id,'me',v.text.trim(),null,to); }}); }); });
function addComment(id,who,text,source,replyTo){ var l=moments(),m=l.find(function(x){return x.momentId===id;}); if(!m)return;
  m.comments=m.comments||[]; m.comments.push({id:A.uid('cm'),authorId:who,text:text,replyTo:replyTo||'',source:source,at:A.now()});
  save(l); A.toast('已'+(replyTo?'回复':'评论')+'（内容'+(source?'整条取自回应库':'我手填')+'）','ok'); A.render(); }

/* ---------- 三视图与背景：方向按 0.6 ---------- */
A.on('moments.view',function(el,ds){ A.setG('momentsView',ds.v); A.render(); });
A.on('moments.bg',function(el,ds){ var view=ds.view,cid=ds.cid;
  if(view==='all'){ var i=document.createElement('input'); i.type='file'; i.accept='image/*';
    i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
      A.readFile(f).then(A.media.save).then(function(id){ if(id){setBg('all',cid,id);A.toast('「全部」视图背景已换（只有我能换）','ok');A.render();} }); }); i.click(); return; }
  A.modal({title:'更换朋友圈背景',desc:'我改他们的背景 → 他们同意；他们改我的 → 我同意。方向按 0.6 同意矩阵。',
    body:'<div class="btn-row" style="padding:0;flex-direction:column;align-items:stretch">'+
      '<button class="btn ghost block" data-act="moments.bgApply" data-view="'+view+'" data-cid="'+A.esc(cid)+'" data-dir="ta">我改他们的背景（需他们同意）</button>'+
      '<button class="btn ghost block" data-act="moments.bgApply" data-view="'+view+'" data-cid="'+A.esc(cid)+'" data-dir="me">他们申请改我的背景（我受理）</button></div>',
    actions:[{label:'关闭',cls:'primary'}]}); });
A.on('moments.bgApply',function(el,ds){ A.closeModals(); var view=ds.view,cid=ds.cid,dir=ds.dir;
  var i=document.createElement('input'); i.type='file'; i.accept='image/*';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
    A.readFile(f).then(A.media.save).then(function(id){ if(!id)return;
      if(view==='me'&&dir==='me'){ var r=A.consent.request({action:'bgChangeMe',objKey:'bg:me',label:'他们改我的朋友圈背景',ownerKey:'p:'+(cid||A.g('homeSlot1Cid')),mine:false,
        initiator:'TA',approver:'我',limitMin:A.g('consentLimitMin',6)});
        if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){setBg(view,cid,id);A.toast('我已同意，背景已换','ok');A.render();} }); }
      else { var key=dir==='ta'?'p:'+cid:A.active().key;
        var r2=A.consent.request({action:'bgChangeTa',objKey:'bg:'+cid,label:'我改他们的朋友圈背景',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
        if(r2&&!r2.direct)A.consent.attach(r2.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){setBg(view,cid,id);A.toast('对方已同意，背景已换','ok');A.render();} }); } }); }); i.click(); });

/* ---------- 版本号：只在有新增时重绘；离线期间用版本号差 ---------- */
A.listen('foreground',function(){ var v=A.g('momentVersion',1),seen=A.g('momentSeenVersion',v);
  if(v>seen&&A.isPanelVisible('moments')){ A.toast('离线期间有 '+(v-seen)+' 条新互动','ok'); A.setG('momentSeenVersion',v); A.render(); } });
})();
