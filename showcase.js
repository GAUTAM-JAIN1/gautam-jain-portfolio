// Small product examples. All actions and example prices stay in this page.
(() => {
  'use strict';
  const $ = selector=>document.querySelector(selector);
  const all = selector=>[...document.querySelectorAll(selector)];
  const motion = window.portfolioMotion;
  const phone = $('.phone');
  const canvas=$('#signal');
  const ctx=canvas.getContext('2d');
  let frame, start, last=0;

  // Use the same oscillators for the resting voice and its transition into the scanner.
  function drawSignal(ctx,w,h,t,amplitude=1){
    const lines=w<390?17:29;
    const wave=ctx.createLinearGradient(0,0,w,0);
    wave.addColorStop(0,'#8880');
    wave.addColorStop(.28,'#ccc');
    wave.addColorStop(.65,'#fff');
    wave.addColorStop(1,'#9990');
    ctx.save();ctx.strokeStyle=wave;const alpha=ctx.globalAlpha;
    for(let j=0;j<lines;j++){
      const p=j/(lines-1);
      ctx.beginPath();
      for(let k=0;k<=140;k++){
        const x=k/140;
        const fade=Math.pow(Math.sin(Math.PI*x),1.6);
        const f=.72*Math.sin(x*17+t+p*3.5)+.27*Math.sin(25*x-t*.79+p*5.5);
        const y=h*(.5+fade*f*.23*amplitude);
        if(k===0)ctx.moveTo(0,y);else ctx.lineTo(x*w,y);
      }
      ctx.lineWidth=.9;
      ctx.globalAlpha=alpha*(.24+.57*p);
      ctx.stroke();
    }
    ctx.restore();
  }
  let phase=0;
  window.drawVoice=(context,w,h,amplitude)=>drawSignal(context,w,h,phase,amplitude);
  function trace(t){
    if(!ctx)return;
    phase=t;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(2,devicePixelRatio||1);
    if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)){
      canvas.width=Math.round(w*scale);
      canvas.height=Math.round(h*scale);
    }
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.clearRect(0,0,w,h);
    drawSignal(ctx,w,h,t);
  }
  function tick(now){
    const time=now-start;
    if(!motion.running()||!phone.classList.contains('engaged')||document.hidden)return;
    if(now-last>=30){trace(time*.0019);last=now}
    frame=requestAnimationFrame(tick);
  }
  function speak(){
    cancelAnimationFrame(frame);
    if(!ctx)return;
    if(!document.documentElement.hasAttribute('data-freeze'))trace(0);
    if(motion.running()&&phone.classList.contains('engaged')){
      start=performance.now();
      frame=requestAnimationFrame(tick);
    }
  }
  if(window.ResizeObserver)new ResizeObserver(speak).observe(canvas);
  else window.addEventListener('resize',speak);
  window.addEventListener('motionchange',speak);
  document.addEventListener('visibilitychange',speak);
  speak();

  const ask=$('#ask'),question=$('.question'),reply=$('.reply');
  const initial=[question.textContent,reply.textContent];
  let discount=false;
  function setPrice(value,animate=true){
    discount=value;
    question.textContent=discount?'Could you do ₹500?':initial[0];
    reply.textContent=discount?'Sorry, the price is fixed at ₹650.':initial[1];
    ask.querySelector('span').textContent=discount?'Start over':'Ask for a discount';
    if(animate&&motion.running())[question,reply].forEach((el,i)=>{
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
        {id:'portfolio',duration:320,delay:i*400,easing:'ease-out',fill:'backwards'});
    });
    speak();
  }
  ask.addEventListener('click',()=>setPrice(!discount));

  const features=all('.medical button');
  function selectTab(selected){
    features.forEach(button=>{
      button.setAttribute('aria-pressed',String(button===selected));
      document.getElementById(button.getAttribute('aria-controls')).hidden=button!==selected;
    });
  }
  features.forEach(el=>el.addEventListener('click',()=>selectTab(el)));
  const steps=all('.diner .feature');
  const actions=['Order a pizza','View bill','Start over'];
  let next=0;
  function order(index){
    next=index;
    steps.forEach((step,i)=>step.hidden=i!==next);
    $('#order span').textContent=actions[next];
  }
  $('#order').addEventListener('click',()=>order((next+1)%steps.length));

  // The tour only changes these local examples. It never dispatches clicks,
  // moves keyboard focus, opens a link or submits an order.
  window.startDemoTour=()=>{
    const saved=[discount,features.find(el=>el.getAttribute('aria-pressed')==='true'),next];
    const apply=([price,tab,meal])=>{
      if(price!==discount)setPrice(price,false);
      selectTab(tab);order(meal);
    };
    apply([false,features[0],0]);
    return {
      restore:active=>apply([
        active==='voxera'?discount:saved[0],
        active==='medisarthi'?features.find(el=>el.getAttribute('aria-pressed')==='true'):saved[1],
        active==='dinepro'?next:saved[2]
      ]),
      stops:[
        {id:'voxera',reset:()=>setPrice(false,false),duration:2390,actions:[[620,ask,()=>setPrice(true)]]},
        {id:'medisarthi',reset:()=>selectTab(features[0]),duration:3000,actions:[
          [580,features[1],()=>selectTab(features[1])],
          [1990,features[2],()=>selectTab(features[2])]]},
        {id:'dinepro',reset:()=>order(0),duration:2870,actions:[
          [550,$('#order'),()=>order(1)],
          [1740,$('#order'),()=>order(2)]]}
      ]
    };
  };

  if(!window.IntersectionObserver){all('.demo').forEach(el=>el.classList.add('engaged'));speak();return}
  const watcher=new IntersectionObserver(entries=>{
    for(const entry of entries){
      entry.target.classList.toggle('engaged',entry.isIntersecting);
      if(entry.target===phone)speak();
    }
  },{threshold:.18});
  all('.demo').forEach(el=>watcher.observe(el));
})();
