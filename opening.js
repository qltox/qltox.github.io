// Sample the actual headline so the particles land on its rendered glyphs.
(() => {
  const html=document.documentElement;
  const layer=document.querySelector('#opening');
  const canvas=layer.querySelector('canvas');
  const ctx=canvas.getContext('2d');
  const replay=document.querySelector('#replay');
  const tau=Math.PI*2;
  const rand=Math.random;
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  let frame, handlers;
  const active=()=>html.classList.contains('opening');

  function finish(){
    clearTimeout(window.openingTimeout);
    cancelAnimationFrame(frame);
    handlers?.abort();
    html.classList.remove('opening');
    html.style.removeProperty('--ink-in');
    layer.style.removeProperty('--veil');
    layer.style.removeProperty('--skip');
    canvas.width=canvas.height=1;
  }

  function targets(){
    const font=getComputedStyle(replay);
    const size=parseFloat(font.fontSize);
    const marker=document.createElement('i');
    marker.style.cssText='display:inline-block;width:0;height:0;vertical-align:baseline';
    replay.append(marker);
    const baseline=marker.getBoundingClientRect().top;
    marker.remove();
    const rect=replay.getBoundingClientRect();
    const mask=document.createElement('canvas');
    const ratio=200/size;
    mask.width=Math.ceil(rect.width*ratio)+65;
    mask.height=250;
    const m=mask.getContext('2d');
    m.font=font.fontWeight+' 200px '+font.fontFamily;
    const dots=[];
    for(const letter of replay.children) {
      const x=(letter.getBoundingClientRect().left-rect.left)*ratio;
      m.fillText(letter.firstChild.textContent,x,182);
    }
    const data=m.getImageData(0,0,mask.width,mask.height).data;
    for(let y=0;y<mask.height;y+=3){
      for(let x=0;x<mask.width;x+=3){
        if(data[(y*mask.width+x)*4+3]<128)continue;
        dots.push({x:rect.left+(x+rand()*1.4)/ratio, y:baseline+(y-182+rand()*1.4)/ratio});
      }
    }
    return dots;
  }

  function begin(){
    if (!ctx || html.classList.contains('paused') || document.hidden) {finish();return}
    clearTimeout(window.openingTimeout);
    window.openingTimeout=setTimeout(finish,3300);
    html.classList.add('opening');
    for (const letter of replay.children) {
      letter.getAnimations().forEach(a=>a.cancel());
      letter.querySelectorAll('i').forEach(i=>i.remove());
    }
    const width=layer.clientWidth,height=layer.clientHeight;
    const dpr=Math.min(2,devicePixelRatio);
    canvas.width=width*dpr;canvas.height=height*dpr;
    ctx.scale(dpr,dpr);
    const dots=targets();
    if (!dots.length){finish();return}
    const left=Math.min(...dots.map(p=>p.x)),right=Math.max(...dots.map(p=>p.x));
    const cx=(left+right)/2;
    const cy=(Math.min(...dots.map(p=>p.y))+Math.max(...dots.map(p=>p.y)))/2;
    const zoom=Math.min(width*.72,650,height*1.05)/(right-left);
    const accent=getComputedStyle(html).getPropertyValue('--accent').trim();
    const palette=['#268dff',accent,'#9cdeff','#e4f9ff','#fff'];
    const spacing=(right-left)/196;
    for (const p of dots) {
      const f=(p.x-left)/(right-left);
      p.u=(rand()-.5)*1.25;
      p.side=rand()<.5?0:Math.PI;
      p.noise=(rand()-.5)*(rand()<.72?.18:1.45);
      p.radius=rand();
      p.delay=rand()*.43+f*.16;
      p.color=palette[Math.floor(rand()*palette.length)];
      p.shine=rand();
    }
    const stars=Array.from({length:360},()=>({x:rand()*width,y:rand()*height,r:rand()*1.5+.25}));
    handlers=new AbortController();
    for(const event of ['scroll','resize','pagehide','keydown','motionchange','hashchange']){
      window.addEventListener(event,finish,{signal:handlers.signal,passive:true});
    }
    document.addEventListener('visibilitychange',finish,{signal:handlers.signal});
    layer.addEventListener('click',finish,{signal:handlers.signal});
    let start;
    function render(now){
      start??=now;
      const t=(now-start)/1000;
      if(t>=2.48 || !active()){finish();return}
      const travel=smooth((t-1.54)/.68);
      const light=smooth((t-2.18)/.27);
      const field=Math.min(width*.21,height*.24);
      const scale=zoom+(1-zoom)*travel;
      const ox=width/2+(cx-width/2)*travel,oy=height/2+(cy-height/2)*travel;
      layer.style.setProperty('--veil',1-smooth((t-1.57)/.84));
      layer.style.setProperty('--skip',1-smooth((t-1.38)/.3));
      html.style.setProperty('--ink-in',light);
      ctx.clearRect(0,0,width,height);
      ctx.globalCompositeOperation='lighter';
      ctx.fillStyle=accent;
      for(const star of stars){
        ctx.globalAlpha=(.27+.19*Math.sin(t*3+star.x))*(1-travel);
        ctx.fillRect(star.x,star.y-t*star.r*4,star.r,star.r);
      }
      for(const p of dots){
        const gather=smooth((t-.14-p.delay)/.85);
        const phase=p.u*11+t*2.05+p.side;
        const z=Math.cos(phase);
        const waveX=width*(.5+p.u)+field*p.noise*Math.sin(phase*3);
        const waveY=height*(.5-.23*p.u)+field*(Math.sin(phase)+p.noise);
        const endX=ox+(p.x-cx)*scale, endY=oy+(p.y-cy)*scale;
        const swirl=field*1.18*gather*(1-gather);
        const x=waveX+(endX-waveX)*gather+swirl*z;
        const y=waveY+(endY-waveY)*gather+swirl*Math.cos(p.radius*tau);
        const r=(1-gather)*(.6+p.radius*1.5+z*.36)+gather*spacing*scale*(.38+p.radius*.5);
        const shine=.76+.23*Math.sin(t*6+p.shine*15);
        ctx.fillStyle=p.color;
        ctx.globalAlpha=Math.min(1,((.44+z*.24)*(1-gather)+gather*shine))*(1-light);
        ctx.fillRect(x-r/2,y-r/2,r,r);
        if(p.shine>.85){
          ctx.globalAlpha*=.105;
          ctx.fillRect(x-r*1.75,y-r*1.75,r*3.5,r*3.5);
        }
      }
      frame=requestAnimationFrame(render);
    }
    frame=requestAnimationFrame(render);
  }
  replay.onclick=()=>{if(!active())begin()};
  if(active())scrollY>5 ? finish() : begin();
})();
