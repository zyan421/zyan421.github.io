/* ============================================================
   场景构建
   ============================================================ */
function build(){
  disposeScene();
  if(VW<=1)return;
  const words=WORDS.map((w,i)=>({kind:'word',i,name:w.name,w:w.w,c:w.c,n:w.n,s:w.s}));

  // 排名决定壳层与字号梓度：越靠里的壳层字号略收，避免中景抢前景
  const ranked=words.slice().sort((a,b)=>b.w-a.w||b.name.length-a.name.length);
  const seen={};
  ranked.forEach((wd,i)=>{
    wd.rank=i;
    wd.tr=seen[wd.c]||0;seen[wd.c]=wd.tr+1;
    wd.shell=S.v===1?(i<32?0:1):0;
    wd.scale=S.v===1?[.96,.82][wd.shell]:(S.v===3?.74:1);
  });

  let list=words;
  if(S.v===1)list=words.filter(w=>w.rank<54);
  if(S.v===3){
    S.exp=S.exp||{};
    THEMES.forEach((th,ti)=>{
      const all=words.filter(w=>w.c===ti).length;
      const shown=S.exp[ti]?all:Math.min(6,all);
      words.push({kind:'hub',c:ti,name:th.short||th.name,w:34,n:shown,all,idx:ti,scale:1});
    });
    list=words.filter(w=>w.kind==='hub'||S.exp[w.c]||w.tr<6);
  }

  list.forEach(wd=>{
    wd.el=makeWordEl(wd,wd.kind);
    const m=measure(wd.el);
    wd.wpx=m.w;wd.hpx=m.h;
  });

  const M=metrics();
  if(S.v===1)polySphere(list.filter(w=>w.kind==='word'),M);
  if(S.v===2)cylinderLayout(list.filter(w=>w.kind==='word'),M);
  if(S.v===3)clusterLayout(list,M);

  list.forEach(wd=>{
    wd.el.addEventListener('pointerenter',()=>onHover(wd));
    wd.el.addEventListener('pointerleave',()=>{if(S.hover===wd)onHover(null);});
    wd.el.addEventListener('click',e=>{
      e.stopPropagation();
      if(wd.kind==='hub'){
        S.exp[wd.c]=!S.exp[wd.c];
        const ti=wd.c;
        build();
        const hub=S.hubs.find(h=>h.c===ti);
        if(hub){setTheme(ti);select(hub);}
      }else{select(wd);}
    });
  });

  S.items=list;
  S.hubs=list.filter(w=>w.kind==='hub');
  S.built=true;
  applyDim();
  requestAnimationFrame(()=>list.forEach(w=>w.el.classList.add('show')));
}

/* ============================================================
   投影
   ============================================================ */
function project(p,M){
  const cz=Math.cos(S.rotZ||0),sz=Math.sin(S.rotZ||0);
  const cy=Math.cos(S.rotY),sy=Math.sin(S.rotY);
  const cx=Math.cos(S.rotX),sx=Math.sin(S.rotX);
  let x0=p[0]*cz-p[1]*sz;
  let y0=p[0]*sz+p[1]*cz;
  let z0=p[2];
  let x=x0*cy+z0*sy;
  let z=-x0*sy+z0*cy;
  let y=y0*cx-z*sx;
  z=y0*sx+z*cx;
  const D=M.R*(S.v===2?4.6:S.v===3?3.4:2.9);
  const k=D/(D-z);
  return {x:M.cx+x*k*S.zoom,y:M.cy+y*k*S.zoom,z,k};
}

/* ============================================================
   交互判定与样式
   ============================================================ */
function themeMatch(wd){
  if(S.theme<0)return true;
  if(wd.kind==='hub')return wd.c===S.theme;
  return wd.c===S.theme;
}
function qMatch(wd){
  if(!S.q)return true;
  return wd.name.toLowerCase().includes(S.q.toLowerCase());
}
function dimFactor(wd){
  let f=1;
  if(S.hover&&S.hover!==wd)f=Math.min(f,.42);
  if(S.sel&&S.sel!==wd)f=Math.min(f,.5);
  if(!themeMatch(wd))f=Math.min(f,.18);
  if(!qMatch(wd))f=Math.min(f,.12);
  return f;
}
function applyDim(){
  S.items.forEach(wd=>{
    const on=(S.hover===wd)||(S.sel===wd);
    wd.el.classList.toggle('on',on&&!S.sel);
    wd.el.classList.toggle('sel',S.sel===wd);
  });
}

function onHover(wd){
  if(S.drag)return;
  S.hover=wd;
  applyDim();
  renderTip(wd);
}
function renderTip(wd){
  const tip=document.getElementById('tip');
  if(!wd){tip.style.opacity='0';return;}
  document.getElementById('tipName').textContent=wd.name;
  const th=THEMES[wd.c];
  document.getElementById('tipMeta').innerHTML=
    '<span style="color:'+th.color+'">'+th.name+'</span>'+
    (wd.kind==='word'
      ?' · 关联 '+wd.n+' 篇 · 权重 '+wd.w+'<br><span style="color:#7b93b8">点击查看代表性成果</span>'
      :' · '+wd.n+'/'+wd.all+' 个关键词<br><span style="color:#7b93b8">点击展开 / 收起该主题</span>');
  tip.style.opacity='1';
  placeTip();
}
function placeTip(){
  const tip=document.getElementById('tip');
  const x=S.tx,y=S.ty;
  tip.style.transform='translateY(6px)';
  const tw=tip.offsetWidth,th=tip.offsetHeight;
  let left=x+16,top=y+16;
  if(left+tw>VW-12)left=x-tw-16;
  if(top+th>VH-12)top=y-th-16;
  tip.style.left=left+'px';tip.style.top=top+'px';
  tip.style.transform='translateY(0)';
}

/* ============================================================
   详情面板
   ============================================================ */
function select(wd){
  S.sel=wd;
  const th=THEMES[wd.c];
  const panel=document.getElementById('panel');
  const pT=document.getElementById('pTheme');
  pT.querySelector('i').style.background=th.color;
  pT.querySelector('i').style.color=th.color;
  pT.querySelector('span').textContent=th.name;
  pT.querySelector('span').style.color=th.color;
  document.getElementById('pName').textContent=wd.name;
  document.getElementById('pMeta').innerHTML=
    '<span>关联成果 <b>'+wd.n+'</b> 篇</span>'+
    '<span>热度权重 <b>'+wd.w+'</b></span>'+
    (wd.kind==='hub'?'<span>该主题关键词 <b>'+wd.n+'</b> 个</span>':'');
  const list=document.getElementById('pList');
  list.innerHTML='';
  const samples=(wd.s||[]).slice(0,4);
  if(!samples.length){
    list.innerHTML='<div class="p-empty">该词由下属关键词合成，具体篇目分散在其他主题中。</div>';
  }else{
    samples.forEach(s=>{
      const li=document.createElement('li');
      li.innerHTML='<div class="t">'+esc(s.t)+'</div><div class="k">'+s.k+'</div>';
      list.appendChild(li);
    });
  }
  panel.classList.add('on');
  applyDim();
  renderTip(null);
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function unselect(){
  S.sel=null;
  document.getElementById('panel').classList.remove('on');
  applyDim();
}

