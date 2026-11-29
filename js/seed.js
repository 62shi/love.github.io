/* seed.js v28 — 默认值表 / 本地库（cards·emoji·sticker·media）/ 整条抽取引擎 / 字体 / 组件清单 */
(function(){
'use strict';
var A=window.APP;

/* ---------- 0.4 默认值表：规格已定 + 本次设定，全部可在设置里改；交付时列成表 ---------- */
/* type: switch|range|color|select|text|textarea|list ; scope: 全局|按联系人|按群 */
A.DEFAULTS = {
  homePage:{v:1,label:'默认停主页',type:'select',scope:'全局',from:'规格',options:[{v:1,l:'主页 1'},{v:2,l:'主页 2'}]},
  widgetScale:{v:0.92,label:'组件缩放',type:'range',scope:'全局',from:'规格',min:0.6,max:1.1,step:0.01,unit:''},
  widgetRadius:{v:18,label:'组件圆角',type:'range',scope:'全局',from:'规格',min:0,max:40,step:1,unit:'px'},
  widgetGap:{v:12,label:'组件间距',type:'range',scope:'全局',from:'规格',min:4,max:28,step:1,unit:'px'},
  widgetOpacity:{v:1,label:'组件透明度',type:'range',scope:'全局',from:'规格',min:0.3,max:1,step:0.05,unit:''},
  widgetFontSize:{v:14,label:'主页文字大小',type:'range',scope:'全局',from:'规格',min:10,max:24,step:1,unit:'px'},
  widgetFontScale:{v:1,label:'组件文字缩放',type:'range',scope:'全局',from:'规格',min:0.7,max:1.6,step:0.05,unit:''},
  widgetFontColor:{v:'',label:'主页文字颜色',type:'color',scope:'全局',from:'规格',hint:'留空 = 跟随日夜五态'},
  widgetOffsetY:{v:16,label:'整体相对参考图下移',type:'range',scope:'全局',from:'规格',min:0,max:60,step:1,unit:'px'},
  trioHeight:{v:112,label:'顶部三块高度',type:'range',scope:'全局',from:'本次',min:88,max:160,step:2,unit:'px'},
  dayNight:{v:'day',label:'日夜五态',type:'select',scope:'全局',from:'规格',options:[{v:'day',l:'日间'},{v:'night',l:'夜间'},{v:'sunset',l:'傍晚'},{v:'dusk',l:'黄昏'},{v:'rain',l:'雨天'}]},
  fontFamily:{v:'system',label:'全站字体',type:'select',scope:'全局',from:'规格'},
  quoteSourceRatio:{v:0.6,label:'情话来源小字比例',type:'range',scope:'全局',from:'规格',min:0.4,max:0.9,step:0.05,unit:''},
  periodCycle:{v:28,label:'经期周期',type:'range',scope:'全局',from:'规格',min:20,max:45,step:1,unit:'天'},
  consentLimitMin:{v:6,label:'同意限时',type:'range',scope:'全局',from:'规格',min:1,max:60,step:1,unit:'分钟',hint:'空 / 0 / 负数按 6 分钟'},
  muteMaxMin:{v:30,label:'禁言最长时长',type:'range',scope:'全局',from:'规格',min:1,max:30,step:1,unit:'分钟'},
  muteCooldownSec:{v:30,label:'解除申请冷却',type:'range',scope:'全局',from:'规格',min:5,max:120,step:5,unit:'秒'},
  avatarGapSec:{v:60,label:'头像连发间隔',type:'range',scope:'全局',from:'规格',min:10,max:180,step:5,unit:'秒'},
  alwaysShowAvatar:{v:0,label:'始终显示头像',type:'switch',scope:'全局',from:'规格'},
  proactiveMax:{v:20,label:'回前台单次补投上限',type:'range',scope:'全局',from:'规格',min:1,max:20,step:1,unit:'条'},
  proactiveWindowMin:{v:10,label:'模拟离开时长',type:'range',scope:'全局',from:'本次',min:1,max:120,step:1,unit:'分钟'},
  proactiveChance:{v:0.35,label:'主动消息概率',type:'range',scope:'全局',from:'本次',min:0,max:1,step:0.05,unit:''},
  mailDelayMinH:{v:10,label:'回信最短延迟',type:'range',scope:'全局',from:'规格',min:1,max:24,step:1,unit:'小时'},
  mailDelayMaxH:{v:24,label:'回信最长延迟',type:'range',scope:'全局',from:'规格',min:10,max:72,step:1,unit:'小时'},
  mailSentencesMin:{v:8,label:'回信最少句数',type:'range',scope:'全局',from:'规格',min:1,max:12,step:1,unit:'句'},
  mailSentencesMax:{v:12,label:'回信最多句数',type:'range',scope:'全局',from:'规格',min:8,max:16,step:1,unit:'句'},
  mailMaxPerReturn:{v:3,label:'回来单次最多补信',type:'range',scope:'全局',from:'规格',min:1,max:3,step:1,unit:'封'},
  voiceMaxSec:{v:60,label:'语音时长上限',type:'range',scope:'全局',from:'规格',min:5,max:180,step:5,unit:'秒'},
  inputBottomGap:{v:10,label:'输入框距底部距离',type:'range',scope:'全局',from:'规格',min:0,max:60,step:2,unit:'px'},
  inputHeight:{v:40,label:'输入框高度',type:'range',scope:'全局',from:'本次',min:32,max:96,step:2,unit:'px'},
  transferMin:{v:0.01,label:'金额下限',type:'range',scope:'全局',from:'规格',min:0.01,max:1,step:0.01,unit:'¥'},
  transferMax:{v:99999,label:'金额上限',type:'range',scope:'全局',from:'规格',min:100,max:99999,step:1,unit:'¥'},
  groupMemberMax:{v:20,label:'群成员上限',type:'range',scope:'全局',from:'规格',min:2,max:20,step:1,unit:'人'},
  musicFloating:{v:1,label:'悬浮音乐播放器',type:'switch',scope:'全局',from:'规格'},
  notifyPerm:{v:'default',label:'通知权限',type:'select',scope:'全局',from:'规格',options:[{v:'default',l:'未询问'},{v:'granted',l:'已开启'},{v:'denied',l:'被拒绝（站内未读 + 提示）'}]},
  unreadBoxScale:{v:1,label:'未读框长度系数',type:'range',scope:'全局',from:'本次',min:0.8,max:1.4,step:0.05,unit:''},
  consentQueueMax:{v:20,label:'同意队列容量',type:'range',scope:'全局',from:'本次',min:5,max:50,step:1,unit:'条'},
  momentsVersionCheck:{v:1,label:'朋友圈按版本号增量重绘',type:'switch',scope:'全局',from:'规格'},
  bubbleCss:{v:'',label:'自定义气泡 CSS',type:'textarea',scope:'全局',from:'规格'},
  momentsView:{v:'all',label:'朋友圈默认视图',type:'select',scope:'全局',from:'本次',options:[{v:'all',l:'全部'},{v:'me',l:'我的'},{v:'ta',l:'他们的'}]},
  gridBack:{v:'prev',label:'八宫格 ← 语义',type:'select',scope:'全局',from:'规格',options:[{v:'prev',l:'返回上一层'},{v:'home1',l:'回主页 1'}]},
  musicAutoPause:{v:1,label:'切后台暂停一起听计时',type:'switch',scope:'全局',from:'规格'},
  searchScope:{v:'current',label:'消息搜索范围',type:'select',scope:'全局',from:'规格',options:[{v:'current',l:'当前会话'},{v:'all',l:'全部会话（按会话分组）'}]},
  themeAccent:{v:'',label:'主题主色',type:'color',scope:'全局',from:'本次',hint:'留空 = 默认粉 #EE7A93'},
  bgHome:{v:'',label:'主页背景（两页各自可换）',type:'list',scope:'全局',from:'本次'},
  bgChat:{v:'',label:'聊天背景',type:'list',scope:'全局',from:'本次'},
  bgGroup:{v:'',label:'群聊背景',type:'list',scope:'按群',from:'本次'},
  chatBg:{v:'',label:'私聊背景',type:'list',scope:'按联系人',from:'本次'}
};
A.def = function(k){ var d=A.DEFAULTS[k]; return d?d.v:undefined; };
A.defRow = function(k){ var d=A.DEFAULTS[k]||{}; return {key:k,label:d.label||k,value:A.g(k,d.v),default:d.v,type:d.type,scope:d.scope,from:d.from,unit:d.unit||''}; };

/* ---------- 字体：内置多款（含网红风）；上传照片取主色 → 推荐最接近一款，不造字库 ---------- */
A.FONTS = [
  {id:'system',name:'系统默认',stack:'"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif',tone:'#8A8A8A'},
  {id:'round',name:'奶油圆体',stack:'"Yuanti SC","YouYuan","PingFang SC",sans-serif',tone:'#F3C6B0'},
  {id:'song',name:'杂志宋体',stack:'"Songti SC","STSong","SimSun",serif',tone:'#5C4A44'},
  {id:'kai',name:'手写楷体',stack:'"Kaiti SC","STKaiti","KaiTi",cursive',tone:'#B98B72'},
  {id:'thin',name:'细黑极简',stack:'"Helvetica Neue","PingFang SC",Arial,sans-serif',tone:'#4A4A4A'},
  {id:'ins',name:'网红 ins 体',stack:'"PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif',tone:'#EE7A93'},
  {id:'bubble',name:'气泡少女体',stack:'"Yuanti SC","Comic Sans MS","PingFang SC",cursive',tone:'#F7B6C2'},
  {id:'letter',name:'信笺打字体',stack:'"Courier New","Songti SC",monospace',tone:'#A8927C'}
];
A.fontStack = function(id){ var f=A.FONTS.find(function(x){return x.id===id;}); return f?f.stack:A.FONTS[0].stack; };
A.applyFont = function(){ var id=A.g('fontFamily','system'); document.documentElement.style.setProperty('--font',A.fontStack(id)); };
A.recommendFont = function(hex){ function rgb(h){ h=h.replace('#',''); if(h.length===3)h=h.split('').map(function(c){return c+c;}).join('');
  return [parseInt(h.slice(0,2),16)||0,parseInt(h.slice(2,4),16)||0,parseInt(h.slice(4,6),16)||0]; }
  var c=rgb(hex||'#888888'),best=null,bd=1e9;
  A.FONTS.forEach(function(f){ var t=rgb(f.tone),d=(c[0]-t[0])**2+(c[1]-t[1])**2+(c[2]-t[2])**2; if(d<bd){bd=d;best=f;} });
  return best; };

/* ---------- 组件清单：只允许 🤍(心情手账) 与 🌧️(两页心情) 两个符号，其余全中文 ---------- */
A.TRIO = [{id:'days',name:'在一起的日子'},{id:'quote',name:'今日情话'},{id:'period',name:'距离经期'}];
A.WIDGETS = {
  mood:{name:'🌧️心情',panel:'mood'}, chat:{name:'聊天',panel:'contacts'}, group:{name:'群聊',panel:'groups'},
  wallet:{name:'钱包',panel:'wallet'}, moments:{name:'朋友圈',panel:'moments'}, game:{name:'游戏',panel:'game'},
  anniversary:{name:'重要日',panel:'anniversary'}, music:{name:'音乐',panel:'music'},
  mailbox:{name:'信箱',panel:'mailbox'}, diary:{name:'🤍心情手账',panel:'diary'}, daynight:{name:'日夜',panel:'daynight'},
  choose:{name:'选择',panel:'choose'}, settings:{name:'设置',panel:'settings'}, mute:{name:'禁言',panel:'mutePanel'}
};
A.WIDGET_ORDER_1 = ['mood','chat','group','wallet','moments','game','anniversary','music'];
A.WIDGET_ORDER_2 = ['mood','mailbox','diary','daynight','choose','settings','mute'];
A.SETTINGS_ORDER = ['主题配色','背景字体','气泡 CSS','组件背景','聊天与消息','组件与主页','数据管理','消息统计','悬浮音乐播放器','日夜','回应','选择','状态','昵称与头像','距离','素材与情话','禁言','交付自检'];
A.LIB_META = {cards:'主字卡库',emoji:'emoji 库',sticker:'表情库',media:'素材库',quote:'情话库',reply:'回应库',mail:'回信库',status:'状态库',distance:'距离库'};

/* ---------- 本地库：每条 {id,scope,visibleTo[],type,text,source,createdAt}；visibleTo 空 = 所有人可用 ---------- */
function mk(kind,arr,type,source){ return arr.map(function(t,i){ return {
  id:kind+'_'+(i+1), scope:'global', visibleTo:[], type:type||'text',
  text:t, mediaId:'', source:source||'内置', createdAt:A.now(), deletedAt:0 }; }); }
var SEED = {
cards:['今天也想第一时间见到你','刚看到一朵云，形状很像你','晚风有点凉，记得加件外套','我把想说的话收进字卡里了',
  '慢慢来，我一直在','今天的月亮很圆，你那边呢','别急，先把手边的事做完','想和你一起走走，不赶时间',
  '刚泡了杯热茶，替你也晾了一杯','这句话我存了很久，今天才舍得发','你一出现，天气就变好了','我在，随时都在',
  '不说也没关系，我懂','给你留了靠窗的位置','今天要早点休息呀','刚刚那首歌，让我想到你',
  '路有点远，但值得','把今天的好心情分你一半','不用回，我只是想让你知道','明天的计划里，有你',
  '我把黄昏拍下来了，等你看','别担心，事情会一件件变好','今天的你，也辛苦了','你笑起来的时候，世界很轻',
  '安静待着也很好','想听你说说今天','我把位置共享给你啦','风把窗帘吹起来了','记得喝水',
  '要不要一起吃点什么','今天的字卡是软软的那种','我在这儿，慢慢等你','不想讲道理，只想陪着你',
  '你那边下雨了吗','好啦，不打扰你，晚点见','刚数到第三颗星星','把周末空出来了',
  '一句话也说不出，但很想你','醒来第一件事，是看有没有你的消息'],
emoji:['🌧️','🤍','🫧','🌙','☁️','🍃','🕊️','🧸','🍓','🫶','✨','🌷','☕','🐈','🧺','🪟','🌊','🍡','🕯️','📮','🎐','🫙','🌾','💌'],
sticker:['(｡･ω･｡)ﾉ♡','(つ﹏⊂)','( ˘ ³˘)♥','(｀・ω・´)','(=^･ω･^=)','(๑•̀ㅂ•́)و✧','(´；ω；`)','(灬ºωº灬)','( ･ᴗ･ )♡','(－‸ლ)','(◍•ᴗ•◍)❤','(´,,•ω•,,)♡'],
media:['窗边的光很好看','今天路过的小花','一杯冒热气的茶','晚霞的颜色','软软的云','一封没寄出的信','桌角的小摆件','雨后的街道'],
quote:['你是我所有字卡里，最想反复抽到的一张','把日子过慢一点，就能多喜欢你一点','所有 distant 的字，最后都指向你',
  '我喜欢你，是本地库里存了最久的一条','不用回应，今天这句只是想放在这里','风把这句话吹到你那边了吗',
  '今天的喜欢，比昨天多一点点','我们把普通的日子，过成了收藏夹','你不在的时候，我把想你写成一条条字卡',
  '最温柔的事，是有人一直在','宇宙很大，但这条只发给你','如果字卡有温度，那一定是你的'],
reply:['好呀','我再想想','听你的','可以呀','稍等一下','今天有点累，晚点说','就这么定啦','我都好',
  '你决定就好','嗯嗯','收到','下次吧','有点舍不得','可以，但别太久','我陪你','先放一放',
  '好，我记下了','你觉得呢','都听你','那就这样','我这边没问题','等你看完再说','好，我等你','把手头的事做完就来'],
mail:['展信安','今天这边的风很轻','我把窗开了一条缝','想起上次你说的那句话','慢慢写，不赶时间',
  '窗台上有一小片阳光','路过的猫停了很久','茶凉了一半才想起来喝','有些话写下来比说出来容易',
  '把今天的事一件件记给你听','外面的天色慢慢变暗了','愿你那边也是好天气','这封信就写到这儿',
  '下次再告诉你后来发生的事','寄出的时候，天刚好晴了','纸有点短，话还有一点'],
status:['在线','发呆中','听歌中','刚睡醒','在忙','看月亮','散步中','等你的消息','摸鱼中','休息一下'],
distance:['0.0 km','隔着一条街','同一座城市','有点远，但很近','一屏之隔','在心里，没有距离','跨过半个城市','正在靠近']
};
A.seedLib = function(){
  Object.keys(SEED).forEach(function(k){ if(!A.g('lib.'+k,null)){
    var t = k==='emoji'?'emoji' : k==='sticker'?'sticker' : k==='media'?'media' : 'text';
    A.setG('lib.'+k, mk(k,SEED[k],t,'内置')); } });
};
A.libAll = function(kind){ return A.g('lib.'+kind,[])||[]; };
A.lib = function(kind,cid){ return A.libAll(kind).filter(function(r){ return !r.deletedAt &&
  (!r.visibleTo||!r.visibleTo.length||r.visibleTo.indexOf(cid)>=0||r.visibleTo.indexOf('me')>=0); }); };
A.libSave = function(kind,list){ A.setG('lib.'+kind,list); };
A.addLib = function(kind,rec){ var l=A.libAll(kind); var r=Object.assign({id:A.uid('lib'),scope:'global',visibleTo:[],type:'text',text:'',mediaId:'',source:'我添加',createdAt:A.now(),deletedAt:0},rec);
  l.push(r); A.libSave(kind,l); return r; };
A.softDelLib = function(kind,id){ var l=A.libAll(kind),i=l.findIndex(function(r){return r.id===id;}); if(i<0)return false;
  l[i].deletedAt=A.now(); A.libSave(kind,l); A.toRecycle('media',{kind:kind,ref:id,text:l[i].text}); return true; };
A.findById = function(kind,id){ return A.libAll(kind).find(function(r){return r.id===id;})||null; };
/* 0.1：Math.random 只允许抽索引 / 掷概率；整条取出，禁止拼接、截词重组、模板填充 */
A.pick = function(kind,cid){ var list=A.lib(kind,cid); if(!list.length)return null; return list[A.randomIndex(list.length)]; };
/* TA 发言唯一出口：text 直接取库里原文，绝不加工 */
A.taSay = function(key,opts){ opts=opts||{}; var kind=opts.kind||'cards', p=A.parseKey(key),
  cid=p.type==='private'?p.id:'me', rec=A.pick(kind,cid);
  if(!rec){ var tip=A.newMessage(key,{senderId:'system',type:'system',text:'暂无可用字卡，请先添加'});
    A.appendMessage(key,tip); A.toast('暂无可用字卡，请先添加','warn'); A.emit('thread:render',key); return null; }
  var m=A.newMessage(key,{senderId:opts.senderId||'ta',type:rec.type||'text',text:rec.text||'',
    mediaId:rec.mediaId||'',source:{lib:kind,id:rec.id,text:rec.text}});
  A.appendMessage(key,m); if(opts.unlisten!==true){ if(A.isCurrent(key))A.emit('thread:render',key); else A.addUnread(key); }
  return m; };
A.noLibTip = function(kind){ A.toast('暂无可用'+(A.LIB_META[kind]||'字卡')+'，请先添加','warn'); };

/* ---------- 首次启动：写全部默认值 + 建 1 位联系人 + 槽位绑定 ---------- */
A.seedDefaults = function(){
  if(A.g('initialized',null)) { A.applyFont(); A.applyDayNight(); return; }
  Object.keys(A.DEFAULTS).forEach(function(k){ if(A.g(k,null)==null) A.setG(k,A.DEFAULTS[k].v); });
  A.setG('widgetOrder1',A.WIDGET_ORDER_1.slice()); A.setG('widgetOrder2',A.WIDGET_ORDER_2.slice());
  A.setG('settingsOrder',A.SETTINGS_ORDER.slice()); A.setG('widgets',{}); A.setG('fabPos',{});
  A.setG('quoteLibrary',[]); A.setG('homeSlot1Cid',null); A.setG('homeSlot2Cid',null);
  A.setG('period',{cycle:28,start:A.today()}); A.setG('momentBg',{}); A.setG('momentBgAll','');
  A.setG('moments',[]); A.setG('momentVersion',1); A.setG('replyGroups',[]); A.setG('fontGenerated',[]);
  A.setG('music',{songs:[],playlists:[],listened:[],together:null}); A.setG('games',{pending:[],played:[],durations:{}});
  A.setG('wallet',[]); A.setG('mailbox',{out:[],inbox:[],drafts:[]}); A.setG('anniversaries',[]);
  A.setG('diary',{}); A.setG('shares',[]); A.setG('decisions',[]); A.setG('stats',{favorites:[]});
  A.setG('recycle',{contacts:[],groups:[],moments:[],media:[]}); A.setG('consent',{});
  A.setG('proactive',[]); A.setG('notifyLog',[]); A.setG('dailyQuoteOf',{});
  A.setG('homeBg1',''); A.setG('homeBg2',''); A.setG('chatBg',''); A.setG('groupBgGlobal','');
  A.setG('bgHome',''); A.setG('bgChat',''); A.setG('bgGroup',''); A.setG('bgPrivate','');
  A.setG('bubbleCssSafe',''); A.setG('momentsBg','');
  A.seedLib();
  var c=A.addContact('TA');
  A.setG('homeSlot1Cid',c); A.setG('homeSlot2Cid',null);
  A.setG('firstUseAt',A.today()); A.setG('initialized',1);
  A.applyFont(); A.applyDayNight();
};
A.applyDayNight = function(){ document.documentElement.setAttribute('data-daynight',A.g('dayNight','day')); };
})();
