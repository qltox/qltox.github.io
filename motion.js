// Shared motion preference and viewport effects for the whole site.
(() => {
  const root = document.documentElement;
  const button = document.querySelector('#motion');
  const system = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'ql-motion';
  const off = () => root.classList.contains('paused');
  function apply(paused) {
    root.classList.toggle('paused', paused);
    button.title = paused ? '开启动效' : '暂停动效';
    button.setAttribute('aria-label', button.title);
    button.querySelector('path').setAttribute('d',paused?'M6 4 19 12 6 20Z':'M8 5v14m8-14v14');
    if (paused) {
      for (const animation of document.getAnimations()) {
        if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
      }
    }
    dispatchEvent(new Event('motionchange'));
  }
  function restore() {
    let choice;
    try {choice = localStorage.getItem(key)} catch {}
    apply(choice ? choice === 'off' : system.matches);
  }
  restore();
  button.onclick = () => {
    apply(!off());
    try {localStorage.setItem(key,off()?'off':'on')} catch {}
  };
  system.onchange = restore;
  addEventListener('pageshow',e=>{if (e.persisted) restore()});

  // Match a growth card to its article cover, in both navigation directions.
  const page=url=>new URL(url).pathname.replace(/index\.html$/,'');
  function matchStory(transition,other) {
    if(!transition)return;
    if(off()){transition.skipTransition();return}
    if(!other)return;
    const here=page(location.href);
    const there=page(other);
    const cards=[...document.querySelectorAll('.stack article a')];
    const card=cards.find(a=>page(a.href)===there);
    const home=page(document.querySelector('.brand').href);
    const shared=card?.closest('article') ||
      (there===home && here!==there ? document.querySelector('.cover,.sheet:not([hidden]) .artwork') : null);
    if(!shared)return;
    const bounds=shared.getBoundingClientRect();
    if(bounds.top>=innerHeight || bounds.bottom<=0)return;
    shared.style.viewTransitionName='story';
    transition.finished.finally(()=>shared.style.removeProperty('view-transition-name'));
  }
  addEventListener('pageswap',e=>matchStory(e.viewTransition,e.activation?.entry?.url));
  addEventListener('pagereveal',e=>matchStory(e.viewTransition,window.navigation?.activation?.from?.url));
  const warmed=new Set();
  function prefetch(e){
    if(navigator.connection?.saveData || location.protocol==='file:')return;
    const a=e.target.closest('a[href]');
    if(!a||a.origin!==location.origin||page(a.href)===page(location.href)||warmed.has(a.pathname))return;
    const pre=document.createElement('link');
    pre.rel='prefetch';pre.href=a.pathname;pre.as='document';
    document.head.append(pre);
    warmed.add(a.pathname);
  }
  document.addEventListener('pointerover',prefetch);
  document.addEventListener('focusin',prefetch);

  const dust = document.querySelector('.dust');
  if (dust) {
    for (let i=0;i<66;i++) {
      const particle = document.createElement('i');
      particle.style.cssText = 'left:'+Math.random()*100+'%;top:'+Math.random()*100+
        '%;animation-delay:-'+Math.random()*10+'s;animation-duration:'+(6+Math.random()*6)+'s';
      dust.append(particle);
    }
    const title=document.querySelector('h1');
    title.setAttribute('aria-label',title.innerText.replace(/\n/g,''));
    let n=0;
    for (const node of [...title.childNodes]) {
      if (node.nodeType!==3) continue;
      const letters=[...node.textContent].map(char=>{
        const span=document.createElement('span');
        span.textContent=char; span.style.animationDelay=(n++*34)+'ms';
        span.setAttribute('aria-hidden','true');
        return span;
      });
      node.replaceWith(...letters);
    }
    const photo=dust.parentNode;
    document.addEventListener('pointermove',e=>{
      if (!off() && e.pointerType==='mouse' && scrollY<innerHeight) {
        photo.style.setProperty('--parallax', (e.clientX/innerWidth-.5)*20+'px');
      }
    });
  }
  const countdown=document.querySelector('.missing small span');
  if (countdown) {
    const end=Date.now()+8000;
    setInterval(()=>countdown.textContent=Math.max(0,Math.ceil((end-Date.now())/1000)),250);
  }
  const seen=new IntersectionObserver(entries=>{
    for (const {target,isIntersecting} of entries) {
      target.classList.toggle('visible',isIntersecting);
      if (!isIntersecting || off() || target.dataset.entered) continue;
      target.dataset.entered='1';
      target.animate([{opacity:.1,transform:'translateY(20px)'},{opacity:1,transform:'none'}],
        {duration:650,easing:'cubic-bezier(.2,.75,.3,1)'});
    }
  });
  document.querySelectorAll('.prose>h2,.finding,.stats>div,.defs li,.block,.entry-head,figure,.pager,.caveat,.stack .visual,#log h2,.description,.lens').forEach(el=>seen.observe(el));
})();
