// Use one preference for the canvas, responsive pointer effects and CSS loops.
(() => {
  'use strict';
  const root=document.documentElement;
  const button=document.querySelector('#motion-toggle');
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  let active=root.dataset.motion==='on';
  const running=()=>active && !document.hidden && !root.hasAttribute('data-freeze');
  function apply(value){
    active=value;
    root.dataset.motion=active?'on':'off';
    const label=active?'Pause animations':'Play animations';
    button.setAttribute('aria-label',label);
    button.title=label;
    if(!active) {
      document.getAnimations?.().filter(a=>a.id==='portfolio').forEach(a=>a.cancel());
    }
    window.dispatchEvent(new Event('motionchange'));
  }
  function choose(value){
    window.dispatchEvent(new Event('stoptour'));
    try {
      if(value)sessionStorage.setItem('gj-motion','on');
      else sessionStorage.removeItem('gj-motion');
    } catch {}
    apply(value);
    if(value && scrollY<10 && !document.hidden)window.dispatchEvent(new Event('playintro'));
  }
  window.portfolioMotion={
    running,
    // A requested tour opts into motion for this visit. Only an explicit
    // pause or a system preference change should switch it off afterwards.
    enableForVisit(){
      if(!active)apply(true);
    },
    freeze(paused){
      root.toggleAttribute('data-freeze',paused);
      window.dispatchEvent(new Event('motionchange'));
    }
  };
  apply(active);
  button.addEventListener('click',()=>choose(!active));
  button.closest('.controls').hidden=false;
  preference.addEventListener('change',event=>{
    window.dispatchEvent(new Event('stoptour'));
    try {sessionStorage.removeItem('gj-motion')} catch {}
    apply(!event.matches);
  });

  const word=document.querySelector('.wordmark');
  const lens=word.querySelector('.lens');
  word.addEventListener('pointermove',e=>{
    if(!running()||e.pointerType==='touch')return;
    const r=word.getBoundingClientRect();
    lens.setAttribute('cx',(e.clientX-r.left)*1000/r.width);
    lens.setAttribute('cy',(e.clientY-r.top)*204/r.height);
    lens.style.opacity='1';
  });
  word.addEventListener('pointerleave',()=>lens.style.opacity='0');

  // Animate the rings whenever they enter. The numbers themselves remain actual text.
  function enter(el){
    if(!running()||root.classList.contains('playing')||!el.animate)return;
    function show(node,from,duration,delay){
      node.getAnimations().filter(a=>a.id==='portfolio').forEach(a=>a.cancel());
      node.animate([from,{transform:'none',opacity:1}],{id:'portfolio',duration,delay,fill:'backwards',easing:'cubic-bezier(.18,.77,.26,1)'});
    }
    if(el.matches('.scores li')){
      const i=Array.from(el.parentElement.children).indexOf(el);
      show(el.querySelector('.dial'),{transform:'rotate(-100deg) scale(.7)',opacity:.2},1150,i*95);
      show(el.querySelector('.score'),{transform:'translateY(22%) scale(.82)',opacity:.15},720,i*95+80);
    }
    if(el.matches('.case') && !el.closest('.cinema')){
      show(el.querySelector('.disc'),{transform:'scale(.77) rotate(-9deg)',opacity:.35},1080,0);
      const copy=el.querySelector('.case-copy');
      [...copy.children].forEach((part,i)=>{
        show(part,{transform:'translateY(28px)',opacity:.12},740,90*i);
      });
    }
    if(el.matches('.bio') && document.querySelector('#projects.cinema'))return;
    if(el.matches('.bio,.email,.skills-grid')){
      [...el.children].filter(part=>!part.hidden).forEach((part,i)=>{
        show(part,{transform:'translateY(24px) scale(.94)',opacity:.15},760,Math.min(i,9)*70);
      });
    }
  }
  const targets=document.querySelectorAll('section,.case,.bio,.scores li,.skills-grid,.email,.loop-name');
  if(!('IntersectionObserver' in window)){
    targets.forEach(el=>el.classList.add('in-view'));
    return;
  }
  const watcher=new IntersectionObserver(entries=>{
    for(const entry of entries) {
      const el=entry.target;
      if(!entry.isIntersecting){
        el.classList.remove('in-view');
      }else if(!el.classList.contains('in-view') && (el.matches('section')||entry.intersectionRatio>=.095)){
        el.classList.add('in-view');
        enter(el);
      }
    }
  },{threshold:[0,.1]});
  targets.forEach(el=>watcher.observe(el));
})();

// After the tour the real pointer remains in charge. Two delayed traces
// follow a moving mouse and disappear when it stops, clicks or leaves.
(() => {
  const motion=window.portfolioMotion;
  const root=document.documentElement;
  const arrows=[0,1].map(i=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 26');
    svg.setAttribute('class','pointer-echo');
    svg.setAttribute('aria-hidden','true');
    const shape=document.createElementNS(svg.namespaceURI,'path');
    shape.setAttribute('d','M2 2 8 24l5-10 10-4Z');
    shape.setAttribute('stroke-linejoin','round');
    shape.setAttribute('fill',i?'#555':'#fff');
    shape.setAttribute('stroke',i?'#fff':'#121212');
    shape.setAttribute('stroke-width','1.6');
    svg.append(shape);
    document.body.append(svg);
    return svg;
  });
  let raf=0,last=0;
  const points=[];
  const allowed=()=>motion.running()&&!root.classList.contains('playing');
  function clear(){
    cancelAnimationFrame(raf);
    raf=0;points.length=0;
    arrows.forEach(a=>a.style.opacity='0');
  }
  function follow(now){
    if(!allowed()||now-last>235)return clear();
    const mouse=points.at(-1);
    while(points.length>2&&points[1].time<now-220)points.shift();
    let previous=mouse;
    arrows.forEach((arrow,i)=>{
      const target=now-64*(i+1);
      const next=points.findIndex(p=>p.time>=target);
      if(next<0){arrow.style.opacity='0';return}
      const b=points[next],a=points[Math.max(0,next-1)];
      const f=Math.max(0,Math.min(1,(target-a.time)/Math.max(1,b.time-a.time)));
      const p={x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)};
      const distance=Math.hypot(p.x-previous.x,p.y-previous.y);
      const alpha=Math.max(0,Math.min(1,(distance-12)/17));
      arrow.style.opacity=String(alpha*(i?.56:.76));
      arrow.style.transform='translate3d('+p.x+'px,'+p.y+'px,0) rotate('+(i?-12:-5)+'deg)';
      previous=p;
    });
    raf=requestAnimationFrame(follow);
  }
  window.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||!allowed()||event.buttons)return;
    last=performance.now();
    points.push({x:event.clientX,y:event.clientY,time:last});
    if(!raf)raf=requestAnimationFrame(follow);
  },{passive:true});
  for(const type of ['pointerdown','blur','motionchange','scroll'])window.addEventListener(type,clear,{passive:true});
  document.addEventListener('pointerleave',clear);
  document.addEventListener('visibilitychange',clear);
})();
