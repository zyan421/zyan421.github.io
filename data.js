
/* ============================================================
   数据：由 IMA 知识库 201 项成果的标题统计得到
   ============================================================ */
const THEMES=[
{id:0,name:'调解与纠纷解决',short:'调解纠纷',color:'#FFB24D',rgb:'255,178,77',
 note:'中国自主调解学知识体系 · 商事调解 · 人民调解'},
{id:1,name:'民事诉讼法学',short:'民事诉讼',color:'#57E2EC',rgb:'87,226,236',
 note:'诉讼费用 · 审判权 · 第三人 · 执行与证据'},
{id:2,name:'公证制度',short:'公证',color:'#C7A0FF',rgb:'199,160,255',
 note:'公证法修改 · 法定公证 · 赋强公证'},
{id:3,name:'法治人才与法学教育',short:'法治教育',color:'#A8E063',rgb:'168,224,99',
 note:'德法兼修 · 湘大模式 · 调解人才培养'},
{id:4,name:'中非法治与涉外',short:'中非涉外',color:'#FF8FB1',rgb:'255,143,177',
 note:'中非合作论坛 · 涉非人才 · 涉外法治'},
{id:5,name:'司法制度与社会治理',short:'司法治理',color:'#8FB4FF',rgb:'143,180,255',
 note:'人民陪审员 · 司法诚信 · 国家治理'}];
const WORDS=__WORDS_JSON__;

/* ============================================================
   状态
   ============================================================ */
const S={v:1,rotY:0,rotX:0,rotZ:0,vy:0,vx:0,zoom:1,tx:0,ty:0,
  hover:null,sel:null,theme:-1,q:'',auto:true,drag:false,
  t0:0,items:[],hubs:[],built:false};

const stageEl=document.getElementById('stage');
const dustCv=document.getElementById('dust');
const wireCv=document.getElementById('wires');
const dctx=dustCv.getContext('2d'), wctx=wireCv.getContext('2d');
let VW=innerWidth,VH=innerHeight,DPR=Math.min(devicePixelRatio||1,2);

/* ============================================================
   工具
