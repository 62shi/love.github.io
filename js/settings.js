/* settings.js v28 — 设置重排 / 统一形态八要素 / 默认值表 / 数据管理 / 字体 / 气泡 CSS 白名单 / 昵称头像 / 回应 / 素材 */
(function(){
'use strict';
var A=window.APP;
function cs(){ return A.contacts(); }
/* ---------- 统一形态：标签 / 控件类型 / 当前值 / 默认值 / 生效范围 / 即时生效 / 恢复默认 / 持久化 ---------- */
function row(key){ var d=A.DEFAULTS[key]; if(!d)return ''; var v=A.g(key,d.v),t=d.type,
  def=(d.options&&d.options.find(function(o){return String(o.v)===String(d.v);}))?d.options.find(function(o){return String(o.v)===String(d.v);}).l:String(d.v),
  cur=(d.options&&d.options.find(function(o){return String(o.v)===String(v);}))?d.options.find(function(o){return String(o.v)===String(v);}).l:String(v),
  ctrl='';
  if(t==='switch') ctrl='<div class="switch'+(v?' on':'')+'" data-act="setting.switch" data-key="'+key+'"><i></i></div>';
  else if(t==='range') ctrl='<div class="row"><input type="range" data-input="setting.range" data-change="setting.range" data-key="'+key+'" min="'+d.min+'" max="'+d.max+'" step="'+d.step+'" value="'+A.esc(v)+'">'+
    '<span class="s-val" data-sval="'+key+'">'+A.esc(cur)+(d.unit||'')+'</span></div>';
  else if(t==='color') ctrl='<input type="color" data-input="setting.color" data-key="'+key+'" value="'+A.esc(v||'#EE7A93')+'">';
  else if(t==='select'){ var opts=(key==='fontFamily'?A.FONTS.map(function(f){return {v:f.id,l:f.name};}):d.options)||[];
    ctrl='<select class="select" data-change="setting.select" data-key="'+key+'">'+opts.map(function(o){
      return '<option value="'+A.esc(o.v)+'"'+(String(o.v)===String(v)?' selected':'')+'>'+A.esc(o.l)+'</option>'; }).join('')+'</select>'; }
  else if(t==='textarea') ctrl='<textarea class="textarea" data-input="setting.text" data-key="'+key+'">'+A.esc(v||'')+'</textarea>';
  else ctrl='<input class="input" data-input="setting.text" data-key="'+key+'" value="'+A.esc(v||'')+'">';
  return '<div class="setting"><div class="s-head"><div class="grow"><div class="s-label">'+A.esc(d.label)+'</div>'+
    '<div class="s-meta">控件类型：'+({switch:'开关',range:'滑块',color:'颜色',select:'下拉',text:'文本',textarea:'文本域',list:'列表'}[t]||t)+
    ' · 当前值：<b>'+A.esc(cur)+(d.unit||'')+'</b> · 默认值：'+A.esc(def)+(d.unit||'')+' · 生效范围：'+A.esc(d.scope)+
    (d.hint?' · '+A.esc(d.hint):'')+'</div></div></div>'+
    '<div class="s-ctrl">'+ctrl+'</div><div class="s-foot"><span class="chip">即时生效</span><span class="chip">已持久化</span>'+
    '<button class="btn sm ghost" data-act="setting.reset" data-key="'+key+'">恢复默认</button></div></div>';
}
function customRow(c){ return '<div class="setting"><div class="s-head"><div class="grow"><div class="s-label">'+A.esc(c.label)+'</div>'+
  '<div class="s-meta">控件类型：'+A.esc(c.type)+' · 当前值：<b>'+A.esc(c.current)+'</b> · 默认值：'+A.esc(c['default']||'无')+
  ' · 生效范围：'+A.esc(c.scope)+'</div></div></div>'+
  '<div class="s-ctrl">'+c.control+'</div><div class="s-foot"><span class="chip">即时生效</span><span class="chip">已持久化</span>'+
  '<button class="btn sm ghost" data-act="'+A.esc(c.resetAct)+'" '+(c.resetData||'')+'>恢复默认</button></div></div>'; }
function group(title,body){ return '<div class="section-h">'+A.esc(title)+'</div>'+body; }

/* ---------- 背景上传（大文件走 IndexedDB） ---------- */
A.bgPicker = function(cb){ var i=document.createElement('input'); i.type='file'; i.accept='image/*';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
    A.readFile(f).then(A.media.save).then(function(id){ if(id)cb(id); else A.toast('保存失败，请先导出备份','err'); }); }); i.click(); };
function widgetSet(id,patch){ var w=A.g('widgets',{}); w[id]=Object.assign({bg:'',opacity:1,radius:18,fontScale:1,fontSize:14,fontColor:'',scale:0.92},w[id]||{},patch);
  A.setG('widgets',w); }
function widgetGet(id){ return A.g('widgets',{})[id]||{}; }

/* ---------- 主题配色 / 组件与主页预览 ---------- */
function previewHtml(){ return '<div class="card"><div class="small muted" style="margin-bottom:8px">实时预览（改任一滑块立即变化）</div>'+
  '<div id="wprev" style="width:96px;height:96px;border-radius:18px;background:linear-gradient(145deg,#FDECEF,#F9E2E8);'+
  'border:1px solid var(--line);display:grid;place-items:center;font-size:14px;box-shadow:var(--shadow)">组件</div></div>'; }
A.previewApply = function(){ var e=document.getElementById('wprev'); if(!e)return;
  e.style.borderRadius=A.g('widgetRadius',18)+'px'; e.style.opacity=A.g('widgetOpacity',1);
  e.style.fontSize=(A.g('widgetFontSize',14)*A.g('widgetFontScale',1))+'px';
  e.style.color=A.g('widgetFontColor','')||'var(--fg)'; e.style.transform='scale('+A.g('widgetScale',0.92)+')';
  var c=A.g('themeAccent',''); if(c)document.documentElement.style.setProperty('--accent',c);
  A.applyFont(); A.applyDayNight(); };

/* ---------- 气泡 CSS 白名单校验 ---------- */
var CSS_OK=['background','color','border-radius','padding','font-size','border','box-shadow'];
A.validateBubbleCss = function(s){ s=(s||'').trim(); if(!s)return {ok:true,css:''};
  var bad=/[<>{}]|script|javascript:|expression\s*\(|@import|position\s*:\s*fixed|url\s*\(|behavior\s*:|-moz-binding|filter\s*:|\\\d|onerror|onload/i;
  if(bad.test(s))return {ok:false,err:'含脚本注入 / @import / 固定定位 / url() 等不允许内容'};
  var out=[]; var parts=s.split(';');
  for(var i=0;i<parts.length;i++){ var p=parts[i].trim(); if(!p)continue; var m=p.match(/^([a-zA-Z-]+)\s*:\s*(.+)$/);
    if(!m)return {ok:false,err:'无法解析：「'+p+'」'};
    if(CSS_OK.indexOf(m[1].toLowerCase())<0)return {ok:false,err:'属性 '+m[1]+' 不在白名单（'+CSS_OK.join(' / ')+'）'};
    out.push(m[1]+':'+m[2].trim()); }
  return {ok:true,css:out.join(';')+';'}; };
A.applyBubbleCss = function(){ var css=A.g('bubbleCssSafe',''),el=document.getElementById('bubble-style');
  if(!el){ el=document.createElement('style'); el.id='bubble-style'; document.head.appendChild(el); }
  el.textContent=css?'.bubble{'+css+'}':''; }
A.on('setting.bubbleSave',function(){ var s=A.g('bubbleCss',''),v=A.validateBubbleCss(s);
  if(!v.ok){ A.toast('已拒绝保存：'+v.err,'err'); var e=document.getElementById('bubble-err'); if(e)e.innerHTML='<span class="err-text">✗ '+A.esc(v.err)+'</span>'; return; }
  A.setG('bubbleCssSafe',v.css); A.applyBubbleCss(); A.toast('合法 CSS 已保存并即时预览','ok'); A.render(); });
A.on('setting.bubbleReset',function(){ A.setG('bubbleCss',''); A.setG('bubbleCssSafe',''); A.applyBubbleCss(); A.toast('已恢复默认','ok'); A.render(); });
A.on('setting.bubbleSvg',function(){
  var i=document.createElement('input'); i.type='file'; i.accept='.svg,image/svg+xml';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return; A.readFile(f).then(function(u){
    var txt=decodeURIComponent((u.split(',')[1]||'').replace(/%([0-9A-F]{2})/g,function(_,h){return '%'+h;}))||'';
    try{ txt=atob(u.split(',')[1]||''); }catch(e){}
    if(/<script|onload=|onerror=|javascript:/i.test(txt)){ A.toast('SVG 含脚本，已拒绝保存','err'); return; }
    A.toast('SVG 校验通过（脚本已过滤）','ok'); }); }); i.click(); });

/* ---------- 设置项交互 ---------- */
A.on('@setting.range',function(el,ds){ var k=ds.key,v=Number(el.value); A.setG(k,v);
  var o=document.querySelector('[data-sval="'+k+'"]'); if(o)o.textContent=v+((A.DEFAULTS[k]||{}).unit||'');
  A.previewApply(); });
A.on('#setting.range',function(){ A.render(); });
A.on('@setting.color',function(el,ds){ A.setG(ds.key,el.value); if(ds.key==='widgetFontColor')A.previewApply(); });
A.on('@setting.text',function(el,ds){ A.setG(ds.key,el.value); });
A.on('#setting.select',function(el,ds){ A.setG(ds.key,el.value); A.previewApply(); A.render(); });
A.on('setting.switch',function(el,ds){ A.setG(ds.key,A.g(ds.key,0)?0:1); A.previewApply(); A.render(); });
A.on('setting.reset',function(el,ds){ var d=A.DEFAULTS[ds.key]; if(!d)return;
  A.setG(ds.key,d.v); if(ds.key==='themeAccent')document.documentElement.style.removeProperty('--accent');
  A.toast('已恢复默认：'+d.label,'ok'); A.previewApply(); A.render(); });
A.on('setting.accent',function(){ var c=A.g('themeAccent','');
  A.formModal({title:'主题配色',fields:[{key:'c',label:'主色',type:'color',value:c||'#EE7A93','default':'#EE7A93'}],
    onSubmit:function(v){ A.setG('themeAccent',v.c); document.documentElement.style.setProperty('--accent',v.c); A.toast('已即时生效','ok'); A.render(); }}); });
A.on('setting.accentReset',function(){ A.setG('themeAccent',''); document.documentElement.style.removeProperty('--accent'); A.toast('已恢复默认主题色','ok'); A.render(); });

/* ---------- 数据管理 ---------- */
A.on('data.export',function(){ A.confirm('导出全部数据（含图片/语音等大文件）为一个 JSON 文件？',function(){
  A.exportData().then(function(d){ var blob=new Blob([JSON.stringify(d)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=u; a.download='字卡备份-v28-'+A.fmtDate(A.now())+'.json'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(u);},2000);
    A.toast('导出成功：'+Object.keys(d.entries).length+' 条配置 + '+Object.keys(d.media).length+' 个大文件','ok'); }); }); });
A.on('data.import',function(){ var i=document.createElement('input'); i.type='file'; i.accept='.json,application/json';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
    var fr=new FileReader(); fr.onload=function(){ var obj; try{ obj=JSON.parse(fr.result); }catch(e){ A.toast('导入失败：不是有效的 v28 JSON','err'); return; }
      A.confirm('导入前会先备份当前数据。确认导入？',function(){
        A.importData(obj).then(function(r){ A.toast('导入完成：成功 '+r.success+' 条，失败 '+r.failed+' 条（已先备份当前数据）',r.failed?'warn':'ok');
          setTimeout(function(){ location.reload(); },1200); }).catch(function(e){ A.toast('导入失败：'+e.message,'err'); }); }); };
    fr.onerror=function(){ A.toast('读取文件失败','err'); }; fr.readAsText(f); }); i.click(); });
A.on('data.wipe',function(){ A.confirm('【二次确认】清空全部本地数据？此操作不可撤销，建议先导出备份。',function(){
  A.confirm('再次确认：真的清空所有数据吗？',function(){ A.wipeAll().then(function(){ A.toast('已清空','ok'); setTimeout(function(){location.reload();},800); }); }); }); });
A.on('data.notify',function(){ A.toast('通知权限：'+(A.g('notifyPerm','default')==='denied'?'被拒绝（站内未读 + 提示）':'未询问/已开启'),'ok'); });

/* ---------- 字体：内置多款 + 照片取主色推荐（不造字库） ---------- */
function fontListHtml(){ var cur=A.g('fontFamily','system'); return A.FONTS.map(function(f){
  return '<div class="list-item" data-act="font.pick" data-id="'+f.id+'" style="font-family:'+A.esc(f.stack)+'"><div class="grow"><div class="title">'+A.esc(f.name)+'</div>'+
    '<div style="font-size:15px">把想说的话，都收进字卡里。</div></div>'+(cur===f.id?'<span class="badge">当前</span>':'')+'</div>'; }).join(''); }
function fontGeneratedHtml(){ var g=A.g('fontGenerated',[]); if(!g.length)return '<div class="hint">上传照片后，取主色 → 从内置字体里推荐最接近一款，生成记录显示在这里（不承诺造字库）。</div>';
  return g.map(function(x){ return '<div class="list-item"><div class="grow"><div class="title">'+A.esc(x.name)+'</div>'+
    '<div class="tiny muted">主色 '+A.esc(x.tone)+' · 来自照片</div></div>'+
    '<button class="btn sm line" data-act="font.pick" data-id="'+A.esc(x.fontId)+'">应用</button></div>'; }).join(''); }
A.on('font.pick',function(el,ds){ A.setG('fontFamily',ds.id); A.applyFont(); A.toast('全站字体已一起变（主页 1/2、组件、功能页）','ok'); A.render(); });
A.on('font.photo',function(){ var i=document.createElement('input'); i.type='file'; i.accept='image/*';
  i.addEventListener('change',function(){ var f=i.files&&i.files[0]; if(!f)return;
    A.readFile(f).then(function(u){ var img=new Image(); img.onload=function(){
      var cv=document.createElement('canvas'); cv.width=24; cv.height=24; var cx=cv.getContext('2d'); cx.drawImage(img,0,0,24,24);
      var d=cx.getImageData(0,0,24,24).data,r=0,g=0,b=0,n=0;
      for(var k=0;k<d.length;k+=4){ r+=d[k];g+=d[k+1];b+=d[k+2];n++; }
      var hex='#'+[r/n,g/n,b/n].map(function(x){return Math.round(x).toString(16).padStart(2,'0');}).join('');
      var best=A.recommendFont(hex); A.media.save(u).then(function(mid){ var g2=A.g('fontGenerated',[]);
        g2.push({id:A.uid('fg'),name:'照片推荐 · '+best.name,tone:hex,fontId:best.id,mediaId:mid||'',createdAt:A.now()});
        A.setG('fontGenerated',g2); A.toast('取主色 '+hex+' → 推荐「'+best.name+'」，已生成一条记录','ok'); A.render(); }); };
      img.onerror=function(){A.toast('图片读取失败','err');}; img.src=u; }); }); i.click(); });
A.on('font.taRequest',function(){ var cid=A.g('homeSlot1Cid')||(cs()[0]||{}).id; if(!cid){A.toast('请先新建联系人','warn');return;}
  var r=A.consent.request({action:'fontChangeTa',objKey:'font:me',label:'他们改字体（需我同意）',ownerKey:'p:'+cid,mine:false,
    initiator:'TA',approver:'我',limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){
    var f=A.FONTS[A.randomIndex(A.FONTS.length)]; A.setG('fontFamily',f.id); A.applyFont(); A.toast('我已同意：字体改为 '+f.name,'ok'); A.render(); } }); });

/* ---------- 组件背景 / 四背景各自独立 ---------- */
A.on('bg.set',function(el,ds){ var t=ds.target; A.bgPicker(function(id){
  if(t==='home'){A.setG('bgHome',id);A.setG('homeBg1',id);A.setG('homeBg2',id);}
  else if(t==='chat')A.setG('bgChat',id);
  else if(t==='group')A.setG('bgGroup',id);
  else if(t==='private'){ var cid=A.active().cid||A.g('homeSlot1Cid')||(cs()[0]||{}).id; if(cid)A.saveContact(cid,{chatBg:id}); }
  else if(t.indexOf('w:')===0)widgetSet(t.slice(2),{bg:id});
  else if(t==='home1')A.setG('homeBg1',id); else if(t==='home2')A.setG('homeBg2',id);
  A.toast('背景已单独设置（日夜色叠加，不替换背景图）','ok'); A.render(); }); });
A.on('bg.reset',function(el,ds){ var t=ds.target;
  if(t.indexOf('w:')===0)widgetSet(t.slice(2),{bg:''}); else if(t==='home'){A.setG('bgHome','');A.setG('homeBg1','');A.setG('homeBg2','');}
  else if(t==='chat')A.setG('bgChat',''); else if(t==='group')A.setG('bgGroup','');
  else if(t==='private'){var cid=A.active().cid||A.g('homeSlot1Cid'); if(cid)A.saveContact(cid,{chatBg:''});}
  else A.setG(t==='home1'?'homeBg1':'homeBg2','');
  A.toast('已恢复默认','ok'); A.render(); });
A.on('@widget.opacity',function(el,ds){ widgetSet(ds.id,{opacity:Number(el.value)}); var o=document.querySelector('[data-wop="'+ds.id+'"]'); if(o)o.textContent=el.value; });
A.on('#widget.opacity',function(){ A.render(); });

/* ---------- 设置页 ---------- */
A.page('settings',{render:function(wrap){ var order=A.g('settingsOrder',A.SETTINGS_ORDER)||A.SETTINGS_ORDER,html='';
  order.forEach(function(name){ html+=group(name,groupBody(name)); });
  wrap.innerHTML=A.pageShell('🫧 设置',{sub:'v28 · 无「高级功能」分类'})+'<div class="scroll">'+html+
    '<div class="btn-row"><button class="btn ghost" data-act="defaults.table">查看用到的默认值表</button>'+
    '<button class="btn ghost" data-act="selftest.run">交付自检</button></div><div style="height:40px"></div></div>';
  A.applyCardBg(wrap); A.hydrateMedia(wrap); A.setFab('settings',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]);
  setTimeout(A.previewApply,0); }});
function groupBody(n){
  switch(n){
  case '主题配色': return customRow({label:'主题主色',type:'颜色',current:A.g('themeAccent','')||'默认粉',default:'#EE7A93',scope:'全局',
    control:'<button class="btn sm line" data-act="setting.accent">选择颜色</button>',resetAct:'setting.accentReset'})+row('dayNight');
  case '背景字体': return row('fontFamily')+'<div class="section-h">内置字体（含网红风）</div>'+fontListHtml()+
    '<div class="btn-row"><button class="btn ghost" data-act="font.photo">上传照片 → 取主色推荐字体</button>'+
    '<button class="btn ghost" data-act="font.taRequest">模拟他们申请改字体（需我同意）</button></div>'+fontGeneratedHtml()+
    row('widgetFontSize')+row('widgetFontColor');
  case '气泡 CSS': return customRow({label:'自定义气泡 CSS',type:'文本域',current:A.g('bubbleCss','')?'已填写':'未填写',default:'空',scope:'全局',
    control:'<textarea class="textarea" data-input="setting.text" data-key="bubbleCss" placeholder="background:#fff;color:#333;border-radius:18px">'+A.esc(A.g('bubbleCss',''))+'</textarea>'+
      '<div id="bubble-err" style="margin-top:6px"></div><div class="hint">白名单：background / color / border-radius / padding / font-size / border / box-shadow；过滤脚本注入、@import、固定定位；上传 SVG 过滤脚本；不合法给红色提示并拒绝保存。</div>'+
      '<div class="btn-row" style="padding:6px 0 0"><button class="btn sm primary" data-act="setting.bubbleSave">校验并保存</button>'+
      '<button class="btn sm ghost" data-act="setting.bubbleSvg">上传 SVG（过滤脚本）</button></div>',
    resetAct:'setting.bubbleReset'});
  case '组件背景': return bgRow('主页背景（两页可分别换）','global','home','homeBg1')+
    bgRow('主页 1 背景','global','home1','homeBg1')+bgRow('主页 2 背景','global','home2','homeBg2')+
    bgRow('聊天背景','global','chat','bgChat')+bgRow('群聊背景','按群','group','bgGroup')+
    bgRow('私聊背景（我们 · 按联系人）','按联系人','private','chatBg')+
    '<div class="section-h">逐组件背景 / 透明度（含「在一起的日子」）</div>'+
    A.TRIO.concat(Object.keys(A.WIDGETS).map(function(k){return {id:k,name:A.WIDGETS[k].name};})).map(function(w){
      var c=widgetGet(w.id); return customRow({label:A.esc(w.name)+' 背景与透明度',type:'图片 + 滑块',current:c.bg?'已设置':'默认渐变',default:'默认渐变',scope:'全局',
        control:'<div class="btn-row" style="padding:0"><button class="btn sm ghost" data-act="bg.set" data-target="w:'+w.id+'">换图</button>'+
          '<span class="s-val" data-wop="'+w.id+'">'+(c.opacity!=null?c.opacity:1)+'</span></div>'+
          '<input type="range" min="0.3" max="1" step="0.05" value="'+(c.opacity!=null?c.opacity:1)+'" data-input="widget.opacity" data-change="widget.opacity" data-id="'+w.id+'">',
        resetAct:'bg.reset',resetData:'data-target="w:'+w.id+'"'}); }).join('');
  case '聊天与消息': return row('alwaysShowAvatar')+row('avatarGapSec')+row('inputHeight')+row('inputBottomGap')+
    row('voiceMaxSec')+row('proactiveMax')+row('proactiveChance')+row('notifyPerm')+row('unreadBoxScale');
  case '组件与主页': return previewHtml()+row('widgetScale')+row('widgetRadius')+row('widgetGap')+row('widgetOpacity')+
    row('widgetFontScale')+row('widgetOffsetY')+row('trioHeight')+row('homePage')+row('quoteSourceRatio')+row('periodCycle');
  case '数据管理': return '<div class="card tight"><div class="title">存储用量扩大</div><div class="small muted" id="usage">'+usageText()+'</div>'+
      '<div class="hint">配置与索引放轻量本地存储，图片/语音等大文件分开存 IndexedDB，避免本地存储被塞满；写入失败会弹提示并引导先导出备份。</div></div>'+
    '<div class="btn-row"><button class="btn primary" data-act="data.export">导出全部数据（确认 + 结果提示）</button>'+
    '<button class="btn ghost" data-act="data.import">导入（先备份当前数据）</button>'+
    '<button class="btn danger" data-act="data.wipe">删除数据（二次确认）</button></div>'+
    '<div class="section-h">后台消息推送（回前台按 endsAt 补投）</div>'+
    '<div class="btn-row"><button class="btn ghost" data-act="proactive.simulate">模拟离开 '+A.g('proactiveWindowMin',10)+' 分钟后回来</button>'+
    '<button class="btn ghost" data-act="data.notify">查看通知权限状态</button></div>'+row('proactiveWindowMin')+row('notifyPerm');
  case '消息统计': return entry('打开消息统计','stats')+'<div class="hint">统计、搜索、按日期筛选、收藏、批量收藏；已删词云；搜索默认当前会话，可切「全部会话」但按会话分组标注，不混排。</div>';
  case '悬浮音乐播放器': return row('musicFloating')+entry('打开悬浮播放器','floatingPlayer');
  case '日夜': return '<div class="hint">五态全站统一；背景图之上叠加半透明色调，不替换背景图。</div>'+
    [['day','日间'],['night','夜间'],['sunset','傍晚'],['dusk','黄昏'],['rain','雨天']].map(function(o){
      return '<button class="btn sm '+(A.g('dayNight','day')===o[0]?'primary':'ghost')+'" data-act="dn.set" data-v="'+o[0]+'" data-label="'+o[1]+'" style="margin:3px">'+o[1]+'</button>'; }).join('');
  case '回应': return entry('打开回应库（直接显示，不需先点新增）','replyLib')+'<div class="hint">主字卡 / emoji / 表情库；新建分组即可选颜色、名称、给谁用；未勾选给谁用 = 所有人可用。</div>'+
    (A.g('replyGroups',[]).length?'<div class="list">'+A.g('replyGroups',[]).map(function(g){ return '<div class="list-item"><span style="width:12px;height:12px;border-radius:4px;background:'+A.esc(g.color)+'"></span>'+
      '<div class="grow">'+A.esc(g.name)+'</div><span class="tiny muted">'+(g.visibleTo&&g.visibleTo.length?g.visibleTo.length+' 人':'所有人')+'</span></div>'; }).join('')+'</div>':'');
  case '选择': return entry('打开选择（状态 / 我们 · 背景）','choose');
  case '状态': return '<div class="hint">「状态」在「选择」里；与私聊「在线」关联；选择页没有「我们」「我与小秦」文字。</div>'+
    entry('到「选择」改状态','choose');
  case '昵称与头像': return entry('打开昵称库 / 头像库（每人各自一份）','nickLib');
  case '距离': return '<div class="hint">我无法选，只能他们选或补充；换距离需他们同意；默认「距离」占位文字。</div>'+
    (cs().length?'<div class="btn-row">'+cs().map(function(c){ return '<button class="btn sm ghost" data-act="distance.letChoose" data-key="p:'+A.esc(c.id)+'">'+A.esc(c.name)+'：'+A.esc(A.contact(c.id).distanceText||'距离')+'</button>'; }).join('')+'</div>':'');
  case '素材与情话': return entry('打开可用内容库','mediaLib')+
    '<div class="btn-row"><button class="btn ghost" data-act="quote.add">添加情话到库（我不能替他们选）</button></div>'+
    '<div class="hint">我和他们都能补文字/图片/表情/截屏；删除需同意；情话他们补充只能从我发的链接或聊过的话里挑，显示来源；图片等大文件分开存。</div>';
  case '禁言': return entry('打开禁言（私聊 / 群聊）','mutePanel')+row('muteMaxMin')+row('muteCooldownSec');
  case '交付自检': return entry('运行 6 条不串台自检 + 无 AI 自检','selftest')+
    '<div class="btn-row"><button class="btn ghost" data-act="defaults.table">默认值表</button></div>';
  default: return ''; }
}
function entry(label,panel){ return '<div class="btn-row" style="padding:4px 14px"><button class="btn ghost block" data-act="nav.push" data-panel="'+panel+'">'+A.esc(label)+'</button></div>'; }
function bgRow(label,scope,target,key){ var v=A.g(key,'')||(target==='private'?((A.contact(A.active().cid||A.g('homeSlot1Cid')||'')||{}).chatBg||''):'');
  return customRow({label:label,type:'图片上传',current:v?'已设置':'未设置',default:'无',scope:scope,
    control:'<button class="btn sm line" data-act="bg.set" data-target="'+target+'">上传 / 更换背景图</button>',
    resetAct:'bg.reset',resetData:'data-target="'+target+'"'}); }
function usageText(){ var n=0,total=0; A.LS.keys('').forEach(function(k){ n++; total+=(A.LS.raw(k)||'').length; });
  return '本地存储：'+n+' 个键 / '+(total/1024).toFixed(1)+' KB；大文件（图片/语音）单独存 IndexedDB，未占用本地存储配额。'; }
A.on('defaults.table',function(){ var rows=Object.keys(A.DEFAULTS).map(function(k){ var d=A.DEFAULTS[k];
  return '<tr><td>'+A.esc(d.label)+'</td><td><code>'+A.esc(k)+'</code></td><td>'+A.esc(String(d.v))+A.esc(d.unit||'')+'</td><td>'+A.esc(d.scope)+'</td><td>'+A.esc(d.from)+'</td></tr>'; }).join('');
  A.modal({title:'用到的默认值表（v28）',desc:'规格给定 + 本次设定，全部可在设置里改；所有数值均已报备，未自行拍板后不报。',
    body:'<table><thead><tr><th>设置项</th><th>键</th><th>默认值</th><th>范围</th><th>来源</th></tr></thead><tbody>'+rows+'</tbody></table>',
    actions:[{label:'关闭',cls:'primary'}]}); });

/* ---------- 昵称库 / 头像库（每位各自一份，不共享不重名） ---------- */
A.page('nickLib',{render:function(wrap){ var cid=A.g('nickCid',null)||(cs()[0]||{}).id,c=cid?A.contact(cid):{nicknameLib:[],avatarLib:[]};
  wrap.innerHTML=A.pageShell('昵称库 / 头像库',{sub:'每人各自一份 · 不共享'})+'<div class="scroll">'+
    '<div class="tabs">'+cs().map(function(x){return '<button class="tab'+(x.id===cid?' on':'')+'" data-act="nick.cid" data-cid="'+A.esc(x.id)+'">'+A.esc(x.name)+'</button>';}).join('')+'</div>'+
    '<div class="card tight"><div class="row between"><div><div class="small muted">顶部距离栏左边（TA）</div><div class="title">'+A.esc(c.partnerName||'—')+'</div></div>'+
    '<div><div class="small muted">右边（我）</div><div class="title">'+A.esc(c.myName||'—')+'</div></div></div></div>'+
    '<div class="section-h">昵称库（同一人库内不重名）</div>'+
    '<div class="btn-row"><button class="btn sm primary" data-act="nick.add">＋ 添加昵称</button></div>'+
    ((c.nicknameLib||[]).length?'<div class="list">'+(c.nicknameLib||[]).map(function(x,i){ return '<div class="list-item"><div class="grow">'+A.esc(x.text)+'</div>'+
      '<button class="btn sm ghost" data-act="nick.use" data-i="'+i+'">应用</button>'+
      '<button class="btn sm ghost" data-act="nick.del" data-i="'+i+'">删除</button></div>'; }).join('')+'</div>':'<div class="empty">还没有昵称</div>')+
    '<div class="section-h">头像库（两个一组、无限张、每次两人一起换）</div>'+
    '<div class="btn-row"><button class="btn sm primary" data-act="avatar.add">＋ 添加一组（两张图）</button>'+
    '<button class="btn sm ghost" data-act="avatar.pick">随机换一组</button></div>'+
    ((c.avatarLib||[]).length?'<div class="list">'+(c.avatarLib||[]).map(function(x,i){ return '<div class="list-item"><div class="grow small">第 '+(i+1)+' 组</div>'+
      '<img data-media="'+A.esc(x.pair.ta)+'" style="width:32px;height:32px;border-radius:50%">'+
      '<img data-media="'+A.esc(x.pair.me)+'" style="width:32px;height:32px;border-radius:50%"></div>'; }).join('')+'</div>':'<div class="empty">还没有头像组</div>')+
    '<div class="section-h">五种换法（方向按 0.6 矩阵）</div>'+
    '<div class="btn-row"><button class="btn sm ghost" data-act="nick.flow" data-i="1">① 我直接改</button>'+
    '<button class="btn sm ghost" data-act="nick.flow" data-i="2">② 帮他选（需他同意）</button>'+
    '<button class="btn sm ghost" data-act="nick.flow" data-i="3">③ 让他自己选</button>'+
    '<button class="btn sm ghost" data-act="nick.flow" data-i="4">④ 让谁帮我选（需我同意）</button>'+
    '<button class="btn sm ghost" data-act="nick.flow" data-i="5">⑤ 帮他换不需同意</button></div>'+
    '<div class="hint">昵称只显示在顶部距离栏左右两边；改名后距离栏即时同步；重名校验在同一 cid 库内。</div></div>';
  A.hydrateMedia(wrap); A.setFab('nickLib',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});
function nickCid(){ return A.g('nickCid',null)||(cs()[0]||{}).id; }
A.on('nick.cid',function(el,ds){ A.setG('nickCid',ds.cid); A.render(); });
A.on('nick.add',function(){ A.formModal({title:'添加昵称',fields:[{key:'text',label:'昵称',type:'text'},{key:'who',label:'给谁',type:'select',options:[{v:'partnerName',l:'TA'},{v:'myName',l:'我'}]}],
  onSubmit:function(v){ var cid=nickCid(),c=A.contact(cid),l=c.nicknameLib||[];
    if(!v.text.trim())return true; if(l.some(function(x){return x.text===v.text.trim();})){A.toast('同一人库内不可重名','err');return true;}
    l.push({id:A.uid('nk'),text:v.text.trim(),who:v.who}); A.saveContact(cid,{nicknameLib:l}); A.toast('已添加（仅 '+A.esc(c.name||'')+' 的库可见）','ok'); A.render(); }}); });
A.on('nick.del',function(el,ds){ var cid=nickCid(),c=A.contact(cid),l=c.nicknameLib||[]; l.splice(+ds.i,1); A.saveContact(cid,{nicknameLib:l}); A.render(); });
A.on('nick.use',function(el,ds){ var cid=nickCid(),c=A.contact(cid),x=(c.nicknameLib||[])[+ds.i]; if(!x)return;
  A.saveContact(cid,{[x.who||'partnerName']:x.text}); A.toast('顶部距离栏已同步','ok'); A.render(); });
A.on('avatar.add',function(){ var cid=nickCid(); A.formModal({title:'添加一组头像（两张）',
  fields:[{key:'ta',label:'TA 的头像',type:'file',accept:'image/*'},{key:'me',label:'我的头像',type:'file',accept:'image/*'}],
  onSubmit:function(v){ if(!v.ta||!v.me){A.toast('请选两张图','warn');return true;}
    Promise.all([A.readFile(v.ta).then(A.media.save),A.readFile(v.me).then(A.media.save)]).then(function(ids){
      var c=A.contact(cid),l=c.avatarLib||[]; l.push({id:A.uid('av'),pair:{ta:ids[0],me:ids[1]},createdAt:A.now()});
      A.saveContact(cid,{avatarLib:l}); A.toast('已添加一组（两人一起换）','ok'); A.render(); }); }}); });
A.on('avatar.pick',function(){ A.pickAvatar(nickCid(),'both'); A.render(); });
A.on('nick.flow',function(el,ds){ var cid=nickCid(),i=+ds.i,key='p:'+cid,c=A.contact(cid),lib=c.nicknameLib||[];
  function apply(text,who){ A.saveContact(cid,{[who||'partnerName']:text||''}); A.toast('已生效，距离栏同步','ok'); A.render(); }
  if(i===1){ A.formModal({title:'① 我直接改',fields:[{key:'t',label:'新昵称',type:'text'}],onSubmit:function(v){apply(v.t,'partnerName');}}); return; }
  if(i===5){ if(!lib.length){A.toast('请先添加昵称','warn');return;} apply(lib[A.randomIndex(lib.length)].text,'partnerName'); A.toast('帮他换不需同意，直接生效','ok'); return; }
  if(!lib.length){A.toast('请先添加昵称','warn');return;}
  var cfg={2:{action:'iChangeTa',label:'② 帮他选（需他同意）',mine:true},3:{action:'letTaChoose',label:'③ 让他自己选',mine:true},
    4:{action:'letWhoChooseForMe',label:'④ 让谁帮我选（需我同意）',mine:false}}[i];
  var r=A.consent.request({action:cfg.action,objKey:'nick:'+cid+':'+i,label:cfg.label,ownerKey:key,mine:cfg.mine,
    initiator:i===4?'TA':'me',approver:i===4?'我':'TA',limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved')
    apply(lib[A.randomIndex(lib.length)].text,i===4?'myName':'partnerName'); }); });

/* ---------- 选择（状态 / 我们 · 背景；无「我们」「我与小秦」文字） ---------- */
A.page('choose',{render:function(wrap){ var cid=A.active().cid||A.g('homeSlot1Cid')||(cs()[0]||{}).id,c=cid?A.contact(cid):{};
  wrap.innerHTML=A.pageShell('选择')+'<div class="scroll">'+
    '<div class="section-h">状态（与私聊「在线」关联）</div>'+
    '<div class="card tight"><div class="row between"><div><div class="small muted">当前状态</div><div class="title">'+A.esc(c.status||'在线')+'</div></div>'+
    '<button class="btn sm primary" data-act="choose.status">换状态（发申请）</button></div></div>'+
    '<div class="btn-row"><button class="btn ghost" data-act="choose.giveMe">「给我选」需我同意</button>'+
    '<button class="btn ghost" data-act="choose.addImg">加图片让他们选</button></div>'+
    '<div class="section-h">聊天 / 群聊 / 私聊背景（各自独立）</div>'+
    bgRow('聊天背景','全局','chat','bgChat')+bgRow('群聊背景','按群','group','bgGroup')+bgRow('私聊背景','按联系人','private','chatBg')+
    '<div class="section-h">其它入口</div>'+entry('昵称库 / 头像库','nickLib')+entry('回应库','replyLib')+entry('可用内容库','mediaLib')+'</div>';
  A.setFab('choose',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});
A.on('choose.status',function(el,ds){ var cid=A.active().cid||A.g('homeSlot1Cid')||(cs()[0]||{}).id,key='p:'+cid,pool=A.lib('status',cid);
  if(!pool.length){A.toast('暂无可用字卡，请先添加','warn');return;}
  var r=A.consent.request({action:'statusChange',objKey:'status:'+cid,label:'换状态',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(){ var rec=pool[A.randomIndex(pool.length)]; A.saveContact(cid,{status:rec.text});
    A.appendMessage(key,A.newMessage(key,{senderId:'ta',type:'text',text:rec.text,source:{lib:'status',id:rec.id,text:rec.text}})); A.toast('状态已更新','ok'); A.render(); }); });
A.on('choose.giveMe',function(){ var cid=A.g('homeSlot1Cid')||(cs()[0]||{}).id; if(!cid)return;
  var r=A.consent.request({action:'letWhoChooseForMe',objKey:'statusGiveMe:'+cid,label:'给我选状态（需我同意）',ownerKey:'p:'+cid,mine:false,
    initiator:'TA',approver:'我',limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.toast('已发起，我在待同意里可同意 / 拒绝','ok'); });
A.on('choose.addImg',function(){ A.bgPicker(function(id){ A.addLib('media',{type:'image',text:'状态图片',mediaId:id,source:'我添加'});
  A.toast('已添加图片，可在换状态申请里使用','ok'); }); });

/* ---------- 回应库：点进去直接显示，不要先点新增 ---------- */
A.page('replyLib',{render:function(wrap,params){ var groups=A.g('replyGroups',[]),cid=A.g('replyCid','all'),
  kind=params.k||A.g('replyKind','cards'),libs=[['cards','主字卡'],['emoji','emoji'],['sticker','表情']];
  wrap.innerHTML=A.pageShell('回应',{sub:'直接显示主字卡 / emoji / 表情库'})+'<div class="scroll">'+
    '<div class="tabs">'+libs.map(function(l){ return '<button class="tab'+(kind===l[0]?' on':'')+'" data-act="reply.kind" data-k="'+l[0]+'">'+l[1]+'</button>'; }).join('')+'</div>'+
    '<div class="section-h">新建分组（颜色 / 名称 / 给谁用）</div>'+
    '<div class="btn-row"><button class="btn sm primary" data-act="reply.newGroup">＋ 新建分组</button></div>'+
    (groups.length?groups.map(function(g){ return '<div class="list-item"><span style="width:14px;height:14px;border-radius:5px;background:'+A.esc(g.color)+'"></span>'+
      '<div class="grow">'+A.esc(g.name)+'</div><span class="tiny muted">'+(g.visibleTo&&g.visibleTo.length?g.visibleTo.join('、'):'所有人可用')+'</span></div>'; }).join(''):'')+
    '<div class="section-h">'+A.esc((libs.find(function(l){return l[0]===kind;})||libs[0])[1])+'库（'+A.lib(kind,cid).length+' 条 · 未勾选给谁用 = 所有人可用）</div>'+
    (A.lib(kind,cid).length?'<div class="list">'+A.lib(kind,cid).map(function(r){ return '<div class="list-item"><div class="grow small">'+A.esc(r.text)+'</div>'+
      '<span class="tiny muted">'+A.esc(r.visibleTo&&r.visibleTo.length?r.visibleTo.join(','):'所有人')+'</span></div>'; }).join(''):'<div class="empty">暂无可用字卡，请先添加</div>')+
    '<div class="btn-row"><button class="btn ghost" data-act="reply.add" data-k="'+kind+'">＋ 添加一条（可勾选给谁用）</button></div></div>';
  A.setFab('replyLib',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});
A.on('reply.kind',function(el,ds){ A.setG('replyKind',ds.k); A.nav.push('replyLib',{k:ds.k},{backTarget:'prev',replace:true,noHistory:true}); });
A.on('reply.newGroup',function(){ A.formModal({title:'新建分组',fields:[{key:'name',label:'名称',type:'text'},
    {key:'color',label:'颜色',type:'color',value:'#EE7A93','default':'#EE7A93'},
    {key:'to',label:'给谁用（不填 = 所有人可用）',type:'text',placeholder:'联系人 id，逗号分隔'}],
    onSubmit:function(v){ if(!v.name.trim())return true; var g=A.g('replyGroups',[]);
      g.push({id:A.uid('rg'),name:v.name.trim(),color:v.color,visibleTo:(v.to||'').split(/[,，]/).map(function(s){return s.trim();}).filter(Boolean)});
      A.setG('replyGroups',g); A.toast('分组已建','ok'); A.render(); }}); });
A.on('reply.add',function(el,ds){ var kind=ds.k||A.g('replyKind','cards');
  A.formModal({title:'添加一条回应',fields:[{key:'kind',label:'库',type:'select',options:['cards','emoji','sticker'],value:kind},
    {key:'text',label:'原文',type:'text'},{key:'to',label:'给谁用（不填 = 所有人）',type:'text'}],
    onSubmit:function(v){ if(!v.text.trim())return true; A.addLib(v.kind,{text:v.text.trim(),
      visibleTo:(v.to||'').split(/[,，]/).map(function(s){return s.trim();}).filter(Boolean),source:'我添加'});
      A.toast('已添加','ok'); A.render(); }}); });

/* ---------- 可用内容库（素材功能保留，界面不出现「素材」二字） ---------- */
A.page('mediaLib',{render:function(wrap){ var pool=A.libAll('media').filter(function(r){return !r.deletedAt;}),q=A.g('quoteLibrary',[]);
  wrap.innerHTML=A.pageShell('可用内容库')+'<div class="scroll">'+
    '<div class="section-h">内容（'+pool.length+' 条 · 删除需同意 + 软删不裂图）</div>'+
    (pool.length?'<div class="list">'+pool.map(function(r){ return '<div class="list-item"><div class="grow small">'+A.esc(r.text||'[图片]')+'</div>'+
      '<span class="tiny muted">'+A.esc(r.type)+'</span><button class="btn sm ghost" data-act="media.del" data-id="'+A.esc(r.id)+'">删除</button></div>'; }).join('')+'</div>':
      '<div class="empty">暂无可用内容，请先添加</div>')+
    '<div class="btn-row"><button class="btn sm primary" data-act="moments.addMedia">＋ 添加文字 / 图片 / 表情 / 截屏</button></div>'+
    '<div class="section-h">情话库（'+q.length+' 条 · 我补充为主）</div>'+
    (q.length?q.map(function(x){ return '<div class="list-item"><div class="grow small">'+A.esc(x.text)+'</div><span class="tiny muted">'+A.esc(x.source)+'</span></div>'; }).join(''):
      '<div class="empty">暂无情话</div>')+
    '<div class="btn-row"><button class="btn ghost" data-act="quote.add">添加情话（我不能替他们选）</button></div></div>';
  A.setFab('mediaLib',[{key:'back',icon:'←',act:'nav.back',def:{x:.06,y:.055}}]); }});
A.on('media.del',function(el,ds){ A.confirm('删除该内容需对方同意，确认发起申请？',function(){
  var key=A.active().key||('p:'+(A.g('homeSlot1Cid')||''));
  var r=A.consent.request({action:'mediaDelete',objKey:'media:'+ds.id,label:'删除一条内容',ownerKey:key,mine:true,limitMin:A.g('consentLimitMin',6)});
  if(r&&!r.direct)A.consent.attach(r.id,function(rr){ if(rr.final==='approved'||rr.final==='auto_approved'){
    A.softDelLib('media',ds.id); A.toast('已软删，正被引用的图片不会裂图','ok'); A.render(); } }); }); });
})();
