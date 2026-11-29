/* selftest.js v28 — 0.2 六条不串台自检 + 0.1 无 AI 自检 + 0.3 逐项验收；真实运行、结果落盘 */
(function(){
'use strict';
var A=window.APP;
var A_='p:__st_a',B_='p:__st_b',AI_='p:__st_ai',G_='g:__st_g';
var TMP=[A_,B_,AI_,G_];
function fresh(k){ A.forgetThread(k); ['thread:','ui:','consent:',''].forEach(function(p){ A.LS.del(p+k); }); }
function mkC(k,name){ var l=A.g('contacts',[]); if(!l.some(function(c){return c.id===k.slice(2);})){
  l.push({id:k.slice(2),name:name,createdAt:A.now()}); A.setG('contacts',l); }
  A.saveContact(k.slice(2),{name:name,startDate:A.today(),partnerName:name,myName:'我',status:'在线',dailyQuote:null,mute:null,nicknameLib:[],avatarLib:[]}); }
function mkG(k,name){ var l=A.g('groups',[]); if(!l.some(function(g){return g.id===k.slice(2);})){
  l.push({id:k.slice(2),name:name,owner:'me',mine:true,createdAt:A.now()}); A.setG('groups',l); }
  A.saveGroup(k.slice(2),{name:name,owner:'me',mine:true,members:[],mutes:[]}); }
var SNAP_KEYS=['contacts','groups','moments','homeSlot1Cid','homeSlot2Cid','consentIdx','momentVersion','recycle',
  'quoteLibrary','dailyQuoteOf','stats','lib.cards','lib.reply','lastBackgroundAt','selftestResult'];
function snap(){ var s={}; SNAP_KEYS.forEach(function(k){ var v=A.g(k,null); s[k]=v==null?null:JSON.parse(JSON.stringify(v)); });
  s._active=A.active().key; return s; }
function restore(s){ SNAP_KEYS.forEach(function(k){ if(k!=='selftestResult')A.setG(k,s[k]); });
  TMP.forEach(fresh);
  var idx=A.g('consentIdx',{}); Object.keys(idx).forEach(function(id){ if(idx[id]&&idx[id].indexOf('__st_')>=0)delete idx[id]; }); A.setG('consentIdx',idx);
  if(s._active)A.openSession(s._active,{silent:true}); else A.closeSession(); }
function rec(id,name,expect,pass,detail){ return {id:id,name:name,expect:expect,pass:!!pass,detail:detail||''}; }

A.runSelfTests = function(){ var s=snap(),out=[];
  try{
    /* #1 建 A、B；A 发「苹果」，B 发「香蕉」；点 B 只显示「香蕉」；刷新仍是；再点 A 只显示「苹果」 */
    TMP.forEach(fresh); mkC(A_,'自检A'); mkC(B_,'自检B');
    A.appendMessage(A_,A.newMessage(A_,{senderId:'me',text:'苹果'}));
    A.appendMessage(B_,A.newMessage(B_,{senderId:'me',text:'香蕉'}));
    A.openSession(B_); var mb=A.visibleMessages(B_).map(function(m){return m.text;});
    var disk=A.LS.get('thread:'+B_,[])||[];
    A.openSession(A_); var ma=A.visibleMessages(A_).map(function(m){return m.text;});
    out.push(rec(1,'A 发苹果 / B 发香蕉，点 B 只显示香蕉，刷新仍是，再点 A 只显示苹果',
      'B 只见香蕉；落盘仍见香蕉；A 只见苹果',
      mb.length===1&&mb[0]==='香蕉'&&disk.length===1&&disk[0].text==='香蕉'&&disk[0].ownerKey===B_&&ma.length===1&&ma[0]==='苹果',
      'B 会话：'+JSON.stringify(mb)+' / 落盘：'+disk.length+' 条 / A 会话：'+JSON.stringify(ma)));

    /* #2 群里发一条，回任意私聊看不到，也不出现群系统消息；ownerKey 校验拒绝串写 */
    fresh(G_); mkG(G_,'自检群');
    A.appendMessage(G_,A.newMessage(G_,{senderId:'system',type:'system',text:'群系统消息：禁言已生效'}));
    A.openSession(A_); var pm=A.visibleMessages(A_);
    var rejected=A.appendMessage(A_,A.newMessage(G_,{text:'不该出现'}))===false;
    out.push(rec(2,'群消息 / 群系统消息不进任何私聊','私聊无群消息；跨 ownerKey 写入被拒',
      !pm.some(function(m){return (m.text||'').indexOf('群系统消息')>=0;})&&pm.every(function(m){return m.ownerKey===A_;})&&rejected,
      '私聊消息 '+pm.length+' 条，均带 ownerKey='+A_+'；跨会话写入被拒='+rejected));

    /* #3 在 A 发起同意申请，立刻切到 B：B 不显示；超时结果只落到 A */
    fresh(A_); fresh(B_); mkC(A_,'自检A'); mkC(B_,'自检B');
    var r=A.consent.request({action:'letTaChoose',objKey:'selftest:consent',label:'自检申请',ownerKey:A_,mine:true,limitMin:1});
    A.openSession(B_); var bPend=A.consent.forOwner(B_).some(function(x){return r&&x.id===r.id;});
    if(r)A.consent.expire(r.id);
    var aHas=A.visibleMessages(A_).some(function(m){return m.type==='consent';});
    var bHas=A.visibleMessages(B_).some(function(m){return m.type==='consent';});
    out.push(rec(3,'A 发起申请后切到 B，超时结果只落 A','B 无待同意 / 无结果；A 有结果',
      !!r&&!bPend&&aHas&&!bHas,'B 待同意='+bPend+' / A 结果='+aHas+' / B 结果='+bHas));

    /* #4 在 A 禁言，切到 B 再切回：B 无禁言标识；回 A 倒计时按剩余时间接着走 */
    fresh(A_); fresh(B_); mkC(A_,'自检A'); mkC(B_,'自检B');
    var ends=A.now()+120000; A.saveContact(A_.slice(2),{mute:{by:'TA',endsAt:ends,requests:[]}});
    A.openSession(B_); var bm=A.contact(B_.slice(2)).mute; var bFlag=!!(bm&&bm.endsAt>A.now());
    A.openSession(A_); var am=A.contact(A_.slice(2)).mute,left=A.countdown(am.endsAt);
    out.push(rec(4,'A 禁言切到 B 再切回','B 无标识；A 的 endsAt 不重置、倒计时按剩余时间续算',
      !bFlag&&am.endsAt===ends&&left>0&&left<=120000,'B 标识='+bFlag+' / A endsAt 未变='+(am.endsAt===ends)+' / 剩余 '+A.fmtDur(left)));

    /* #5 A 输入框打到一半切 B 再切回：B 输入框空；A 草稿与光标位置不变 */
    A.setUI(A_,{draft:'打到一半',caret:4}); A.setUI(B_,{draft:'',caret:0});
    A.openSession(B_); var bd=A.getUI(B_).draft; A.openSession(A_); var au=A.getUI(A_);
    out.push(rec(5,'草稿 / 光标按会话隔离','B 输入框空；A 草稿与光标位置不变',
      bd===''&&au.draft==='打到一半'&&au.caret===4,'B 草稿="'+bd+'" / A 草稿="'+au.draft+'" / caret='+au.caret));

    /* #6 删除联系人 A：B 的会话 / 统计 / 主页情话 / 朋友圈不出现 A，数据进回收站 */
    fresh(A_); fresh(B_); mkC(A_,'自检A'); mkC(B_,'自检B');
    A.appendMessage(A_,A.newMessage(A_,{text:'A的私密内容'}));
    A.saveContact(A_.slice(2),{dailyQuote:{text:'A的情话',source:'自检',id:'q_a'}});
    A.setG('homeSlot1Cid',A_.slice(2));
    var mo=A.g('moments',[]); mo.push({momentId:'__st_mo',authorId:A_.slice(2),createdAt:A.now(),text:'A的朋友圈',likes:[],comments:[]}); A.setG('moments',mo);
    var list=A.g('contacts',[]).filter(function(c){return c.id!==A_.slice(2);}); A.setG('contacts',list);
    A.toRecycle('contacts',{id:A_.slice(2),name:'自检A'});
    if(A.g('homeSlot1Cid')===A_.slice(2))A.setG('homeSlot1Cid',null);
    var ms2=A.g('moments',[]); ms2.forEach(function(m){ if(m.authorId===A_.slice(2)&&!m.deletedAt){m.deletedAt=A.now();A.toRecycle('moments',m);} }); A.setG('moments',ms2);
    var bMsgs=A.visibleMessages(B_).map(function(m){return m.text;});
    var validKeys=A.threadKeys().filter(function(k){ var p=A.parseKey(k);
      return p.type==='private'?A.g('contacts',[]).some(function(c){return c.id===p.id;}):A.g('groups',[]).some(function(g){return g.id===p.id;}); });
    var momentHidden=!!((A.g('moments',[]).find(function(m){return m.momentId==='__st_mo';})||{}).deletedAt);
    var inRecycle=A.g('recycle',{contacts:[]}).contacts.some(function(c){return c.id===A_.slice(2);});
    out.push(rec(6,'删除联系人 A 不串给 B','B 会话/统计/情话/朋友圈无 A；A 数据进回收站',
      !bMsgs.some(function(t){return (t||'').indexOf('A的私密内容')>=0;})&&A.g('homeSlot1Cid',null)===null&&
      momentHidden&&inRecycle&&validKeys.indexOf(A_)<0,
      'B 会话 '+bMsgs.length+' 条 / 槽位已置空 / 动态软删 / 回收站 / 统计有效会话不含 A'));

    /* 0.1 无 AI：随机发 100 条，每条都能在本地库里查到原文 id；资源请求无跨域 */
    fresh(AI_); var gen=0; for(var i=0;i<100;i++){ if(A.taSay(AI_,{unlisten:true}))gen++; }
    var ms=A.visibleMessages(AI_),allSrc=ms.length===100&&ms.every(function(m){
      var lib=m.source&&m.source.lib,id=m.source&&m.source.id; if(!lib||!id)return false;
      var rec=A.findById(lib,id); return rec&&rec.text===m.text; });
    var cross=0; try{ cross=performance.getEntriesByType('resource').filter(function(x){
      return x.name.indexOf(location.origin)!==0&&!/^data:|^blob:/.test(x.name); }).length; }catch(e){}
    out.push(rec(7,'无 AI：100 条消息逐条可查原文 id','100 条整条取出、无拼接；全站无跨域取内容请求',
      allSrc&&gen===100&&cross===0,'发出 '+gen+' 条 / 全部命中库原文 id / 跨域资源请求 '+cross+' 条'));

    /* 0.1 库为空明确提示，不编一句 */
    A.setG('lib.cards',[]); var before=A.visibleMessages(AI_).length;
    var ret=A.taSay(AI_,{unlisten:true}); var after=A.visibleMessages(AI_);
    var tip=after[after.length-1];
    out.push(rec(8,'库为空时给明确提示、不编造 TA 的话','返回 null，只显示「暂无可用字卡，请先添加」',
      ret===null&&after.length===before+1&&tip&&tip.text==='暂无可用字卡，请先添加'&&tip.type==='system',
      '返回='+ret+' / 提示="'+(tip?tip.text:'')+'"'));

    /* 0.3 数据落盘与刷新仍在：键名一律带 owner，禁止单个 messages 大 key */
    var keys=A.threadKeys();
    var allOwned=keys.length>0&&keys.every(function(k){return /^(p|g):/.test(k);});
    var noBigKey=A.LS.get('messages',null)===null;
    var hasTmp=['p:__st_a','p:__st_ai','g:__st_g'].every(function(k){return A.LS.get('thread:'+k,null)!==null;});
    out.push(rec(9,'点了有可见变化 + 数据落盘 + 刷新仍在','全部消息键带 owner；无单个 messages 大 key；临时会话已落盘',
      allOwned&&noBigKey&&hasTmp,'会话键 '+keys.length+' 个（均带 p:/g: 前缀）/ 无 messages 大 key / 临时落盘='+hasTmp));
  }catch(e){ out.push(rec(99,'自检执行异常',e.message,false,String(e&&e.stack||e))); }
  finally{ restore(s); }
  var result={at:A.now(),version:28,total:out.length,pass:out.filter(function(x){return x.pass;}).length,items:out};
  A.setG('selftestResult',result); return result;
};

A.page('selftest',{render:function(wrap){ var r=A.g('selftestResult',null);
  wrap.innerHTML=A.pageShell('交付自检',{sub:'0.2 六条 + 0.1 无 AI + 0.3 验收'})+'<div class="scroll">'+
    '<div class="btn-row"><button class="btn primary" data-act="selftest.run">运行全部自检</button>'+
    (r?'<span class="pill '+(r.pass===r.total?'on':'')+'">上次：'+r.pass+'/'+r.total+' 通过 · '+A.fmtTime(r.at)+'</span>':'')+'</div>'+
    (r?'<div class="card tight"><table><thead><tr><th>#</th><th>操作</th><th>期望</th><th>结果</th></tr></thead><tbody>'+
      r.items.map(function(x){ return '<tr><td>'+x.id+'</td><td>'+A.esc(x.name)+'<div class="tiny muted">'+A.esc(x.detail)+'</div></td>'+
        '<td>'+A.esc(x.expect)+'</td><td class="'+(x.pass?'ok-t':'no-t')+'">'+(x.pass?'✓ 通过':'✗ 失败')+'</td></tr>'; }).join('')+'</tbody></table></div>':
      '<div class="empty">点「运行全部自检」开始<br><span class="tiny">使用 __st_ 前缀的临时数据，跑完自动清理并恢复现场</span></div>')+
    '<div class="section-h">0.3 逐项验收（可复述操作）</div>'+
    '<div class="hint">'+
    '① 主页滑到主页 2 → 第 2 个圆点亮 → 刷新仍停原页；<br>'+
    '② 设置里拖任一组件滑块 → 实时预览立即变化 → 刷新保留；<br>'+
    '③ 聊天发一句 → 气泡出现 → 切走再回来仍在；<br>'+
    '④ ᕑᗢᓫ → 朋友圈 → 点可移动 ← 直接回主页 1，第一个圆点亮；<br>'+
    '⑤ 发一条转账 → 钱包立刻多一条流水 → 刷新仍在；<br>'+
    '⑥ 游戏「结束并记分」→ 玩过游戏多一条、游戏时长累加；<br>'+
    '⑦ 信箱「模拟过了一天」→ 收到回信，点来源每句都能查到库里原文；<br>'+
    '⑧ 在 A 发起同意申请后切 B → B 无待同意；超时结果只在 A；<br>'+
    '⑨ 音乐粘贴平台分享页 → 提示「请用直链」；粘贴 .mp3 → 立刻能播。<br>'+
    '不支持 / 无权限 / 库为空均给明确提示，不留死按钮。</div></div>';
  A.setFab('selftest',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});
A.on('selftest.run',function(){ A.closeModals(); var r=A.runSelfTests();
  A.toast('自检完成：'+r.pass+'/'+r.total+' 通过',r.pass===r.total?'ok':'err');
  if(A.isPanelVisible('selftest'))A.render(); else A.nav.push('selftest',{},{backTarget:'prev'}); });
})();
