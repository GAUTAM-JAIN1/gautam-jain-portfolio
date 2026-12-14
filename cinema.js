// One scroll position drives the drawings in both directions. The overlay is
// decorative. All controls, the text and the project URLs stay in the HTML.
(() => {
  'use strict';
  const main=document.querySelector('#projects');
  const about=document.getElementById('about');
  const root=document.documentElement;
  const layer=document.createElement('canvas');
  const c=layer.getContext('2d');
  if(!c || !window.drawVoice)return;
  layer.setAttribute('aria-hidden','true');
  layer.className='film-layer';
  layer.hidden=true;
  main.append(layer);
  const cases=[...main.querySelectorAll('.case')].map(el=>({
    el,copy:el.querySelector('.case-copy'),demo:el.querySelector('.demo'),
    disc:el.querySelector('.disc'),action:el.querySelector('.demo > :last-child')
  }));
  const [voice,medical,diner]=cases;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const ramp=(a,b,x)=>clamp((x-a)/(b-a));
  function ease(a,b,x){const p=ramp(a,b,x);return p*p*(3-2*p)}
  const between=(x,a,b,d,e)=>ease(a,b,x)*(1-ease(d,e,x));
  const tau=Math.PI*2;
  const white='#efefef';
  let mobile,enabled=false,geometry,drawFrame=0,measureFrame=0;
  const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y+scrollY,w:r.width,h:r.height,cx:r.x+r.width/2,cy:r.y+scrollY+r.height/2}};
  const attr=(el,k,v)=>el.style.setProperty(k,v);
  function move(el,dy){
    el._filmOffset=dy;
    attr(el,'--film-y',dy.toFixed(2)+'px');
  }
  function reset(){
    layer.hidden=true;
    zone=-10;
    cancelSettle();
    medical.demo.classList.remove('scanning-in');
    for(const p of cases){
      clearCopy(p);
      for(const el of [p.demo,p.copy]){
        el._filmOffset=0;
        for(const key of ['--film-y','--action','--picture','--scan-y'])el.style.removeProperty(key);
        el.style.removeProperty('--film-opacity');
        el.style.removeProperty('pointer-events');
      }
    }
    for(const key of ['--title-in','--bio-y','--bio-ink'])about.style.removeProperty(key);
  }
  function measure(){
    cancelAnimationFrame(measureFrame);measureFrame=0;
    reset();
    enabled=root.dataset.motion==='on';
    main.classList.toggle('cinema',enabled);
    if(!enabled)return;
    mobile=innerWidth<=800;
    const rect=box(main),label=box(about.querySelector('h2 span')),end=box(about.querySelector('h2'));
    const top=parseFloat(getComputedStyle(root).scrollPaddingTop)||100;
    for(const p of cases){
      p.b=box(p.el);p.d=box(p.disc);p.txt=box(p.copy);
      // Keep the article's landing position identical for direct links.
      p.anchor=p.b.y-top;
      // On short screens first let the whole article pass the reader,
      // including the controls. Only then start the next transition.
      const action=box(p.action);
      const bottom=Math.max(action.y+action.h,p.txt.y+p.txt.h);
      p.depart=p.anchor+Math.max(0,bottom-p.anchor-innerHeight+88);
    }
    const px=Math.min(window.devicePixelRatio||1,2);
    const w=rect.w,h=Math.ceil(Math.max(...cases.map(p=>p.d.h))*1.55+124);
    if(layer.width!==Math.ceil(w*px)||layer.height!==Math.ceil(h*px)){
      layer.width=Math.ceil(w*px);layer.height=Math.ceil(h*px);
      layer.style.width=w+'px';layer.style.height=h+'px';
    }
    geometry={rect,label,end,top,w,h,px,finish:end.y-top};
    draw();
  }
  function scheduleMeasure(){
    if(!measureFrame)measureFrame=requestAnimationFrame(measure);
  }
  function fade(alpha,paint){
    if(alpha<.002)return;
    c.save();c.globalAlpha*=alpha;paint();c.restore();
  }
  function line(x1,y1,x2,y2,width,color=white){
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function circle(x,y,r,fill){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill();
  }
  function rect(x,y,w,h,r,fill,stroke){
    c.beginPath();
    if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=1;c.strokeStyle=stroke;c.stroke()}
  }
  function paper(h){
    const g=c.createLinearGradient(-65,-h/2,65,h/2);
    g.addColorStop(0,'#fff');g.addColorStop(.45,'#e0e0e0');g.addColorStop(1,'#969696');return g;
  }
  function beam(width,y,alpha){
    fade(alpha,()=>{
      c.shadowBlur=14;c.shadowColor='#fff9';
      line(-width/2,y,width/2,y,5,'#222c');
      line(-width/2,y,width/2,y,2.4,'#fff');
      for(const dir of [-1,1])circle(dir*width/2,y,3.2,'white');
    });
  }
  // A matching voice wave narrows to the width of the actual SVG scan head.
  function scanner(t,w,h){
    const collapse=ease(.04,.48,t);
    const scanScale=Math.min(w/260,h*.78/188);
    const reach=mix(w,208*scanScale,collapse);
    const pos=-48*scanScale*Math.sin(Math.PI*ease(.38,.93,t));
    fade(1-ease(.43,.52,t),()=>{
      c.save();c.translate(-reach/2,pos-h*.47);
      window.drawVoice(c,reach,h*.94,1-collapse);
      c.restore();
    });
    fade(between(t,.17,.39,.7,.86),()=>{
      for(const dir of [-1,1]){
        for(let j=0;j<24;j++){
          const x=dir*(8+j*6.2)*scanScale;
          const y=pos+Math.sin(j*.67+t*14)*18*(1-collapse);
          const opacity=.75*(1-j/28);
          circle(x,y,1.2,'rgba(255,255,255,'+opacity+')');
        }
      }
    });
    beam(reach,pos,ease(.32,.48,t)*(1-ease(.77,.95,t)));
    attr(medical.demo,'--scan-y',(pos/scanScale).toFixed(2)+'px');
  }

  // A graphic QR pattern, deliberately not a link. Each small square has a
  // repeatable orbit so scrolling back reassembles the same prescription.
  const modules=[];
  for(let y=0;y<19;y++)for(let x=0;x<19;x++){
    const a=x<6?x:x>12&&y<6?18-x:9;
    const b=y<6?y:y>12&&x<6?18-y:9;
    const k=Math.max(Math.abs(a-2),Math.abs(b-2));
    const seed=(x*3749+y*31+x*y*11)%103/103;
    if((a<6&&b<6)?k===0||k===2:seed<.47)
      modules.push({x:(x-9)*4.45,y:(y-9)*4.45,seed,angle:Math.atan2(y-9,x-9)});
  }
  function emblem(food){
    c.fillStyle='#1a1a1a';
    if(!food){
      rect(-3,-10,6,20,1.2,'#171717');rect(-10,-3,20,6,1.2,'#171717');
    }else{
      line(-11,6,11,6,2.3,'#151515');
      c.beginPath();c.arc(0,2,9,Math.PI,tau);c.fill();
      circle(0,-8,1.9,'#151515');
    }
  }
  function code(t,w,h){
    const u=ease(.20,.75,t),food=u>=.5;
    const scale=Math.min(h/240,w/345,1.56);
    const lift=Math.sin(Math.PI*u);
    const show=between(t,.025,.18,.8,.98);
    c.save();
    c.scale(scale,scale);
    const tilt=mix(-.13,.086,u);
    const squeeze=1-.76*lift;
    const zoom=.62+.38*show;
    c.scale(zoom,zoom);
    fade(show,()=>{
      // An easel opens out behind the code as it turns into a table marker.
      c.save();c.translate(0,6-9*lift);c.rotate(tilt);c.scale(squeeze,1);
      if(food){
        c.beginPath();c.moveTo(46,-78);c.lineTo(102,69);c.lineTo(53,78);c.closePath();
        c.fillStyle='#373737';c.fill();c.strokeStyle='#aaa';c.lineWidth=1;c.stroke();
        line(61,75,98,69,3,'#aaa');
      }
      rect(-65,-81,130,163,food?6:17,paper(164),'#fff');
      rect(-50,-51,100,100,5,'#fff');
      c.save();c.translate(0,-66);emblem(food);c.restore();
      if(food){
        c.fillStyle='#101010';c.font='bold 14px "DM Sans",sans-serif';
        c.textAlign='center';c.fillText('Table 4',0,70);
      }else{
        for(const [x,y] of [[-11,63],[10,56],[10,70]]){
          line(-11,63,x,y,2,'#202020');circle(x,y,3.5,'#222');
        }
      }
      c.restore();
    });
    // QR modules fly independently through a three-dimensional helical turn.
    fade(show,()=>{
      c.rotate(tilt);c.translate(0,5-9*lift);
      for(const m of modules){
        const phase=clamp((u-m.seed*.16)/.84);
        const e=Math.pow(Math.sin(phase*Math.PI),1.45);
        const a=m.angle+phase*(tau*.59)+m.seed*.7;
        const r=(55+110*m.seed)*e;
        const x=m.x*squeeze+Math.cos(a)*r;
        const y=m.y+Math.sin(a)*r*.47;
        const sz=4.28+e*(m.seed*5-2);
        const shade=Math.round(20+e*230);
        c.fillStyle='rgb('+shade+','+shade+','+shade+')';
        c.fillRect(x-sz/2,y-sz/2,sz,sz);
      }
    });
    fade(between(t,.32,.51,.58,.73)*.64,()=>{
      c.save();c.rotate(-.18);
      for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(0,0,125+i*13,37+i*8,i*.14,.2+i*1.6,2.8+i*1.6);
        c.strokeStyle='#eee';c.lineWidth=1;c.stroke();
      }
      c.restore();
    });
    c.restore();
  }

  function receiptText(){
    c.fillStyle='#151515';c.textAlign='center';
    c.font='bold 17px "DM Sans",sans-serif';c.fillText('DinePro',0,26);
    c.font='600 10px Mono,monospace';c.fillText('TABLE 4',0,43);
    c.save();c.setLineDash([3,3]);
    line(-64,54,64,54,1,'#555');line(-64,104,64,104,1,'#555');c.restore();
    c.textAlign='left';c.font='500 11px "DM Sans",sans-serif';
    c.fillText('Margherita',-64,74);c.fillText('Qty 1',-64,91);
    c.textAlign='right';c.fillText('₹350',64,74);
    c.font='bold 14px "DM Sans",sans-serif';c.fillText('₹350',64,126);
    c.textAlign='left';c.fillText('Total',-64,126);
    c.fillStyle='#2d2d2d';
    for(let j=0;j<39;j++){
      c.fillRect(-58+j*3,145,1+(j*j%5)*.38,18);
    }
  }
  function receipt(t,scale){
    c.save();
    c.scale(scale,scale);
    const unfold=ease(.09,.48,t);
    const spread=ease(.53,.86,t);
    const length=183*(.025+.975*unfold)*(1-.98*spread);
    const wide=1+.67*spread;
    const top=-length/2;
    const slot=between(t,.015,.135,.52,.68);
    fade(slot,()=>{
      rect(-94,top-9,188,19,9,'#252525','#666');
      rect(-85,top-3,170,8,4,'#020202');
    });
    // Paper advances out of the slot in folds. Each fold foreshortens
    // around its own crease before lying flat.
    fade(between(t,.08,.15,.76,.87),()=>{
      c.scale(wide,1);
      c.translate(0,top);
      const panel=46;
      let y=0;
      for(let i=0;i<4;i++){
        const amount=clamp((length-i*panel)/panel);
        if(amount===0)break;
        const bend=(1-amount)*(i%2?1:-1);
        c.save();c.translate(0,y);
        c.transform(1,0,.15*bend,.36+.64*amount,0,0);
        c.beginPath();c.rect(-77,-.4,154,panel*amount+.8);c.clip();
        c.fillStyle=i%2?'#dfdfdf':'#eaeaea';
        c.fillRect(-77,-1,154,48);
        c.save();c.translate(0,-i*panel);fade(1-ease(.56,.727,t),receiptText);c.restore();
        const shade=c.createLinearGradient(0,0,0,panel);
        shade.addColorStop(0,'rgba(0,0,0,'+(.06+.26*Math.abs(bend))+')');
        shade.addColorStop(.48,'#0000');shade.addColorStop(1,'#0000000b');
        c.fillStyle=shade;c.fillRect(-77,0,154,panel);
        c.restore();y+=panel;
      }
    });
    c.restore();
  }

  // Return a demo to normal without altering its selected tab or order state.
  function base(p){
    move(p.demo,0);move(p.copy,0);
    clearCopy(p);
    p.copy.style.removeProperty('--film-opacity');
    p.demo.style.removeProperty('--film-opacity');
    p.demo.style.removeProperty('pointer-events');
    attr(p.demo,'--picture',1);attr(p.demo,'--action',1);
  }
  function clearCopy(p){
    for(const el of p.copy.children){
      el.style.removeProperty('opacity');
      el.style.removeProperty('translate');
    }
    p.copy.style.removeProperty('pointer-events');
  }
  function changeCopy(p,dy,t,incoming){
    move(p.copy,dy);
    // Pass the title, paragraph and links on successive beats.
    let step=0;
    for(const el of p.copy.children){
      const cut=(incoming?[.386,.441,.534]:[.386,.441,.356])[step++];
      const alpha=incoming?ease(cut,cut+.125,t):1-ease(cut-.125,cut,t);
      el.style.opacity=alpha.toFixed(3);
      el.style.translate='0 '+((incoming?1:-1)*(1-alpha)*24).toFixed(2)+'px';
      if(step===3)p.copy.style.pointerEvents=alpha<.38?'none':'';
    }
  }
  function transitionPair(p,y,graphics,picture,action){
    move(p.demo,y-p.d.cy);
    attr(p.demo,'--film-opacity',graphics.toFixed(3));
    attr(p.demo,'--picture',picture.toFixed(3));
    attr(p.demo,'--action',action.toFixed(3));
    p.demo.style.pointerEvents=action*graphics<.32?'none':'';
  }
  function panel(x,y,paint){
    const {rect,w,h,px}=geometry;
    const top=y-h/2;
    layer.hidden=false;
    layer.style.transform='translate3d(0,'+(top-rect.y).toFixed(2)+'px,0)';
    c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,w,h);
    c.save();c.lineCap='round';c.lineJoin='round';
    c.translate(x-rect.x,h/2);
    paint();c.restore();
  }
  function projects(i,p,t){
    const a=cases[i],b=cases[i+1];
    const x=mix(a.d.cx,b.d.cx,p);
    const y=mix(a.d.cy,b.d.cy,p);
    const w=mix(a.d.w,b.d.w,p),h=mix(a.d.h,b.d.h,p);
    const switcher=ease(.41,.59,t);
    const textY=mix(a.txt.cy,b.txt.cy,p);
    changeCopy(a,textY-a.txt.cy,t,false);
    changeCopy(b,textY-b.txt.cy,t,true);
    transitionPair(a,y,1-switcher,1-ease(0,.17,t),1-ease(.07,.31,t));
    transitionPair(b,y,switcher,ease(i===0?.46:.82,i===0?.79:1,t),ease(.72,.95,t));
    medical.demo.classList.toggle('scanning-in',i===0 && t>0 && t<.96);
    if(t>0 && t<1)panel(x,y,()=>i===0?scanner(t,w,h):code(t,w,h));
    else layer.hidden=true;
  }

  function finale(p){
    const {label,end}=geometry;
    const t=ramp(.115,.905,p);
    const scale=Math.min(diner.d.h/226,diner.d.w/330,1.44);
    const reveal=ease(mobile?.665:.59,.81,t);
    const dock=ease(.36,.71,t);
    const lineStart=label.x+label.w+Math.max(20,Math.min(innerWidth*.03,48));
    const lineEnd=end.x+end.w;
    const centre=(lineStart+lineEnd)/2;
    const delta=p*(geometry.finish-diner.depart);
    const pin=diner.d.cy+delta;
    const y=mix(Math.min(pin,end.cy-142*scale),end.cy,dock);
    // Fit the folding receipt inside the available space beside the heading.
    const arrival=ease(.45,.675,t);
    const x=mix(diner.d.cx,centre,arrival);
    const foldScale=mix(scale,Math.min(scale,(lineEnd-lineStart-8)/269),arrival);
    move(diner.demo,y-diner.d.cy);
    const release=ease(.17,.70,t);
    const lift=Math.min(delta,release*(mobile?innerHeight*.42:innerHeight*.19));
    move(diner.copy,delta-lift);
    const fadeCopy=1-ease(.38,.62,t);
    attr(diner.copy,'--film-opacity',fadeCopy.toFixed(3));
    diner.copy.style.pointerEvents=fadeCopy<.48?'none':'';
    attr(diner.demo,'--picture',1-ease(.005,.21,t));
    attr(diner.demo,'--action',1-ease(.01,.16,t));
    attr(diner.demo,'--film-opacity',(1-ease(.18,.55,t)).toFixed(3));
    diner.demo.style.pointerEvents=t>.11?'none':'';
    attr(about,'--title-in',reveal);
    const ink=ease(.626,.826,t);
    attr(about,'--bio-ink',ink);
    attr(about,'--bio-y',((1-ink)*34)+'px');
    if(t===0||t===1)layer.hidden=true;
    else panel(x,y,()=>{
      receipt(t,foldScale);
      fade(between(t,.65,.805,.835,.985),()=>{
        const open=ease(.69,.86,t);
        const left=mix(-123*foldScale,lineStart-x,open);
        const right=mix(123*foldScale,lineEnd-x,open);
        const middle=(left+right)/2;
        line(left,0,right,0,1.4,'#bfbfbf');
        for(const pos of [left,right]){
          circle(pos,0,3,white);
          for(let i=1;i<8;i++){
            const dx=(middle-pos)*i/22;
            circle(pos+dx,Math.sin(i*4+t*9)*13*(1-open),1.2,'#ddd');
          }
        }
      });
    });
  }

  let zone=-1, idle, frame, lastT=0, resume, settling=false;
  let free=false, sampleY=scrollY, sampleTime=0, lastY=scrollY, lastTime=0;
  // Use plain document flow for a fling. Keep it through the inertial tail
  // and direction changes, so there is no snap back to a held frame at rest.
  function followScroll(y,now){
    const distance=Math.abs(y-lastY);
    const dt=now-lastTime;
    if(dt>100 || now-sampleTime>90){
      sampleY=lastY;
      sampleTime=dt>100?now:lastTime;
    }
    const rapid=distance>=72 || Math.abs(y-sampleY)>=68 ||
      (distance>=18 && dt>0 && dt<=60 && distance/dt>1.15);
    lastY=y;lastTime=now;
    if(y<voice.anchor-80 || y>geometry.finish+80){
      free=false;
      return;
    }
    if(rapid){
      if(!free)cancelSettle();
      free=true;
    }else if(free && dt>125 && cases.some(item=>Math.abs(y-item.anchor)<28)){
      // A fresh gentle gesture at an article boundary may scrub again.
      free=false;
    }
  }
  function cancelSettle(){
    clearTimeout(idle);cancelAnimationFrame(frame);
    settling=false;resume=null;
  }
  // Never scroll for the visitor. When they stop between two projects,
  // bring the nearer demo into focus at the current reading position.
  function scrub(i,p){
    const raw=ramp(.11,.89,p);
    if(root.classList.contains('playing')||raw===0||raw===1){
      cancelSettle();
      projects(i,p,raw);
      return;
    }
    clearTimeout(idle);
    cancelAnimationFrame(frame);
    const now=performance.now();
    if(settling){
      settling=false;
      resume={offset:lastT-raw,start:now};
    }
    const paint=()=>{
      const k=resume?1-ease(0,210,performance.now()-resume.start):0;
      lastT=clamp(raw+(k?resume.offset*k:0));
      projects(i,p,lastT);
      if(k>0)frame=requestAnimationFrame(paint);
    };
    paint();
    idle=setTimeout(()=>{
      const start=performance.now(),target=raw>=.5?1:0;
      const duration=190+Math.abs(target-raw)*670;
      settling=true;
      function settle(now){
        const k=ease(0,duration,now-start);
        lastT=k===1?target:mix(raw,target,k);
        projects(i,p,lastT);
        if(k<1)frame=requestAnimationFrame(settle);
      }
      frame=requestAnimationFrame(settle);
    },265);
  }
  // After a fast swipe leave the current row in natural flow until the next
  // project boundary. Re-pinning half a project would hide the reader's place.
  let flowUntil=0;
  function resumeTour(){
    flowUntil=free?([...cases.map(item=>item.anchor),geometry.finish].find(y=>y>scrollY+2)||0):0;
    draw();
  }
  function draw(){
    if(!enabled||!geometry||root.hasAttribute('data-freeze'))return;
    const y=scrollY;
    if(root.classList.contains('playing')){
      free=y<flowUntil;
      lastY=sampleY=y;
      lastTime=sampleTime=performance.now();
    }
    else flowUntil=0;
    if(free){
      if(zone!==-2){reset();zone=-2}
      return;
    }
    const i=y<voice.depart?-1:y<medical.anchor?0:y<medical.depart?-1:
        y<diner.anchor?1:y<diner.depart?-1:y<geometry.finish?2:3;
    if(zone!==i){
      cancelSettle();
      for(const item of cases)base(item);
      medical.demo.classList.remove('scanning-in');
      layer.hidden=true;
      attr(about,'--title-in',1);attr(about,'--bio-ink',1);attr(about,'--bio-y','0px');
      zone=i;
    }
    if(i===-1||i===3)return;
    const start=cases[i].depart;
    const stop=i===2?geometry.finish:cases[i+1].anchor;
    const p=clamp((y-start)/(stop-start));
    if(i===2)finale(p);else scrub(i,p);
  }
  function schedule(){
    if(!enabled||!geometry||root.classList.contains('playing'))return;
    followScroll(scrollY,performance.now());
    if(free){
      cancelAnimationFrame(drawFrame);
      drawFrame=0;
      draw();
      return;
    }
    if(!drawFrame)drawFrame=requestAnimationFrame(()=>{drawFrame=0;draw()});
  }
  window.cinematicScroll={reset,draw,schedule,resume:resumeTour};
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',scheduleMeasure,{passive:true});
  window.addEventListener('pageshow',scheduleMeasure);
  window.addEventListener('motionchange',()=>{
    if(enabled!==(root.dataset.motion==='on'))measure();
    else if(!root.hasAttribute('data-freeze'))draw();
  });
  main.addEventListener('focusin',event=>{
    if(!enabled||free||!event.target.matches('a:focus-visible,button:focus-visible'))return;
    const p=cases.find(item=>item.el.contains(event.target));
    if(p&&Math.abs(scrollY-p.anchor)>p.b.h*.16){
      window.scrollTo({top:p.anchor,behavior:'instant'});draw();
    }
  });
  document.fonts.ready.then(scheduleMeasure);
  measure();
})();
