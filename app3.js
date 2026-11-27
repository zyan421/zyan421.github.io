/* ============================================================
   连线（主题星群）
   ============================================================ */
function drawWires(M){
  wctx.clearRect(0,0,VW,VH);
  if(S.v===2){
    if(S.orbits){
      S.orbits.forEach(o=>{
        const pts=[];
        for(let i=0;i<=110;i++){
          const a=i/110*Math.PI*2;
          pts.push(project([Math.cos(a)*o.r,Math.sin(a)*o.r,0],M));
        }
        const th=THEMES[o.theme];
        const on=(S.theme<0||S.theme===o.theme);
        wctx.strokeStyle='rgba('+th.rgb+','+(on?(S.theme===o.theme?.4:.16):.04)+')';
        wctx.lineWidth=S.theme===o.theme?1.4:1;
        wctx.beginPath();
        pts.forEach((p,i)=>{i?wctx.lineTo(p.x,p.y):wctx.moveTo(p.x,p.y);});
        wctx.stroke();
      });
    }
    const pr=project([0,0,0],M);
    const r=M.R*0.46;
    const g=wctx.createRadialGradient(pr.x,pr.y,0,pr.x,pr.y,r);
    g.addColorStop(0,'rgba(255,196,120,.30)');
    g.addColorStop(.35,'rgba(255,150,90,.10)');
    g.addColorStop(1,'rgba(255,150,90,0)');
    wctx.fillStyle=g;
    wctx.beginPath();wctx.arc(pr.x,pr.y,r,0,Math.PI*2);wctx.fill();
    return;
  }
  if(S.v!==3||!S.hubs.length)return;
  const hubOf=wd=>S.hubs.find(h=>h.c===wd.c);
  const focus=S.sel||S.hover;
  S.items.forEach(wd=>{
    if(wd.kind==='hub')return;
    const hub=hubOf(wd);
    if(!hub||!wd.p||!hub.p)return;
    const a=project(hub.p,M),b=project(wd.p,M);
    if((a.z/M.R)<-.6&&(b.z/M.R)<-.6)return;
    const th=THEMES[wd.c];
    let alpha=.05;
    let width=1;
    if(focus&&(focus===wd||focus===hub)){alpha=.78;width=1.8;}
    else if(S.theme>=0&&S.theme===wd.c){alpha=.42;width=1.3;}
    else if(S.theme>=0&&S.theme!==wd.c){alpha=.03;}
    wctx.strokeStyle='rgba('+th.rgb+','+alpha+')';
    wctx.lineWidth=width;
    wctx.beginPath();wctx.moveTo(a.x,a.y);
    const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
    wctx.quadraticCurveTo(mx,my-(b.y-a.y)*.08,b.x,b.y);
    wctx.stroke();
  });
  S.hubs.forEach(h=>{
    if(!h.p)return;
    const pr=project(h.p,M);
    const th=THEMES[h.c];
    const r=10*pr.k*S.zoom;
    const g=wctx.createRadialGradient(pr.x,pr.y,0,pr.x,pr.y,r*2.4);
    const isFocus=focus&&(focus===h||focus.c===h.c);
    g.addColorStop(0,'rgba('+th.rgb+','+(isFocus?.55:.28)+')');
    g.addColorStop(1,'rgba('+th.rgb+',0)');
    wctx.fillStyle=g;
    wctx.beginPath();wctx.arc(pr.x,pr.y,r*2.4,0,Math.PI*2);wctx.fill();
  });
}

/* ============================================================
   星尘
   ============================================================ */
const stars=[];
function initDust(){
  dustCv.width=VW*DPR;dustCv.height=VH*DPR;
  dustCv.style.width=VW+'px';dustCv.style.height=VH+'px';
  wireCv.width=VW*DPR;wireCv.height=VH*DPR;
  wireCv.style.width=VW+'px';wireCv.style.height=VH+'px';
  wctx.setTransform(DPR,0,0,DPR,0,0);
  dctx.setTransform(DPR,0,0,DPR,0,0);
  stars.length=0;
  const n=Math.round((VW*VH)/12000);
  for(let i=0;i<n;i++){
    stars.push({x:Math.random()*VW,y:Math.random()*VH,
      r:Math.random()*1.4+.35,a:Math.random()*.55+.12,
      sp:Math.random()*.0006+.0002,ph:Math.random()*Math.PI*2});
  }
}
let dustLast=0;
function drawDust(t,dt){
  dustLast=dt;
  dctx.clearRect(0,0,VW,VH);
  for(let i=0;i<stars.length;i++){
    const s=stars[i];
    const tw=.55+.45*Math.sin(t*s.sp*6+s.ph);
    const a=s.a*Math.max(.12,tw);
    dctx.fillStyle='rgba(190,215,255,'+a.toFixed(3)+')';
    dctx.beginPath();dctx.arc(s.x,s.y,s.r,0,Math.PI*2);dctx.fill();
  }
}

/* ============================================================
   事件
   ============================================================ */
let lastX=0,lastY=0,downT=0;
stageEl.addEventListener('pointerdown',e=>{
  S.drag=true;stageEl.classList.add('dragging');
  lastX=e.clientX;lastY=e.clientY;downT=performance.now();
  S.vy=0;S.vx=0;
  stageEl.setPointerCapture&&stageEl.setPointerCapture(e.pointerId);
});
stageEl.addEventListener('pointermove',e=>{
  S.tx=e.clientX;S.ty=e.clientY;
  if(!S.drag){
    if(document.getElementById('tip').style.opacity==='1')placeTip();
    return;
  }
  const dx=e.clientX-lastX,dy=e.clientY-lastY;
  lastX=e.clientX;lastY=e.clientY;
  S.rotY+=dx*.0055;S.rotX=clamp(S.rotX+dy*.0045,-1.15,1.15);
  S.vy=dx*.0016;S.vx=dy*.0012;
});
stageEl.addEventListener('pointerup',e=>{
  S.drag=false;stageEl.classList.remove('dragging');
});
stageEl.addEventListener('pointerleave',()=>{S.drag=false;stageEl.classList.remove('dragging');});
stageEl.addEventListener('click',e=>{
  if(performance.now()-downT<140&&!(e.target.classList.contains('wd')||e.target.classList.contains('hub')))unselect();
});
stageEl.addEventListener('wheel',e=>{
  e.preventDefault();
  const z=clamp(S.zoom-Math.sign(e.deltaY)*0.12,.72,2.5);
  S.zoom=z;
},{passive:false});

document.getElementById('auto').addEventListener('click',e=>{
  S.auto=!S.auto;
  e.currentTarget.classList.toggle('on',S.auto);
});
document.getElementById('reset').addEventListener('click',()=>{
  S.rotY=0;S.rotZ=0;S.rotX=S.v===2?-.10:S.v===3?-.16:0;
  S.zoom=1;S.vy=S.vx=0;unselect();
});
document.getElementById('pClose').addEventListener('click',unselect);

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){unselect();return;}
  if(S.hover)return;
  const step=.055;
  if(e.key==='ArrowLeft')S.rotY-=step;
  if(e.key==='ArrowRight')S.rotY+=step;
  if(e.key==='ArrowUp')S.rotX=clamp(S.rotX-0.04,-1.15,1.15);
  if(e.key==='ArrowDown')S.rotX=clamp(S.rotX+0.04,-1.15,1.15);
});

/* 版本切换 */
const VDESC={
  1:'Ⅰ 星云球 — 三层球壳按热度分层，重词落外壳',
  2:'Ⅱ 层叠云图 — 不重叠铺排，按热度分前后层，可拖动倾斜',
  3:'Ⅲ 主题星群 — 六大主题各成星群，点击主题可展开'
};
document.querySelectorAll('.tab').forEach(btn=>{
  btn.addEventListener('click',()=>setVersion(+btn.dataset.v));
});
function setVersion(v){
  if(S.v===v&&S.built)return;
  S.v=v;
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',+b.dataset.v===v));
  document.getElementById('vdesc').textContent=(VDESC[v]||'').split('—')[1]||'';
  S.rotY=0;S.rotZ=0;S.rotX=v===2?-.10:v===3?-.16:0;S.zoom=1;
  S.theme=-1;S.q='';document.getElementById('q').value='';
  document.querySelectorAll('.chip').forEach(c=>c.classList.remove('on'));
  document.querySelector('.chip[data-t="-1"]').classList.add('on');
  build();
  history.replaceState(null,'','#v'+v);
}

/* 图例 */
const legendEl=document.getElementById('legend');
const chipAll=document.createElement('button');
chipAll.className='chip on';chipAll.dataset.t='-1';
chipAll.innerHTML='<i style="background:#fff;color:#fff;opacity:.7"></i>全部';
chipAll.addEventListener('click',()=>setTheme(-1));
legendEl.appendChild(chipAll);
THEMES.forEach(th=>{
  const n=WORDS.filter(w=>w.c===th.id).length;
  const b=document.createElement('button');
  b.className='chip';b.dataset.t=th.id;
  b.innerHTML='<i style="background:'+th.color+';color:'+th.color+'"></i>'+th.name+'<span>'+n+'</span>';
  b.title=th.note;
  b.addEventListener('click',()=>setTheme(th.id));
  legendEl.appendChild(b);
});
function setTheme(t){
  S.theme=(S.theme===t)?-1:t;
  document.querySelectorAll('.chip').forEach(c=>{
    c.classList.toggle('on',+c.dataset.t===S.theme||(S.theme<0&&+c.dataset.t===-1));
  });
  applyDim();
}

/* 搜索 */
const qEl=document.getElementById('q');
qEl.addEventListener('input',()=>{
  S.q=qEl.value.trim();
  applyDim();
});

/* 自适应 */
let rt=null;
function onResize(){
  VW=innerWidth;VH=innerHeight;DPR=Math.min(devicePixelRatio||1,2);
  initDust();
  document.getElementById('tip').style.opacity='0';
}
addEventListener('resize',()=>{
  clearTimeout(rt);
  rt=setTimeout(()=>{onResize();build();},280);
});

/* 启动 */
(function boot(){
  VW=innerWidth;VH=innerHeight;
  initDust();
  const hash=(location.hash||'').replace('#v','');
  const start=[1,2,3].includes(+hash)?+hash:1;
  setVersion(start);
  initDust();
  requestAnimationFrame(frame);
  const hint=document.getElementById('hint');
  hint.classList.add('show');
  setTimeout(()=>hint.classList.remove('show'),7000);
})();
