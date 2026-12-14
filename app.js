(() => {
  'use strict';
  const dock = document.querySelector('.dock');
  const menu = dock.querySelector('.menu');
  const mobile = matchMedia('(max-width:700px)');
  function showMenu(open) {
    dock.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', event => {
    const opening = !dock.classList.contains('open');
    showMenu(opening);
    if (opening && event.detail === 0) dock.querySelector('.nav-items a').focus();
  });
  document.addEventListener('click', event => {
    if (!dock.contains(event.target) || event.target.closest('a')) showMenu(false);
  });
  dock.addEventListener('focusout', event => {
    if (event.relatedTarget && !dock.contains(event.relatedTarget)) showMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && dock.classList.contains('open')) {
      showMenu(false);
      menu.focus();
    }
  });
  mobile.addEventListener('change', () => showMenu(false));

  const links = Array.from(dock.querySelectorAll('.nav-items a'));
  const sections = links.map(a => document.querySelector(a.hash));
  // Only links activated on the page should glide. Direct URLs, Back and
  // quick consecutive history changes need native instant scroll restoration.
  let glideTimeout;
  function endGlide(){
    clearTimeout(glideTimeout);
    document.documentElement.classList.remove('smooth-link');
  }
  document.addEventListener('click',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||
        !event.target.closest('a[href^="#"]'))return;
    clearTimeout(glideTimeout);
    document.documentElement.classList.add('smooth-link');
    glideTimeout=setTimeout(endGlide,1500);
  });
  document.addEventListener('scrollend',endGlide);
  window.addEventListener('pagehide',endGlide);
  // Re-align a direct landing once local fonts have settled. Never pull a
  // visitor back to the anchor after they start navigating on their own.
  const landing=document.getElementById(location.hash.slice(1));
  if(landing?.matches('section, article') && performance.getEntriesByType('navigation')[0]?.type==='navigate'){
    const initial=new AbortController();
    for (const event of ['touchstart','keydown','wheel','pointerdown','hashchange']){
      window.addEventListener(event,()=>initial.abort(),{signal:initial.signal,passive:true});
    }
    const align=()=>{
      if(!initial.signal.aborted && location.hash==='#'+landing.id){
        landing.scrollIntoView({behavior:'instant',block:'start'});
      }
    };
    align();
    window.addEventListener('load',()=>document.fonts.ready.then(()=>requestAnimationFrame(()=>{
      align();
      initial.abort();
    })),{once:true});
  }
  let current = -1;
  function updateLocation() {
    dock.parentElement.classList.toggle("past-top",window.scrollY>48);
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    let active = -1;
    sections.forEach((section,i) => {
      if (atBottom || section.getBoundingClientRect().top <= Math.min(190, Math.max(110,innerHeight * .23))) active = i;
    });
    // Multiple short sections can share the last scroll position on tall screens.
    if (atBottom){
      const exact=links.findIndex(link=>link.hash===location.hash);
      if(exact!==-1 && sections[exact].getBoundingClientRect().top>=85)active=exact;
    }
    if (current !== active) {
      current = active;
      links.forEach((a,i) => {
        if (i === current) a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
      });
    }
  }
  for (const event of ['scroll','resize','load']) window.addEventListener(event,updateLocation,{passive:true});
  window.addEventListener('hashchange',()=>requestAnimationFrame(updateLocation));
  updateLocation();

  const filters = document.querySelectorAll('[data-filter]');
  const skillCards = document.querySelectorAll('[data-skill]');
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
    const filter = button.dataset.filter;
    skillCards.forEach(card => {
      card.hidden = filter !== 'all' && !card.dataset.skill.split(' ').includes(filter);
    });
    const current = [...skillCards].filter(card=>!card.hidden);
    document.querySelector('#filter-count').textContent = current.length+' tools shown';
    if(document.documentElement.dataset.motion==='on'){
      current.forEach((card,i)=>{
        card.getAnimations().forEach(animation=>animation.cancel());
        card.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
          {id:'portfolio',duration:320,delay:Math.min(10,i)*32,easing:'ease-out',fill:'backwards'});
      });
    }
    updateLocation();
  }));

  const copy = document.querySelector('#copy-email');
  const address = document.querySelector('.email a');
  const label = copy.querySelector('span');
  const icon = copy.querySelector('use');
  let restore;
  copy.addEventListener('click', async () => {
    clearTimeout(restore);
    const email = address.textContent.trim();
    let copied = false;
    try {
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) selection.removeAllRanges();
    }
    label.textContent = copied ? 'Copied!' : 'Select & copy';
    copy.setAttribute('aria-label', label.textContent);
    copy.setAttribute('title', label.textContent);
    icon.setAttribute('href', copied ? '#check' : '#copy');
    restore = setTimeout(() => {
      label.textContent = 'Copy email';
      copy.setAttribute('aria-label','Copy email');
      copy.setAttribute('title','Copy email');
      icon.setAttribute('href','#copy');
    }, 2400);
  });
})();
