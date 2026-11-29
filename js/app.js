/* app.js v28 — 启动装配：存储 → 默认值 → 主题 → 初始会话 → 初始页 → 自检钩子（供交付前真实跑） */
(function(){
'use strict';
var A=window.APP;
try{
  A.bootstrapStorage();
  A.seedDefaults();
  A.applyFont(); A.applyDayNight(); if(A.applyBubbleCss)A.applyBubbleCss();
  var acc=A.g('themeAccent',''); if(acc)document.documentElement.style.setProperty('--accent',acc);

  var q=new URLSearchParams(location.search);
  var first=A.g('homeSlot1Cid',null)||(A.contacts()[0]||{}).id;
  if(first)A.openSession('p:'+first,{silent:true});

  var panel=q.get('panel')||location.hash.replace('#','');
  var known=['home','moments','grid','settings','game','music','wallet','chat','groupChat','contacts','groups',
    'daynight','mood','replyLib','mediaLib','nickLib','choose','selftest','anniversary','diary','mailbox',
    'decisions','shares','stats','floatingPlayer','mutePanel'];
  if(panel&&known.indexOf(panel)>=0&&panel!=='home')
    A.nav.push(panel,{},{backTarget:panel==='moments'?'home1':'prev',noHistory:true});
  else A.nav.reset();

  if(!A.g('welcomed',0)){ A.setG('welcomed',1); A.toast('欢迎使用 🤍 字卡 v28 · 数据只存在本机','ok'); }

  /* 全页面渲染体检钩子：?check=1 逐个渲染所有面板，确认无异常（交付前用） */
  if(q.get('check')==='1'){
    var res=[];
    known.concat(['home']).forEach(function(p){
      try{ A.nav.push(p,{},{noHistory:true,replace:true,backTarget:'prev'});
        var sc=document.getElementById('screen'),t=sc?sc.textContent:'';
        res.push({panel:p,ok:t.indexOf('页面渲染出错')<0&&t.indexOf('启动失败')<0&&t.length>15,len:t.length});
      }catch(e){ res.push({panel:p,ok:false,err:String(e)}); }
    });
    var pre2=document.createElement('pre'); pre2.id='check-out'; pre2.style.display='none';
    pre2.textContent=JSON.stringify(res); document.body.appendChild(pre2);
  }

  /* 交付前自检钩子：?selftest=1 时真实运行全部自检并把结果写进 DOM，供 headless 抓取 */
  if(q.get('selftest')==='1'&&A.runSelfTests){
    var r=A.runSelfTests();
    var pre=document.createElement('pre'); pre.id='selftest-out'; pre.style.display='none';
    pre.textContent=JSON.stringify(r); document.body.appendChild(pre);
    document.title='SELFTEST '+r.pass+'/'+r.total;
    document.documentElement.setAttribute('data-selftest',r.pass+'/'+r.total);
  }
}catch(e){
  console.error(e);
  var s=document.getElementById('screen');
  if(s)s.innerHTML='<div class="empty">启动失败：'+A.esc(e.message)+'<br><span class="tiny">请检查浏览器控制台</span></div>';
}
})();
