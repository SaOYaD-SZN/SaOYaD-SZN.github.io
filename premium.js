(()=>{
  const root=document.documentElement,body=document.body;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const aurora=document.createElement("div");aurora.className="ambient-aurora";aurora.setAttribute("aria-hidden","true");
  aurora.innerHTML="<i></i><i></i><i></i>";body.prepend(aurora);

  // Cursor-following glow on glass cards
  const sel=".project-card,.feature-card,.utility-card,.stat-tile,.system-console-item";
  addEventListener("pointermove",e=>{
    const c=e.target.closest&&e.target.closest(sel);if(!c)return;
    const r=c.getBoundingClientRect();
    c.style.setProperty("--mx",(e.clientX-r.left)+"px");c.style.setProperty("--my",(e.clientY-r.top)+"px");
  },{passive:true});

  // Back-to-top
  const up=document.createElement("button");up.className="to-top";up.type="button";up.textContent="↑";up.setAttribute("aria-label","Back to top");
  up.onclick=()=>scrollTo({top:0,behavior:reduce?"auto":"smooth"});body.append(up);
  addEventListener("scroll",()=>up.classList.toggle("show",scrollY>800),{passive:true});

  // Falling sakura petals
  if(reduce)return;
  const cv=document.createElement("canvas");cv.className="petal-canvas";cv.setAttribute("aria-hidden","true");body.prepend(cv);
  const ctx=cv.getContext("2d");let W,H,run=true;
  const dpr=Math.min(devicePixelRatio||1,1.5);
  const size=()=>{W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr};size();addEventListener("resize",size);
  const n=innerWidth<760?14:26,cols=["#f0bfd9","#f8d9e8","#c9aaff","#e6d4ff"];
  const mk=(top)=>({x:Math.random()*W,y:top?-20:Math.random()*H,s:(6+Math.random()*9)*dpr,v:(.3+Math.random()*.6)*dpr,
    sw:Math.random()*6.28,r:Math.random()*6.28,vr:(Math.random()-.5)*.02,c:cols[Math.random()*cols.length|0],a:.25+Math.random()*.4});
  const ps=Array.from({length:n},()=>mk(false));
  const draw=()=>{
    requestAnimationFrame(draw);
    if(!run||document.hidden)return;
    ctx.clearRect(0,0,W,H);
    for(const p of ps){
      p.y+=p.v;p.sw+=.012;p.x+=Math.sin(p.sw)*.6*dpr;p.r+=p.vr;
      if(p.y>H+20)Object.assign(p,mk(true));
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.globalAlpha=p.a;ctx.fillStyle=p.c;
      ctx.beginPath();ctx.moveTo(0,-p.s);ctx.bezierCurveTo(p.s,-p.s*.6,p.s*.8,p.s*.6,0,p.s);
      ctx.bezierCurveTo(-p.s*.8,p.s*.6,-p.s,-p.s*.6,0,-p.s);ctx.fill();ctx.restore();
    }
  };
  new MutationObserver(()=>{run=!root.classList.contains("motion-paused")}).observe(root,{attributes:true,attributeFilter:["class"]});
  draw();
})();
