// Draw a set of design cursors over the actual page. Only the overlay is a
// canvas, so every link and control stays usable while a tour is playing.
(() => {
  'use strict';
  const motion = window.portfolioMotion;
  const options = new URLSearchParams(location.search);
  const launch = document.querySelector('.tour-button');
  const tools = document.querySelector('#tour-tools');
  const speedBtn = document.querySelector('#tour-speed');
  const audioBtn = document.querySelector('#tour-audio');
  const endBtn = document.querySelector('#tour-end');
  const progress = tools.querySelector('progress');
  const counter = document.querySelector('#build-count');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.id = 'builders';
  canvas.setAttribute('aria-hidden','true');
  launch.hidden = false;

  const pauseBtn = document.querySelector('#tour-pause');
  const arrow = document.querySelector('.sketch path');
  const lettering = document.querySelector('.lettering');
  const place = document.querySelector('.location');
  const cursor = new Path2D('M0 0 L6.3 22.5 Q6.8 24 7.8 22.5 L12.3 13.3 L22 9.6 Q23.7 8.9 22 8.1 Z');
  const clamp = n => Math.min(1, Math.max(0, n));
  const ease = x => x * x * (3 - 2 * x);
  const mix = (a,b,t) => a + (b-a) * t;
  let scene, raf, resizeTimer, speed = 1;

  // The tour clock never waits for playback permission or a network request.
  const score = document.getElementById('after-hours');
  let muted = false, needsGesture = false, request = 0;
  try { muted = localStorage.getItem('gj-score-muted') === '1'; } catch {}
  function showSound() {
    const enabled = !muted && !needsGesture;
    audioBtn.setAttribute('aria-pressed',String(enabled));
    audioBtn.textContent = enabled ? 'Sound on' : 'Sound off';
    audioBtn.title = enabled ? 'Mute After Hours' : 'Play After Hours';
    audioBtn.setAttribute('aria-label',audioBtn.title);
  }
  function syncMusic(gesture=false) {
    if (gesture) needsGesture = false;
    const id=++request;
    if (!scene || scene.paused || scene.browsing || document.hidden || muted || needsGesture) {
      score.pause();
      showSound();
      return;
    }
    showSound();
    const attempt=score.play();
    attempt?.catch(err=>{
      if (id!==request || err.name==='AbortError') return;
      needsGesture=true;
      showSound();
    });
  }
  score.addEventListener('error',()=>{
    audioBtn.textContent='No audio';
    audioBtn.disabled=true;
    audioBtn.title='Track unavailable';
  });
  audioBtn.onclick=()=>{
    muted = !muted && !needsGesture;
    try { localStorage.setItem('gj-score-muted',muted?'1':'0'); } catch {}
    syncMusic(true);
  };
  // A first click on the background can unlock music. Preserve navigation,
  // controls, touch scrolling and keyboard shortcuts.
  document.addEventListener('click',e=>{
    if (!scene || muted || !needsGesture || e.target.closest('button,a,input,textarea,select')) return;
    syncMusic(true);
  },true);
  window.addEventListener('pagehide',()=>{++request;score.pause()});
  window.addEventListener('pageshow',()=>{if(scene)syncMusic()});
  speedBtn.onclick = () => {
    speed = speed === 1 ? 2 : speed === 2 ? .5 : 1;
    speedBtn.textContent = speed + '×';
  };
  function unmask(){
    action.style.removeProperty('rotate');
    place.style.removeProperty('opacity');
    arrow.style.removeProperty('stroke-dasharray');
    lettering.style.removeProperty('stroke-dasharray');
    scene.items.forEach(({el}) => {
      el.style.removeProperty('opacity');
      el.style.removeProperty('clip-path');
    });
  }
  function stop(event,keepMusic=false) {
    if(!scene)return;
    clearTimeout(resizeTimer);
    clearTimeout(resumeTimer);
    cancelAnimationFrame(raf);
    document.documentElement.classList.remove('playing');
    delete tools.dataset.browsing;
    canvas.hidden=false;
    unmask();
    document.documentElement.style.removeProperty('overflow-anchor');
    // A visitor can take over the example at the exact step on screen.
    const activeDemo=event?.target?.closest?.('.demo')?.closest('.case')?.id;
    scene.examples?.restore(activeDemo);
    canvas.remove();
    tools.hidden = true;
    scene = null;
    launch.querySelector('use').setAttribute('href','#play');
    launch.lastChild.textContent='Replay tour';
    setPaused(false);
    if(!keepMusic){
      syncMusic();
      if(score.readyState) score.currentTime=0;
    }
  }

  // Each cursor keeps its own path through the page. A job is attached to a real
  // corner, text edge or arc. Between jobs the cursor follows a curved path.
  // Each worker uses a different tool, but returns to an arrow when travelling.
  const pen=new Path2D('M0 0L5 19 14 22 22 14 19 5Z M14 22L17 25 25 17 22 14Z');
  const typeTool=new Path2D('M-6 -11H-2L0 -9 2 -11H6V-8H3L2 -7V7L3 8H6V11H2L0 9 -2 11H-6V8H-3L-2 7V-7L-3 -8H-6Z');
  let mouse=null;
  window.addEventListener('pointermove',e=>{
    mouse=e.pointerType==='mouse'?{x:e.clientX,y:e.clientY}:null;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',()=>mouse=null);
  const action=document.querySelector('.actions .primary');
  function rightButton(s){
    // One cursor sets the button down at an angle. A second catches the
    // corner and levels it against the row of icons.
    if(!s.button || s.fadeIn!=null || s.elapsed<2100 || s.elapsed>3860){
      if(s.adjusting){action.style.removeProperty('rotate');s.adjusting=false}
      return;
    }
    const t=s.elapsed,b=s.button;
    const a=clamp((t-2620)/405),back=clamp((t-3120)/390);
    const angle=7*ease(a)*(1-ease(back))-1.35*Math.sin(Math.PI*clamp((t-3470)/260));
    action.style.rotate=angle+'deg';s.adjusting=true;
    const blend=ease(clamp((t-2380)/385))*(1-ease(clamp((t-3510)/330)));
    const rad=angle*Math.PI/180;
    if(blend>0){
      ctx.save();ctx.translate(b.x,b.y);ctx.globalAlpha=blend*.65;
      ctx.strokeStyle='#ccc';ctx.setLineDash([2,5]);ctx.beginPath();
      ctx.moveTo(-b.w*.56,0);ctx.lineTo(b.w*.68,0);ctx.stroke();ctx.setLineDash([]);
      ctx.rotate(rad);
      ctx.beginPath();ctx.arc(b.w/2,0,3,0,Math.PI*2);
      ctx.fillStyle='#eee';ctx.fill();ctx.restore();
    }
    return {blend,angle:rad,b};
  }
  const shades=['#fff','#858585','#cecece','#383838','#f9f9f9'];
  const pick=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
  function reveal(r,t){
    return r.kind==='.wordmark' ? ease(clamp(t)) : 1-Math.pow(1-clamp(t),2.2);
  }
  function point(r,role,t){
    const a=r.arc;
    const dy=r.film ? (r.el._filmOffset||0):0;
    if(a){
      const angle=-Math.PI/2+(role===1?-1:1)*Math.PI*ease(clamp(t*1.1));
      return {x:a.x+a.rx*Math.cos(angle), y:a.y+dy+a.ry*Math.sin(angle)};
    }
    const x=r.x+r.w*reveal(r,t);
    if(role===2)return {x:r.x,y:r.y+dy+r.h*ease(t)};
    if(r.kind==='card')return {x,y:r.y+r.h/2};
    return {x,y:r.y+dy+(role===0?r.h:0)};
  }

  function createTracks(items,width,height,finish){
    const small=width<801, count=small?3:5;
    const tracks=Array.from({length:count},(_,id)=>({
      id,events:[],trail:[],
      origin:{x:width*[.23,.07,.81,.59,.94][id],y:height*[.44,.16,.48,.23,.38][id]},
      rest:{x:width*(.08+.84*id/(count-1)),y:height*(id%2?.64:.76)}
    }));
    const add=(id,r,role)=>{
      const queue=tracks[id].events;
      const prev=queue.at(-1);
      const start=r.start;
      if(prev && prev.end>start-140)prev.end=Math.max(prev.start,start-140);
      queue.push({r,role,start,end:start+r.duration});
    };
    let card=0;
    for(const r of [...items].sort((a,b)=>a.start-b.start)){
      const el=r.el;
      if(r.hero){
        if(r.kind==='.wordmark'){add(0,r,0);add(1,r,1)}
        if(r.kind==='.portrait'){add(2,r,0);add(small?0:3,r,1)}
        if(r.kind==='.greeting'||r.kind==='h1')add(small?1:4,r,0);
        if(r.kind==='.statement')add(0,r,0);
        if(r.kind==='.actions')add(small?2:4,r,0);
        if(r.kind==='card')add((card++ +1)%count,r,0);
        continue;
      }
      if(r.arc && el.matches('li')){
        const i=[...el.parentElement.children].indexOf(el);
        if(small){add(i%3,r,0);add((i+1)%3,r,1)}
        else {add(i*2,r,0); if(i!==1)add(i===0?1:3,r,1)}
      }else if(el.matches('.demo,.case-copy')){
        const right=!small && r.x>width*.4;
        add(right?3:0,r,0);
        add(right?4:1,r,1);
        if(!r.arc)add(2,r,2);
      }else if(el.matches('.coding-header .profiles')){
        add(count-1,r,0);
      }else if(r.kind==='card'){
        add(card++ % count,r,0);
      }else{
        const heading=el.matches('h2');
        add(heading?1:0,r,0);
        if(!heading||r.w>width*.54)add(heading?2:count-1,r,1);
      }
    }
    // Fit interstitial flight paths into the visible area even on long phones.
    for(const lane of tracks){
      lane.events=lane.events.filter(e=>e.end>e.start+50);
      lane.end=finish-200+lane.id*24;
    }
    return tracks;
  }

  function destination(lane,s,offset){
    const time=s.time;
    const future=lane.events.findIndex(job=>job.end>=time);
    const next=lane.events[future];
    const last=lane.events[future===-1?lane.events.length-1:future-1];
    if(next&&time>=next.start){
      const p=point(next.r,next.role,clamp((time-next.start)/next.r.duration));
      return {x:p.x,y:p.y-offset,pressed:time-next.start};
    }
    const start=last?.end||0, end=next?.start||lane.end;
    const raw=clamp((time-start)/Math.max(1,end-start));
    const a=last?point(last.r,last.role,(last.end-last.start)/last.r.duration):{...lane.origin};
    const b=next?point(next.r,next.role,0):{...lane.rest};
    if(last)a.y-=offset;
    if(next)b.y-=offset;
    // Long hand-offs hover in the margins, then approach the next element.
    const gap=end-start;
    const drift=lane.id%2===0?1:-1;
    const edge=lane.id%2===0?.947:.053;
    const bend=Math.min(85,s.width*.09,Math.hypot(b.x-a.x,b.y-a.y)*.20);
    let pos;
    if(gap>930){
      const safe={
        x:s.width*(lane.id===2?.51:edge)+Math.sin(time*.002+lane.id)*12,
        y:s.height*([.48,.41,.73,.68,.25][lane.id])+Math.cos(time*.003+lane.id)*13
      };
      if(last?.r.hero && s.width>960){
        safe.x=s.width*[.34,.976,.67,.905,.026][lane.id];
        safe.y=s.height*[.76,.46,.85,.92,.67][lane.id];
      }
      pos=raw<.5?pick(a,safe,ease(raw*2)):pick(safe,b,ease(raw*2-1));
    }else{
      pos=pick(a,b,ease(raw));
    }
    const arc=bend*Math.sin(Math.PI*raw)*drift;
    pos.x+=arc*.42;
    pos.y-=arc;
    return pos;
  }

  function paintCursors(s,offset){
    const compact=s.tracks.length===3;
    const gap=compact?36:52, placed=[];
    const inset=compact?21:28;
    const portrait=s.portrait;
    const level=rightButton(s);
    const remaining=s.finish-s.time;
    const joint=mouse||s.logo;
    if(remaining<510){
      const k=clamp((510-remaining)/510);
      ctx.save();ctx.globalAlpha=(1-k)*.85;ctx.lineWidth=1.35;ctx.strokeStyle='#eee';
      ctx.beginPath();ctx.arc(joint.x,joint.y,5+38*k,0,2*Math.PI);ctx.stroke();ctx.restore();
    }
    // Leave the portrait clear when moving between the headline and the cards.
    const aroundPhoto=p=>{
      if(!portrait||offset>portrait.y+portrait.ry||s.time<680)return;
      const dx=p.x-portrait.x,dy=p.y-(portrait.y-offset);
      const d=Math.hypot(dx,dy);
      const boundary=portrait.rx-1;
      if(d<boundary && d>0){
        p.x=portrait.x+dx*boundary/d;
        p.y=portrait.y-offset+dy*boundary/d;
      }
    };
    const keep=p=>{
      aroundPhoto(p);
      p.x=Math.max(inset,Math.min(s.width-inset,p.x));
      p.y=Math.max(Math.min(88,s.height*.2),Math.min(s.height-inset,p.y));
      if(p.y>s.height-98 && Math.abs(p.x-s.width/2)<(compact?184:267))p.y=s.height-98;
    };
    for(const lane of s.tracks){
      const i=lane.id, p=destination(lane,s,offset);
      keep(p);
      if(s.demo){
        const g=lane.guide;
        const pos=pick(p,g.target,g.strength);
        p.x=pos.x;p.y=pos.y;p.pressed=g.pressed;
        if(i)keep(p);
      }
      for(let pass=0;pass<2;pass++){
        for(const other of placed){
          const dx=p.x-other.x,dy=p.y-other.y,d=Math.hypot(dx,dy);
          if(d>=gap)continue;
          const angle=d<2?(i+1)*2.4:Math.atan2(dy,dx);
          p.x+=(gap-d)*Math.cos(angle); p.y+=(gap-d)*Math.sin(angle);
          keep(p);
          if(Math.hypot(p.x-other.x,p.y-other.y)<gap*.65){
            p.y+=p.y>s.height/2?-gap:gap; keep(p);
          }
        }
      }
      if(level && (i===0||i===1)){
        const {b,blend,angle}=level,side=i===0?-1:1;
        const grip=side*b.w*.5;
        p.x=mix(p.x,b.x+grip*Math.cos(angle),blend);
        p.y=mix(p.y,b.y+grip*Math.sin(angle),blend);
        const age=s.elapsed-(i===0?2700:3120);
        p.pressed=age>=0?age:999;
      }
      if(remaining<1450){
        // Separate curved approaches collapse into one point.
        if(!lane.depart)lane.depart={...p};
        const k=ease(clamp((1450-remaining-i*43)/820));
        const bend=Math.sin(Math.PI*k)*Math.min(s.width*.10,112);
        const a=i*2*Math.PI/s.tracks.length+k*1.4;
        p.x=mix(lane.depart.x,joint.x,k)+Math.cos(a)*bend;
        p.y=mix(lane.depart.y,joint.y,k)+Math.sin(a)*bend;
        p.pressed=999;
      }
      placed.push(p);
      const log=lane.trail;
      const prev=log.at(-1);
      const hop=prev?Math.hypot(p.x-prev.x,p.y-prev.y):0;
      if(hop>160)log.length=0;
      log.push({...p,time:s.elapsed});
      while(log.length>1 && log[0].time<s.elapsed-165)log.shift();
      ctx.save();
      const fade=clamp((s.finish-s.time)/400)*clamp((s.elapsed-(s.fadeIn||0))/190);
      let dist=0;
      for(let j=log.length-1;j>0;j--){
        const a=log[j],b=log[j-1];
        dist+=Math.hypot(b.x-a.x,b.y-a.y);
        if(dist>100)break;
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
        ctx.strokeStyle='#fff'; ctx.lineWidth=1.55;
        ctx.globalAlpha=fade*.52*(1-dist/100)*(j/log.length);ctx.stroke();
      }
      if(p.pressed<340){
        const t=p.pressed/340;
        ctx.globalAlpha=.74*(1-t)*fade;
        ctx.strokeStyle='#fff';ctx.lineWidth=1.4;
        ctx.beginPath();ctx.arc(p.x,p.y,3+21*ease(t),0,Math.PI*2);ctx.stroke();
      }
      ctx.globalAlpha=fade;
      ctx.translate(p.x,p.y);
      const swing=.12*Math.sin(s.time*.004+i*1.2);
      if(p.y>=s.height-34)ctx.scale(1,-1);
      const drawing=!s.demo && s.time>390&&s.time<1790 && i===2;
      const typing=i===1 && s.time>320&&s.time<1880;
      const tool=typing?typeTool:drawing?pen:cursor;
      ctx.rotate(typing?0:drawing?.05+swing:([.06,-.12,-.31,.19,-.19][i]+swing)*clamp((remaining-470)/490));
      const size=(compact?.87:1.09)*(p.pressed<150?.88:1);
      ctx.scale(size,size);
      ctx.fillStyle=remaining<490?'white':shades[i];ctx.lineJoin='round';
      ctx.shadowColor='#000b';ctx.shadowBlur=4;ctx.shadowOffsetY=2;
      ctx.strokeStyle='#0c0c0c';ctx.lineWidth=3.5;ctx.stroke(tool);
      ctx.shadowColor='transparent';
      ctx.fill(tool);
      ctx.lineWidth=1.4;ctx.strokeStyle='#fff';ctx.stroke(tool);
      if(drawing){
        ctx.strokeStyle='#111';ctx.beginPath();ctx.moveTo(2,2);ctx.lineTo(10,10);ctx.stroke();
        ctx.beginPath();ctx.arc(10,10,2,0,2*Math.PI);ctx.fillStyle='#111';ctx.fill();
      }
      ctx.restore();
    }
  }
  function selection(x,y,w,h,round) {
    ctx.strokeStyle='#bbb';
    ctx.lineWidth=1;
    ctx.beginPath();
    if (round && ctx.roundRect) ctx.roundRect(x+.5,y+.5,w,h,h*.5);
    else ctx.rect(x+.5,y+.5,w,h);
    ctx.stroke();
    ctx.fillStyle='#fff';
    const handles=round ? [[x,y+h/2],[x+w,y+h/2],[x+w/2,y],[x+w/2,y+h]]
                        : [[x,y],[x+w,y],[x,y+h],[x+w,y+h]];
    for(const [cx,cy] of handles){
      ctx.beginPath();
      ctx.arc(cx,cy,2.75,0,Math.PI*2);
      ctx.fill();
    }
  }
  function setPaused(value) {
    if (scene) { scene.paused = value; syncMusic(!value); }
    motion.freeze(value && !scene?.browsing);
    const label = value ? 'Resume build' : 'Pause build';
    pauseBtn.setAttribute('aria-label',label);
    pauseBtn.title = label;
    pauseBtn.querySelector('path').setAttribute('d',value?'M7 4 19 12 7 20Z':'M8 5v14m8-14v14');
  }
  pauseBtn.onclick = () => {
    if(!scene) return;
    if(scene.browsing){
      setPaused(!scene.paused);
      if(scene.paused)countdown();
      else continueHere();
      return;
    }
    setPaused(!scene.paused);
    cancelAnimationFrame(raf);
    if(!scene.paused){
      scene.last=performance.now();
      raf=requestAnimationFrame(paint);
      reflow();
    }
  };

  // Assign the hero its own beats. The rest of the tour follows actual layout
  // coordinates, so switching stacks or filtering skills never leaves a blank area.
  function begin(resume=null) {
    stop(null,!!resume);
    motion.enableForVisit();
    const width=innerWidth, height=innerHeight;
    if(!resume?.atScroll)window.scrollTo({top:0,behavior:'instant'});
    document.documentElement.style.overflowAnchor='none';
    document.documentElement.classList.add('playing');
    const examples=window.startDemoTour?.();
    window.cinematicScroll?.reset();
    const maxScroll=Math.max(0,document.documentElement.scrollHeight-height);
    const pixelsPerMs=Math.min(Math.max(height*.39,265),415)/1000;
    const hold=3950;
    const small=width<801;
    const beats = small?[
      ['.wordmark',240,910],['.portrait',680,1160],['.greeting',1260,480],
      ['h1',1860,680],['.statement',2060,780],['.actions',2140,840]
    ]:[
      ['.wordmark',300,1120],['.portrait',445,1360],['.greeting',375,580],
      ['h1',1140,610],['.statement',1630,810],['.actions',1990,650]
    ];
    let nextCard=0;
    const items=[...document.querySelectorAll('[data-draw]')].map(el=>{
      const {x,y,width:w,height:h}=el.getBoundingClientRect();
      const cue=beats.find(([selector])=>el.matches(selector));
      const kind=cue?.[0] || (el.matches('.project-link')?'card':'panel');
      const ring=el.matches('.portrait')?el:el.querySelector('.disc,.medal');
      let arc;
      if(ring){
        const box=ring.getBoundingClientRect();
        const oval=ring.matches('.disc');
        arc={x:box.x+box.width/2,y:box.y+box.height/2+scrollY,
          rx:box.width*(oval?.467:.5)+3,ry:box.height*(oval?.46:.5)+3};
      }
      const film=!!el.closest('#projects.cinema .case, #projects.cinema + #about');
      return {el,x,y:y+scrollY,w,h,kind,cue,arc,film};
    }).filter(r=>r.w && r.h)
      .sort((a,b)=>a.y-b.y || a.x-b.x);
    if(!items.length){
      document.documentElement.style.removeProperty('overflow-anchor');
      document.documentElement.classList.remove('playing');
      return;
    }
    let previous=0;
    items.forEach(r=>{
      r.hero=!!r.el.closest('.hero') && r.y < height-28 && (r.kind!=='card'||!small);
      if(r.hero){
        const timing=r.cue || ['card',1630+nextCard++*295,764];
        r.start=timing[1];
        r.duration=timing[2];
      }else{
        const lead=Math.min(.84*height, height-Math.min(215,r.h*.48)-50);
        r.start=Math.max(previous+75,hold+(r.y-lead)/pixelsPerMs);
        r.duration=r.h>175?1070:695;
        previous=r.start;
      }
      if(r.kind==='.portrait')place.style.opacity='0';
      if(!r.film)r.el.style.opacity='0';
    });
    const bounds=action.getBoundingClientRect();
    const logoBox=document.querySelector('.brand img').getBoundingClientRect();
    const logo={x:logoBox.left+logoBox.width/2,y:logoBox.top+logoBox.height/2};
    const button=bounds.bottom<height-81?{x:bounds.left+bounds.width/2,y:bounds.top+bounds.height/2,w:bounds.width}:null;
    const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||100;
    let extra=0;
    const stops=(examples?.stops||[]).map(stop=>{
      const section=document.getElementById(stop.id);
      const y=Math.max(section.getBoundingClientRect().top+scrollY-padding+(stop.id==='voxera'?44:0),
        stop.actions[0][1].getBoundingClientRect().bottom+scrollY-height+88);
      const at=hold+y/pixelsPerMs+extra;
      extra+=stop.duration;
      return {...stop,at,y,index:0};
    });
    window.cinematicScroll?.draw();
    const finish=Math.max(hold+maxScroll/pixelsPerMs,...items.map(r=>r.start+r.duration))+1830;
    const ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=width*ratio;
    canvas.height=height*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    document.body.append(canvas);
    tools.hidden=false;
    launch.querySelector('use').setAttribute('href','#stop-tour');
    launch.lastChild.textContent='Stop tour';
    progress.value=0;
    speed=1;
    speedBtn.textContent='1×';
    const tracks=createTracks(items,width,height,finish);
    const portrait=items.find(r=>r.kind==='.portrait')?.arc;
    scene={button,logo,scrollPosition:window.scrollY,items,tracks,portrait,finish,examples,stops,elapsed:0,total:finish+extra,width,height,maxScroll,pixelsPerMs,hold,time:0,last:performance.now(),done:-1};
    if(resume){
      speed=resume.speed;speedBtn.textContent=speed+'×';
      if(resume.atScroll){
        unmask();
        seek(scene);
      }else{
        scene.elapsed=resume.elapsed<hold?resume.elapsed:
          hold+(scene.total-hold)*((resume.elapsed-hold)/(resume.total-hold));
      }
    }
    syncMusic(!resume);
    counter.textContent='0 / '+items.length;
    raf=requestAnimationFrame(paint);
  }
  function traceArc(a,offset,t){
    const f=ease(clamp(t*1.1));
    for(const dir of [-1,1]){
      const angle=dir*Math.PI*f-Math.PI/2;
      ctx.beginPath();
      ctx.ellipse(a.x,a.y-offset,a.rx,a.ry,0,-Math.PI/2,angle,dir<0);
      ctx.strokeStyle='#dedede';ctx.lineWidth=1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(a.x+Math.cos(angle)*a.rx,a.y-offset+Math.sin(angle)*a.ry,3,0,Math.PI*2);
      ctx.fillStyle='#fff';ctx.fill();
    }
  }
  // Keep the scroll clock still while the lead cursor demonstrates a product.
  // Both clocks honour pause, resume and the speed control.
  function direct(s){
    s.time=s.elapsed;s.demo=null;
    for(const stop of s.stops){
      const t=s.elapsed-stop.at;
      if(t<0)break;
      s.time-=Math.min(t,stop.duration);
      while(stop.index<stop.actions.length && t>=stop.actions[stop.index][0]){
        stop.actions[stop.index++][2]();
      }
      if(t<stop.duration){
        s.demo={stop,t};
        break;
      }
    }
  }
  function guide(s){
    if(!s.demo)return;
    const {stop,t}=s.demo;
    const targets=stop.actions.map(([,el])=>{
      const r=el.getBoundingClientRect();
      return {x:r.right-Math.min(19,r.width*.26),y:r.bottom-13};
    });
    const last=stop.actions.length-1;
    const move=last?ease(clamp((t-stop.actions[last][0]+440)/395)):0;
    const point=pick(targets[0],targets[last],move);
    point.y-=Math.sin(move*Math.PI)*29;
    const strength=ease(clamp(t/445))*ease(clamp((stop.duration-t)/460));
    const pressed=t-(stop.actions[stop.index-1]?.[0]??-1000);
    const disc=document.querySelector('#'+stop.id+' .disc').getBoundingClientRect();
    for(const lane of s.tracks){
      const id=lane.id;
      let target=point;
      if(id){
        // Supporting cursors trace the oval and leave the example unobscured.
        const a=(id-1)*2*Math.PI/(s.tracks.length-1)-.7+t*.00084;
        target={x:disc.x+disc.width*(.5+.47*Math.cos(a)),
                y:disc.y+disc.height*(.5+.46*Math.sin(a))};
      }
      lane.guide={target,strength,pressed:id?1000:pressed};
    }
  }
  // Convert document distance back into tour time. Product demos add time
  // without adding scroll distance. Do not fire actions at skipped stops.
  const quietMs=3000;
  let resumeTimer,touching=false;
  function timeAt(s,y){
    let elapsed=s.hold+y/s.pixelsPerMs;
    for(const stop of s.stops)if(y>stop.y+1)elapsed+=stop.duration;
    return elapsed;
  }
  function seek(s){
    const y=Math.max(0,Math.min(s.maxScroll,window.scrollY));
    s.elapsed=timeAt(s,y);
    s.scrollPosition=window.scrollY;
    s.time=s.hold+y/s.pixelsPerMs;
    s.last=performance.now();
    s.done=-1;
    s.demo=null;
    for(const stop of s.stops){
      if(y>stop.y+1)stop.index=stop.actions.length;
      else{
        if(stop.index)stop.reset();
        stop.index=0;
      }
    }
    for(const item of s.items){
      // Anything already on screen stays fully readable during handoff.
      item.shown=item.y<y+innerHeight || item.start<=s.time;
      item.finished=item.shown;
      if(!item.film&&!item.shown)item.el.style.opacity='0';
    }
    for(const lane of s.tracks){lane.trail.length=0;lane.depart=null}
    s.fadeIn=s.elapsed;
    progress.value=s.elapsed/s.total;
  }
  function continueHere(){
    const s=scene;
    if(!s?.browsing||s.paused||document.hidden||touching)return;
    clearTimeout(resumeTimer);
    if(innerWidth!==s.width||Math.abs(innerHeight-s.height)>8){
      begin({atScroll:true,speed});
      return;
    }
    s.browsing=false;
    syncMusic();
    delete tools.dataset.browsing;
    document.documentElement.classList.add('playing');
    seek(s);
    window.cinematicScroll?.resume();
    ctx.clearRect(0,0,s.width,s.height);
    canvas.hidden=false;
    raf=requestAnimationFrame(paint);
  }
  function countdown(){
    clearTimeout(resumeTimer);
    if(!scene?.browsing)return;
    const s=scene;
    progress.value=clamp(timeAt(s,scrollY)/s.total);
    const deadline=performance.now()+quietMs;
    function tick(){
      if(scene!==s||!s.browsing)return;
      if(s.paused||document.hidden||touching){
        counter.textContent=s.paused?'Paused':'Scroll';
        return;
      }
      const left=deadline-performance.now();
      if(left<=0){continueHere();return}
      counter.textContent='Auto '+Math.ceil(left/1000)+'s';
      resumeTimer=setTimeout(tick,Math.min(left,1000));
    }
    tick();
  }
  function browse(){
    if(!scene)return;
    if(!scene.browsing){
      scene.browsing=true;
      syncMusic();
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('playing');
      canvas.hidden=true;
      tools.dataset.browsing='';
      unmask();
      if(scene.paused)motion.freeze(false);
      window.cinematicScroll?.schedule();
    }
    countdown();
  }
  // Some mobile browsers restore the old offset after the first paint.
  // Ignore that restoration only during the stationary intro on reload.
  // Any physical gesture hands control back before its first scroll event.
  let restoring = performance.getEntriesByType('navigation')[0]?.type==='reload';
  if(restoring){
    const startup = new AbortController();
    function releaseStart(){
      restoring=false;
      startup.abort();
    }
    for(const type of ['pointerdown','wheel','touchstart','keydown','hashchange','stoptour','playintro']){
      window.addEventListener(type,releaseStart,{capture:true,passive:true,signal:startup.signal});
    }
    window.addEventListener('pageshow',()=>setTimeout(releaseStart,1800),{once:true});
  }
  function userScrolled(){
    if(!scene || Math.abs(window.scrollY-scene.scrollPosition)<=1)return false;
    if(restoring && scene.elapsed<scene.hold && !scene.browsing && scene.scrollPosition===0){
      window.scrollTo({top:0,behavior:'instant'});
      return false;
    }
    return true;
  }
  window.addEventListener('scroll',()=>{
    if(scene?.browsing||userScrolled())browse();
  },{passive:true});
  function paint(now) {
    if(!scene||scene.paused||scene.browsing)return;
    if(userScrolled()){browse();return}
    const s=scene;
    s.elapsed+=Math.min(130,Math.max(0,now-s.last))*speed;
    direct(s);
    if(s.elapsed>990&&s.elapsed<2060)window.magneticReveal?.((s.elapsed-990)/1070);
    if(s.elapsed>1830&&s.elapsed<2650)window.photoReveal?.((s.elapsed-1830)/820);
    s.last=now;
    if(s.time>=s.finish){stop();return}
    if(s.time>=s.hold){
      const target=Math.min(s.maxScroll,(s.time-s.hold)*s.pixelsPerMs);
      // Leave native scrolling alone while a project demonstration is holding.
      if(Math.abs(target-window.scrollY)>.5){
        window.scrollTo({top:target,behavior:'instant'});
        s.scrollPosition=window.scrollY;
      }
    }
    window.cinematicScroll?.draw();
    ctx.clearRect(0,0,s.width,s.height);
    const offset=window.scrollY;
    let done=0;
    for(const [i,r] of s.items.entries()){
      if(r.shown){done++;continue}
      const t=(s.time-r.start)/r.duration;
      if(r.film){
        if(t>=1){done++;if(!r.finished){r.finished=true}}
        continue;
      }
      const ring=r.kind==='.portrait';
      const word=r.kind==='.wordmark';
      if(t>=1){
        done++;
        if(!r.finished){
          r.finished=true;
          r.el.style.removeProperty('opacity');
          r.el.style.removeProperty('clip-path');
          if(ring)place.style.removeProperty('opacity');
          if(word)lettering.style.removeProperty('stroke-dasharray');
          if(r.kind==='.greeting')arrow.style.removeProperty('stroke-dasharray');
        }
      }
      if(t<0||t>1.23)continue;
      const y=r.y-offset;
      const f=reveal(r,t);
      const w=Math.round(r.w*f);
      const h=r.h;
      ctx.globalAlpha=Math.min(1,clamp((1.23-t)/.23));
      if(t>=0&&t<1){
        r.el.style.opacity=String(.19+.81*clamp(t*2.35));
        if(ring){
          // Only the reveal mask moves. The photograph keeps its original geometry.
          r.el.style.clipPath=t<.85?'circle('+((.1+.9*ease(clamp(t/.85)))*51)+'% at 50% 50%)':'none';
          place.style.opacity=String(clamp((t-.85)/.15));
        }else if(r.arc){
          r.el.style.clipPath='ellipse('+(f*78)+'% '+(f*86)+'% at 50% 50%)';
        }else{
          r.el.style.clipPath='inset(-12px '+((1-f)*100)+'% -12px -12px)';
        }
        if(word)lettering.style.strokeDasharray=(28+1550*f)+' 1600';
        if(r.kind==='.greeting')arrow.style.strokeDasharray=(130*clamp((t-.3)*1.5))+' 140';
      }
      if(y>s.height+100||y+r.h< -100)continue;
      if(r.arc){
        traceArc(r.arc,offset,t);
      }else if(w>=3 && h>=3){
        if(r.kind==='card'||r.el.matches('.switch,.actions,.profiles')||word||r.kind==='h1'){
          selection(r.x,y,w,h,!word && r.kind!=='h1');
        }else{
          // Use a single moving guide for text to avoid enclosing paragraphs in boxes.
          ctx.save();
          ctx.lineWidth=1;ctx.strokeStyle='#bfbfbf';ctx.fillStyle='#eee';
          ctx.setLineDash([2,4]);
          ctx.beginPath();ctx.moveTo(r.x+w,y);ctx.lineTo(r.x+w,y+h);ctx.stroke();
          for(const dy of [0,h])ctx.fillRect(r.x+w-2,y+dy-2,4,4);
          ctx.restore();
        }
      }
    }
    ctx.globalAlpha=1;
    guide(s);
    paintCursors(s,offset);
    if(done!==s.done){ counter.textContent=done+' / '+s.items.length;s.done=done }
    progress.value=s.elapsed/s.total;
    raf=requestAnimationFrame(paint);
  }
  launch.onclick = () => {if(scene)stop();else begin()};
  endBtn.onclick = stop;
  window.addEventListener('stoptour',stop);
  window.addEventListener('playintro',()=>begin());
  window.addEventListener('hashchange', stop);
  function reflow(){
    if(scene?.browsing){countdown();return}
    if(!scene||scene.paused||document.hidden)return;
    if(Math.abs(innerWidth-scene.width)>8 || Math.abs(innerHeight-scene.height)>145){
      begin({elapsed:scene.elapsed,total:scene.total,speed});
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)touching=false;
    if(scene)syncMusic();
    if(scene?.browsing){countdown();return}
    if(!scene||scene.paused)return;
    cancelAnimationFrame(raf);
    motion.freeze(document.hidden);
    if(!document.hidden){
      scene.last=performance.now();
      raf=requestAnimationFrame(paint);
      reflow();
    }
  });
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(reflow,145);
  });
  function intentional(event){
    if(event.type==='keydown'){
      if(event.ctrlKey||event.metaKey||event.altKey)return false;
      if(!['Escape','Tab','ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Enter'].includes(event.key))return false;
      if(event.key==='Escape'||event.key==='Tab')return true;
    }
    if(event.type==='wheel')return !event.ctrlKey&&Math.abs(event.deltaY)>0;
    return !tools.contains(event.target) && !launch.contains(event.target) && !event.target.closest?.('#motion-toggle');
  }
  const inputs=['pointerdown','touchstart','wheel','keydown'];
  for(const type of inputs)window.addEventListener(type,e=>{
    if(!scene||!intentional(e))return;
    if(type==='pointerdown' && e.pointerType==='mouse' && needsGesture && !muted &&
       e.clientX<document.documentElement.clientWidth && !e.target.closest('button,a,input,textarea,select')) return;
    if(type==='touchstart'||e.pointerType==='touch'){
      touching=true;
      browse();
    }else if(type==='wheel'||(type==='keydown'&&
        ['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(e.key)&&
        !e.target.closest?.('button,input,textarea,select'))){
      browse();
    }else if(type==='pointerdown' && e.clientX>=document.documentElement.clientWidth){
      browse();
    }else stop(e);
  },{passive:true});
  function endTouch(e){
    if(!touching||e.touches.length)return;
    touching=false;countdown();
  }
  window.addEventListener('touchend',endTouch,{passive:true});
  window.addEventListener('touchcancel',endTouch,{passive:true});
  // A swipe may start on a button. Only an actual tap selects it.
  document.addEventListener('click',e=>{
    if(scene && intentional(e) && e.target.closest('button,a'))stop(e);
  },true);
  // Start at first visible paint. A delayed font or photograph must never veto playback.
  const ready=()=>document.documentElement.classList.remove('intro-pending');
  const requested=options.get('swarm');
  const allowed=()=>!location.hash || location.hash==='#home';
  if(!allowed() || document.documentElement.dataset.autoplay!=='on'){
    ready();
    return;
  }
  // A reload can restore a previous tour's scroll position before the first frame.
  const historyVisit=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
  const waiting=new AbortController();
  const release=()=>{waiting.abort();ready()};
  for(const type of [...inputs,'hashchange','playintro','stoptour']){
    window.addEventListener(type,e=>{if(!inputs.includes(type)||intentional(e))release()},{signal:waiting.signal,passive:true});
  }
  function start(){
    if(waiting.signal.aborted||document.hidden)return;
    requestAnimationFrame(()=>{
      if(waiting.signal.aborted||document.hidden)return;
      release();
      if(allowed() && !scene && (!historyVisit||scrollY<5||requested==='tour') && (motion.running()||requested==='tour')){
        begin();
      }
    });
  }
  Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,420))]).then(()=>{
    if(waiting.signal.aborted)return;
    document.addEventListener('visibilitychange',start,{signal:waiting.signal});
    start();
  });
})();
