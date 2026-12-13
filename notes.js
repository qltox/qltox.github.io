// Each entry has its own shareable URL. Only the reader changes on a turn.
(() => {
  const root=document.documentElement;
  const stage=document.querySelector('.stage');
  const sheets=[...stage.querySelectorAll('article')];
  const links=[...document.querySelectorAll('.shelf a')];
  const controls=[...document.querySelectorAll('[data-step]')];
  const expand=document.getElementById('focus-mode');
  const toast=document.querySelector('.toast');
  const copy=document.querySelector('#copy');
  const position=document.getElementById('position');
  const quiet=()=>root.classList.contains('paused');
  let index=-1, animation, timeout;
  const fromHash=()=>location.hash==='#main' && index>=0 ? index :
    Math.max(0,links.findIndex(a=>a.hash===location.hash));
  function show(next,source){
    if(next<0||next>=sheets.length||next===index)return;
    const dir=Math.sign(next-index);
    const incoming=sheets[next];
    const initial=index<0;
    animation?.cancel();
    toast.textContent='';
    if(source==='turn') history.pushState({note:next},'',links[next].hash);
    index=next;
    sheets.forEach((el,i)=>el.hidden=i!==index);
    links.forEach((a,i)=>{
      if(i===index)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    document.body.style.setProperty('--accent',getComputedStyle(incoming).getPropertyValue('--hue'));
    document.title=incoming.querySelector('h2').textContent+' · QL.Tox';
    position.textContent='0'+(index+1)+' / 0'+sheets.length;
    controls.forEach(b=>{
      const to=index+Number(b.dataset.step);
      b.disabled=to<0||to>=sheets.length;
    });
    if(!initial){
      scrollTo({top:0,behavior:'instant'});
      if(!quiet()) {
        animation=incoming.animate([
          {opacity:.15,transform:'translateX('+dir*40+'px) scale(.975)',filter:'blur(5px)'},
          {opacity:1,transform:'none',filter:'none'}
        ],{duration:450,easing:'cubic-bezier(.16,.84,.25,1)'});
      }
      if(!links.includes(document.activeElement))incoming.querySelector('h2').focus({preventScroll:true});
    }
    window.dispatchEvent(new Event('resize'));
  }
  links.forEach((a,i)=>a.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
    e.preventDefault();
    show(i,'turn');
  }));
  controls.forEach(b=>b.onclick=()=>show(index+Number(b.dataset.step),'turn'));
  addEventListener('popstate',()=>show(fromHash(),'history'));
  addEventListener('hashchange',()=>show(fromHash(),'history'));
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.shiftKey)return;
    if(e.key==='Escape'&&document.body.classList.contains('focus'))expand.click();
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    show(index+(e.key==='ArrowLeft'?-1:1),'turn');
  });
  let touch;
  stage.addEventListener('touchstart',e=>{
    const p=e.touches[0];
    touch=e.touches.length===1 && p.clientX>28 && p.clientX<innerWidth-28 ? p : null;
  },{passive:true});
  stage.addEventListener('touchcancel',()=>touch=null);
  stage.addEventListener('touchend',e=>{
    if(!touch || !getSelection().isCollapsed)return;
    const dx=e.changedTouches[0].clientX-touch.clientX;
    const dy=e.changedTouches[0].clientY-touch.clientY;
    touch=null;
    if(Math.abs(dx)>65 && Math.abs(dx)>Math.abs(dy)*2.4)show(index+(dx<0?1:-1),'turn');
  },{passive:true});
  expand.onclick=()=>{
    const content=stage.querySelector('.sheets');
    const before=content.getBoundingClientRect();
    const focus=document.body.classList.toggle('focus');
    expand.setAttribute('aria-pressed',focus);
    expand.title=focus?'退出专注阅读':'专注阅读';
    expand.setAttribute('aria-label',expand.title);
    expand.querySelector('path').setAttribute('d',focus?
      'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5':'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5');
    const after=content.getBoundingClientRect();
    if(!quiet())content.animate([{transform:'translateX('+(before.left-after.left)+'px)',opacity:.7},
      {transform:'none',opacity:1}],{duration:360,easing:'ease-out'});
    window.dispatchEvent(new Event('resize'));
  };
  copy.onclick=async()=>{
    const url=new URL(links[index].hash,location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      toast.textContent='本篇链接已复制';
      clearTimeout(timeout);
      timeout=setTimeout(()=>toast.textContent='',1800);
    } catch {window.prompt('复制本篇链接',url)}
  };
  root.classList.add('notes-ready');
  show(fromHash(),'initial');
})();
