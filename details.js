// A small, local cloud of dots sampled from the original photo. Only the
// edge nearest the pointer breaks up. The face and the image asset stay intact.
(() => {
  const frame=document.querySelector('.photo-frame');
  const portrait=frame.parentElement;
  const img=frame.querySelector('img');
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  canvas.className='photo-dust';
  canvas.setAttribute('aria-hidden','true');
  portrait.append(canvas);
  const tau=2*Math.PI;
  let points=[],size=0,offset=0,dx=0,dy=0,x=0,y=0,angle=0,power=0;
  let frameId=0,until=0,previous=0,clock=0;
  function measure(){
    if(!img.complete||!img.naturalWidth)return;
    const r=frame.getBoundingClientRect(),pic=img.getBoundingClientRect(),box=canvas.getBoundingClientRect();
    if(r.width<20)return;
    size=r.width;offset=r.left-box.left;
    dx=r.x-pic.x;dy=r.y-pic.y;
    const ratio=Math.min(2,devicePixelRatio||1);
    canvas.width=box.width*ratio;canvas.height=box.height*ratio;
    ctx.setTransform(ratio,0,0,ratio,offset,r.top-box.top);
    const sample=document.createElement('canvas');
    sample.width=sample.height=144;
    const reader=sample.getContext('2d',{willReadFrequently:true});
    let pixels;
    try{
      reader.drawImage(img,-dx*144/size,-dy*144/size,pic.width*144/size,pic.height*144/size);
      pixels=reader.getImageData(0,0,144,144).data;
    }catch{} // Local file URLs may only permit monochrome dust.
    points=[];
    const step=Math.max(3.6,size/81);
    for(let i=1;i<size;i+=step)for(let j=1;j<size;j+=step){
      const u=i+Math.random()*step,v=j+Math.random()*step;
      const d=Math.hypot(u-size/2,v-size/2)/size;
      if(d>.498||d<.145)continue;
      const idx=4*(Math.floor(v*144/size)*144+Math.floor(u*144/size));
      const seed=Math.random();
      const color=pixels&&seed<.87?'rgb('+[0,1,2].map(k=>Math.min(255,pixels[idx+k]+18)).join(',')+')':'#ddd';
      points.push({u,v,seed,color,z:Math.random(),a:Math.random()*tau,r:step*(.17+.48*seed)});
    }
  }
  function stop(){
    cancelAnimationFrame(frameId);frameId=0;power=0;until=0;
    frame.classList.remove('dissolving');
    ctx.clearRect(-size,-size,size*3,size*3);
  }
  function paint(now){
    frameId=0;
    if(!window.portfolioMotion.running())return stop();
    const dt=Math.min(50,now-previous||16);previous=now;clock+=dt*.003;
    const target=now<until?1:0;
    power+=(target-power)*(1-Math.exp(-dt/(target?90:154)));
    if(!target&&power<.012)return stop();
    const radius=size*.234;
    frame.classList.add('dissolving');
    frame.style.setProperty('--cloud',radius*power+'px');
    frame.style.setProperty('--spot',(x+dx)+'px '+(y+dy)+'px');
    ctx.clearRect(-size,-size,size*3,size*3);
    const co=Math.cos(angle),si=Math.sin(angle);
    for(const p of points){
      const a=p.u-x,b=p.v-y;
      const dist=Math.sqrt(a*a+b*b);
      if(dist>radius*1.13)continue;
      const e=power*Math.pow(Math.max(0,1-dist/(radius*1.13)),.74);
      const length=e*size*(.04+.31*p.z);
      const drift=Math.sin(p.a+clock*.6)*length*.85;
      const u=p.u+co*length-si*drift+a*e*.4,v=p.v+si*length+co*drift+b*e*.4;
      ctx.globalAlpha=Math.min(.98,e*3.3);
      ctx.fillStyle=p.color;
      ctx.beginPath();ctx.arc(u,v,p.r*(1-.4*e),0,tau);ctx.fill();
    }
    frameId=requestAnimationFrame(paint);
  }
  function scatter(a,d,duration){
    if(!size||!window.portfolioMotion.running())return;
    angle=a;
    const reach=size*Math.max(.338,Math.min(.487,d));
    x=size*.5+reach*Math.cos(a);y=size*.5+reach*Math.sin(a);
    until=performance.now()+duration;
    if(!frameId)frameId=requestAnimationFrame(paint);
  }
  function hover(e){
    if(document.documentElement.classList.contains('playing')||!size)return;
    const r=frame.getBoundingClientRect();
    const a=e.clientX-r.left-size/2,b=e.clientY-r.top-size/2;
    const d=Math.hypot(a,b)/size;
    if(d<.62)scatter(Math.atan2(b,a),d,e.pointerType==='mouse'?510:720);
    else until=0;
  }
  window.addEventListener('pointermove',hover,{passive:true});
  window.addEventListener('pointerdown',hover,{passive:true});
  window.addEventListener('scroll',()=>{if(power)stop()},{passive:true});
  window.addEventListener('motionchange',()=>{if(!window.portfolioMotion.running())stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  if(window.ResizeObserver)new ResizeObserver(measure).observe(frame);
  else window.addEventListener('resize',measure);
  img.addEventListener('load',measure);
  measure();
  window.photoReveal=t=>scatter(-1.25+t*1.7,.44,75);
})();

// Spring-loaded glyphs. Always reference the existing local SVG lettering,
// including its texture and lighting, so nothing changes at rest.
(() => {
  const svg=document.querySelector('.wordmark');
  const ns='http://www.w3.org/2000/svg';
  function node(name,attrs={}){
    const el=document.createElementNS(ns,name);
    for(const k in attrs)el.setAttribute(k,attrs[k]);
    return el;
  }
  const original=node('g'),ink=node('g',{id:'portfolio-ink'});
  const field=node('g',{'pointer-events':'none'});
  const defs=svg.querySelector('defs');
  for(const el of [...svg.children])if(el!==defs)ink.append(el);
  original.append(ink);
  svg.append(original,field);
  const cuts=[-3,110.32,237.10,364.19,479.54,588.57,715.35,824.37,885.21,1003];
  const glyphs=[];
  for(let i=0;i<cuts.length-1;i++){
    const left=cuts[i],width=cuts[i+1]-left;
    const mask=node('clipPath',{id:'letter-'+i});
    mask.append(node('rect',{x:left,y:-5,width,height:214}));
    defs.append(mask);
    const tile=node('g',{'clip-path':'url(#letter-'+i+')'});
    tile.append(node('use',{href:'#portfolio-ink'}));
    field.append(tile);
    glyphs.push({tile,cx:left+width*.5,x:0,y:0,vx:0,vy:0});
  }
  field.style.display='none';
  let raf=0,last=0,until=0,px=0,py=0;
  function rest(){
    cancelAnimationFrame(raf);raf=0;until=0;
    field.style.display='none';original.style.display='';
    for(const g of glyphs)g.x=g.y=g.vx=g.vy=0;
  }
  function spring(now){
    raf=0;
    if(!window.portfolioMotion.running())return rest();
    const dt=Math.min(.034,Math.max(.002,(now-last)/1000));last=now;
    let moving=now<until;
    for(const g of glyphs){
      const dx=g.cx-px;
      const weight=now<until?Math.exp(-dx*dx/29300):0;
      const tx=weight*Math.tanh(dx/79)*27;
      const ty=weight*Math.max(-20,Math.min(20,(102-py)*.26));
      g.vx+=(tx-g.x)*dt*195;g.vy+=(ty-g.y)*dt*195;
      const damping=Math.exp(-dt*14);
      g.x+=(g.vx*=damping)*dt;g.y+=(g.vy*=damping)*dt;
      if(Math.abs(g.x)+Math.abs(g.y)+Math.abs(g.vx)+Math.abs(g.vy)>.11)moving=true;
      const bend=g.x*.19, h=1+.0032*Math.abs(g.x)-.0016*Math.abs(g.y);
      g.tile.setAttribute('transform','translate('+(g.cx+g.x)+' '+(102+g.y)+') skewX('+bend+') scale('+(1-.004*Math.abs(g.x))+' '+h+') translate('+(-g.cx)+' -102)');
    }
    if(!moving)return rest();
    original.style.display='none';field.style.display='';
    raf=requestAnimationFrame(spring);
  }
  function push(x,y,duration){
    if(!window.portfolioMotion.running())return;
    px=x;py=y;until=performance.now()+duration;
    if(!raf)raf=requestAnimationFrame(spring);
  }
  function hover(e){
    if(document.documentElement.classList.contains('playing'))return;
    const r=svg.getBoundingClientRect();
    push((e.clientX-r.x)/r.width*1000,(e.clientY-r.y)/r.height*204,e.pointerType==='mouse'?1500:490);
  }
  svg.style.pointerEvents='bounding-box';
  svg.addEventListener('pointermove',hover);
  svg.addEventListener('pointerdown',hover);
  svg.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')until=0});
  window.addEventListener('scroll',()=>{if(raf)rest()},{passive:true});
  window.addEventListener('motionchange',()=>{if(!window.portfolioMotion.running())rest()});
  window.magneticReveal=t=>push(-80+t*1160,45+Math.sin(t*6)*34,60);
})();

// The last gesture is separate from the trip down the page. Leave ordinary
// scrolling, browser back/forward, and the original Back to top link native.
(() => {
  const seam=document.querySelector('.loop-name');
  const title=document.querySelector('.wordmark');
  const motion=window.portfolioMotion;
  const bottom=()=>scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  let landed=0,lastWheel=-Infinity,swipe=null,transition=null;
  function track(){
    if(!bottom())landed=0;
    else if(!landed)landed=performance.now();
  }
  window.addEventListener('scroll',track,{passive:true});
  window.addEventListener('load',track);
  track();

  // Sample both actual typesettings in order from left to right. Mapping
  // quantiles lets letters break apart and regroup without random flicker.
  function sample(text,w,h,box,offset){
    const sheet=document.createElement('canvas');
    sheet.width=680;sheet.height=136;
    const ctx=sheet.getContext('2d');
    ctx.scale(sheet.width/w,sheet.height/h);
    ctx.font=text.getAttribute('font-size')+'px Bebas, Impact, sans-serif';
    const label=text.textContent;
    ctx.translate(+text.getAttribute('x'),+text.getAttribute('y'));
    ctx.scale(+text.getAttribute('textLength')/ctx.measureText(label).width,1);
    ctx.fillText(label,0,0);
    const pixels=ctx.getImageData(0,0,sheet.width,sheet.height).data;
    const points=[];
    for(let x=1;x<sheet.width;x+=3)for(let y=1;y<sheet.height;y+=3){
      if(pixels[4*(x+y*sheet.width)+3]>99)
        points.push([box.x+x/sheet.width*box.width,offset+box.y+y/sheet.height*box.height]);
    }
    return points;
  }
  const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
  function home(){
    if(location.hash){
      try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    }
    window.scrollTo({top:0,behavior:'instant'});
    if(seam.matches(':focus'))document.querySelector('.brand').focus({preventScroll:true});
    landed=0;
  }
  function clear(){
    if(!transition)return;
    cancelAnimationFrame(transition.id);
    transition.canvas.remove();
    transition=null;
  }
  function loop(){
    if(transition)return;
    window.dispatchEvent(new Event('stoptour'));
    if(!motion.running())return home();
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return home();
    const w=innerWidth,h=innerHeight,ratio=Math.min(devicePixelRatio,1.6);
    const startBox=seam.querySelector('svg').getBoundingClientRect(),endBox=title.getBoundingClientRect();
    const from=sample(seam.querySelector('text'),820,132,startBox,0);
    const to=sample(title.querySelector('#portfolio'),1000,204,endBox,scrollY);
    if(!from.length||!to.length)return home();
    const count=w<640?1650:3900;
    const dots=Array.from({length:count},(_,i)=>{
      const u=i/count;
      const [a,b]=from[Math.floor(u*from.length)], [x,y]=to[Math.floor(u*to.length)];
      return {a,b,x,y,delay:.08*Math.sin(u*6.28)+.045*Math.random(),
        arc:w*(.04*Math.sin(u*12.56)+.085*(Math.random()-.5)),
        lift:h*(.18*Math.sin(u*6.28)+.14*(Math.random()-.5)),size:.5+.75*Math.random()};
    });
    canvas.className='loop-veil';canvas.setAttribute('aria-hidden','true');
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.scale(ratio,ratio);
    document.body.append(canvas);
    const start=performance.now();
    transition={canvas,jumped:false};
    function paint(now){
      const t=(now-start)/1450;
      if(!transition.jumped){
        if(!bottom())return clear();
        if(t>=.48){transition.jumped=true;home()}
      }
      if(t>=1)return clear();
      const veil=ease(t/.33)*(1-ease((t-.64)/.36));
      ctx.clearRect(0,0,w,h);
      ctx.fillStyle='#0a0a0a';ctx.globalAlpha=veil;ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=.87*ease(t/.24)*(1-ease((t-.69)/.31));
      ctx.fillStyle='#eee';
      const radius=Math.min(4.6,w/300+1)*(.58+.42*ease(t));
      for(const d of dots){
        const k=ease((t-.115-d.delay)/.68);
        const bend=4*k*(1-k),r=radius*d.size;
        ctx.fillRect(d.a+(d.x-d.a)*k+d.arc*bend,d.b+(d.y-d.b)*k+d.lift*bend,r,r);
      }
      transition.id=requestAnimationFrame(paint);
    }
    transition.id=requestAnimationFrame(paint);
  }
  seam.addEventListener('click',loop);
  window.addEventListener('wheel',e=>{
    if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||e.defaultPrevented)return;
    const now=performance.now(),fresh=now-lastWheel>125;
    lastWheel=now;
    if(transition){if(e.deltaY<0)clear();return}
    if(fresh&&e.deltaY>0&&landed&&now-landed>155&&bottom()&&motion.running())loop();
  },{passive:true});
  window.addEventListener('touchstart',e=>{
    swipe=bottom()&&e.touches.length===1?e.touches[0]:null;
  },{passive:true});
  window.addEventListener('touchend',e=>{
    const a=swipe,b=e.changedTouches[0];swipe=null;
    if(a&&b&&a.clientY-b.clientY>Math.max(48,Math.abs(a.clientX-b.clientX))&&bottom()&&motion.running())loop();
  },{passive:true});
  window.addEventListener('touchcancel',()=>{swipe=null},{passive:true});
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key==='Tab'||e.key==='ArrowUp'||e.key==='PageUp')return clear();
    if(e.repeat||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
    if((e.key==='PageDown'||e.key==='ArrowDown')&&bottom()&&motion.running())loop();
  });
  for(const name of ['pagehide','pointerdown','hashchange','playintro','motionchange','resize'])
    window.addEventListener(name,clear,{passive:true});
  document.addEventListener('visibilitychange',clear);
})();
