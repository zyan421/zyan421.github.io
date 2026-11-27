/* 数据错字校正（防止录入偏差） */
WORDS.forEach(w=>{
  if(w.name==='第三人撕销之诉')w.name='第三人撤销之诉';
  (w.s||[]).forEach(o=>{o.t=o.t.replace('矛皾','矛盾').replace('撕销','撤销')
    .replace('弃弃与超越','扬弃与超越').replace('商樓','商榷').replace('劝阱','劝阻');});
});

/* ============================================================
   工具
   ============================================================ */
const rnd=(a,b)=>a+Math.random()*(b-a);
function seedRand(seed){let s=seed;return()=>{s=(s*16807)%2147483647;return (s-1)/2147483646;};}
function clamp(v,a,b){return v<a?a:v>b?b:v;}
function metrics(){
  const panelOpen=document.getElementById('panel').classList.contains('on');
  const wide=VW>820;
  const left=wide?36:20;
  const right=VW-(wide?(panelOpen&&VW>1120?372:36):20);
  const top=wide?118:182;
  const bottom=VH-(wide?132:158);
  const cx=(left+right)/2, cy=(top+bottom)/2;
  const R=Math.max(140,Math.min((right-left)/2,(bottom-top)/2)*0.98);
  return {cx,cy,R,left,right,top,bottom};
}

/* ============================================================
   建场景
   ============================================================ */
function disposeScene(){
  stageEl.innerHTML='';
  S.items=[];S.hubs=[];S.hover=null;S.sel=null;
}

function fontSize(w,chars,extra){
  const base=10.5+30*Math.pow(w/100,.78);
  const k=clamp(1.10-.035*(chars-2),.74,1.06);
  return Math.round(Math.max(10.5,base*k*(extra||1)));
}

function makeWordEl(wd,kind){
  const el=document.createElement('div');
  el.className=kind==='hub'?'hub':'wd';
  el.textContent=wd.name;
  const th=THEMES[wd.c];
  if(kind==='hub'){
    el.style.fontSize='13.5px';
    el.style.padding='5px 10px';
    el.style.color=th.color;
    el.style.borderColor='rgba('+th.rgb+',.55)';
    el.style.background='rgba('+th.rgb+',.10)';
    el.style.boxShadow='0 0 22px rgba('+th.rgb+',.25)';
    el.style.setProperty('--wsel',th.color);
  }else{
    const fs=fontSize(wd.w,wd.name.length,wd.scale);
    el.style.fontSize=fs+'px';
    el.style.color=th.color;
    el.style.fontWeight=wd.w>=40?900:wd.w>=20?700:500;
    el.style.textShadow='0 0 16px rgba('+th.rgb+',.34)';
    el.style.setProperty('--wsel',th.color);
  }
  stageEl.appendChild(el);
  return el;
}

function measure(el){
  el.style.opacity='1';
  const r=el.getBoundingClientRect();
  el.style.opacity='0';
  return {w:r.width,h:r.height};
}

/* ---------- 球壳布局 ---------- */
function fibSphere(n,rad,rand){
  const pts=[];
  const ga=Math.PI*(3-Math.sqrt(5));
  const off=rand()*Math.PI*2;
  for(let i=0;i<n;i++){
    const y=1-(i/(n-1||1))*2;
    const rr=Math.sqrt(Math.max(0,1-y*y));
    const th=ga*i+off;
    pts.push([Math.cos(th)*rr*rad,y*rad,Math.sin(th)*rr*rad]);
  }
  return pts;
}
function polySphere(items,M){
  const rand=seedRand(20261127);
  const ax=Math.min((M.right-M.left)/2*0.99,(M.bottom-M.top)/2*1.52);
  const ay=(M.bottom-M.top)/2*0.98;
  const az=Math.min(ax,ay)*0.95;
  const shells=[[],[],[]];
  items.forEach(it=>shells[it.shell||0].push(it));
  const rads=[1.0,.80,.68];
  shells.forEach((grp,si)=>{
    const pts=fibSphere(grp.length,1,rand);
    const order=grp.slice().sort(()=>rand()-.5);
    order.forEach((it,i)=>{
      const p=pts[i],r=rads[si];
      it.u=p;it.rad=r;
      it.p=[p[0]*ax*r,p[1]*ay*r,p[2]*az*r];
    });
  });
  relaxEll(items,ax,ay,az,46);
}

/* ---------- 避让（椭球壳） ---------- */
function relaxEll(items,ax,ay,az,iters){
  const tol=Math.min(ax,ay)*0.13;
  for(let k=0;k<iters;k++){
    for(let i=0;i<items.length;i++){
      const a=items[i];if(!a.p)continue;
      for(let j=i+1;j<items.length;j++){
        const b=items[j];if(!b.p)continue;
        if(a.shell!==b.shell)continue;
        const dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2];
        if(Math.abs(dz)>tol)continue;
        const nx=(a.wpx+b.wpx)*0.5*1.0, ny=(a.hpx+b.hpx)*0.5*1.3;
        const ox=nx-Math.abs(dx), oy=ny-Math.abs(dy);
        if(ox>0&&oy>0){
          const px=(dx>=0?1:-1)*ox*0.42, py=(dy>=0?1:-1)*oy*0.42;
          a.p[0]+=px;a.p[1]+=py;b.p[0]-=px;b.p[1]-=py;
        }
      }
    }
    items.forEach(it=>{
      if(!it.p||it.core)return;
      const ux=it.p[0]/ax,uy=it.p[1]/ay,uz=it.p[2]/az;
      const L=Math.hypot(ux,uy,uz)||1;
      const f=it.rad/L;
      it.p[0]=ux*f*ax;it.p[1]=uy*f*ay;it.p[2]=uz*f*az;
    });
  }
}

/* ---------- 布局：环幕词云（柱面铺排，转动换面） ---------- */
function cylinderLayout(items,M){
  const rand=seedRand(778899);
  const halfW=(M.right-M.left)/2;
  const R=Math.min(halfW,(M.bottom-M.top)/2);
  const H=(M.bottom-M.top)*0.80;
  const placed=[];
  const pad=6;
  const fits=(x,y,w,h)=>{
    if(Math.abs(x)+w/2>halfW)return false;
    if(Math.abs(y)+h/2>H/2)return false;
    for(let i=0;i<placed.length;i++){
      const p=placed[i];
      if(Math.abs(x-p.x)<(w+p.w)/2+pad&&Math.abs(y-p.y)<(h+p.h)/2+pad)return false;
    }
    return true;
  };
  const sorted=items.slice().sort((a,b)=>b.w-a.w);
  sorted.forEach((it,idx)=>{
    const w=it.wpx,h=it.hpx;
    it.rank=idx;
    if(idx===0){it.x=0;it.y=0;placed.push({x:0,y:0,w,h});return;}
    let ok=false;
    for(let i=0;i<26000;i++){
      const a=i*0.58;
      const r=5+1.42*a;
      const x=Math.cos(a)*r,y=Math.sin(a)*r*0.58;
      if(fits(x,y,w,h)){it.x=x;it.y=y;placed.push({x,y,w,h});ok=true;break;}
    }
    if(!ok){
      it.x=(rand()-.5)*(2*halfW-40);it.y=(rand()-.5)*H*0.9;
      placed.push({x:it.x,y:it.y,w,h});
    }
  });
  items.forEach(it=>{
    const rank=Math.min(1,(it.rank||0)/(items.length-1||1));
    const z=(0.5-rank)*R*0.40+(rand()-.5)*R*0.09;
    it.z0=z;it.phase=rand()*Math.PI*2;
    it.p=[it.x||0,it.y||0,z];
    it.shell=1;
  });
}
/* ---------- 布局：主题星群 ---------- */
function clusterLayout(items,M){
  const rand=seedRand(445566);
  const W=M.right-M.left,H=M.bottom-M.top;
  const Rh=Math.min(W/2*0.99,H/2*0.99)/1.38;
  const hubs=[];
  THEMES.forEach((th,i)=>{
    const a=-Math.PI/2+i*Math.PI/3;
    hubs.push({x:Math.cos(a)*Rh*1.18,y:Math.sin(a)*Rh*0.94,z:(i%2?1:-1)*Rh*0.13});
  });
  items.forEach(it=>{
    if(it.kind==='hub'){const h=hubs[it.c];it.p=[h.x,h.y-Rh*0.30,h.z+Rh*0.10];}
  });
  THEMES.forEach((th,ti)=>{
    const members=items.filter(it=>it.kind==='word'&&it.c===ti);
    const h=hubs[ti];
    const cx=h.x,cy=h.y+Rh*0.06;
    const lx=Rh*0.50,ly=Rh*0.33,lz=Rh*0.14;
    const dirs=fibSphere(members.length,1,rand);
    members.forEach((it,i)=>{
      const d=dirs[i];
      it.p=[cx+d[0]*lx,cy+d[1]*ly,h.z+d[2]*lz];
      it.shell=ti;it.hub=h;
    });
    const hubWd=items.find(it=>it.kind==='hub'&&it.c===ti);
    for(let k=0;k<22;k++){
      for(let i=0;i<members.length;i++){
        for(let j=i+1;j<members.length;j++){
          const a=members[i],b=members[j];
          const dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1],dz=a.p[2]-b.p[2];
          if(Math.abs(dz)>lz*1.7)continue;
          const nx=(a.wpx+b.wpx)*0.5*0.96, ny=(a.hpx+b.hpx)*0.5*1.22;
          const ox=nx-Math.abs(dx), oy=ny-Math.abs(dy);
          if(ox>0&&oy>0){
            const px=(dx>=0?1:-1)*ox*0.32, py=(dy>=0?1:-1)*oy*0.32;
            a.p[0]+=px;a.p[1]+=py;b.p[0]-=px;b.p[1]-=py;
          }
        }
        if(hubWd){
          const a=members[i];
          const dx=a.p[0]-hubWd.p[0], dy=a.p[1]-hubWd.p[1];
          const hx=hubWd.wpx*0.62+3, hy=hubWd.hpx*1.25+3;
          const rx=Math.abs(dx)/hx, ry=Math.abs(dy)/hy;
          if(rx<1&&ry<1){
            if(rx>ry)a.p[0]+=(dx>=0?1:-1)*(hx-Math.abs(dx));
            else a.p[1]+=(dy>=0?1:-1)*(hy-Math.abs(dy));
          }
        }
      }
      members.forEach(it=>{
        const ux=(it.p[0]-cx)/lx,uy=(it.p[1]-cy)/ly,uz=(it.p[2]-h.z)/lz;
        const L=Math.hypot(ux,uy,uz)||1;
        const f=Math.min(1,L)/L;
        it.p[0]=cx+ux*f*lx;it.p[1]=cy+uy*f*ly;it.p[2]=h.z+uz*f*lz;
      });
    }
    for(let k=0;k<10;k++){
      let moved=false;
      for(let i=0;i<members.length;i++){
        for(let j=i+1;j<members.length;j++){
          const a=members[i],b=members[j];
          const dx=a.p[0]-b.p[0],dy=a.p[1]-b.p[1];
          if(Math.abs(a.p[2]-b.p[2])>lz*3.4)continue;
          const nx=(a.wpx+b.wpx)*0.5*0.99, ny=(a.hpx+b.hpx)*0.5*1.26;
          const ox=nx-Math.abs(dx), oy=ny-Math.abs(dy);
          if(ox>0.5&&oy>0.5){
            const px=(dx>=0?1:-1)*ox*0.55, py=(dy>=0?1:-1)*oy*0.55;
            a.p[0]+=px;a.p[1]+=py;b.p[0]-=px;b.p[1]-=py;moved=true;
          }
        }
      }
      if(!moved)break;
    }
  });
}
