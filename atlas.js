// Procedural 3D point studies. All three share the same perspective camera.
(() => {
  const canvas = document.querySelector('#model');
  const ctx = canvas.getContext('2d');
  const choices = [...document.querySelectorAll('.choices button')];
  const details = document.querySelector('.details');
  const labels = [
    [details.querySelector('h3').textContent,details.querySelector('p').textContent,'#60ccff'],
    ['水母怎样向前游？','伞部一收缩，水就被推向后方，水母也随之前进。留意伞缘和触手，看看谁的动作慢了半拍。','#4fe6cf'],
    ['神经元的枝丫','从中央的细胞体往外看，树突像枝条一样层层分叉。轻轻转动模型，原本重叠的枝丫就分开了。','#c49afa']
  ];
  const {sin,cos,PI}=Math;
  const tau=2*PI;
  const points=[[],[],[]];
  let seed=39;
  function rnd() {seed=seed*16807%2147483647;return seed/2147483647}
  function add(i,x,y,z,r=1,weight=0){
    points[i].push({x,y,z,r,weight,light:rnd()});
  }
  for(let i=0;i<560;i++){
    const t=i/559, a=t*2.75*tau, y=(t-.5)*1.74;
    for (const sign of [-1,1]) {
      const x=sign*cos(a)*.32,z=sign*sin(a)*.32;
      for(let k=0;k<6;k++) add(0,x+(rnd()-.5)*.086,y+(rnd()-.5)*.045,z+(rnd()-.5)*.086,1+rnd()*1.3);
    }
    if(i%19===0) for(let j=-16;j<=16;j++) add(0,j*cos(a)*.019,y,j*sin(a)*.019,1.15);
  }
  // Curved bell, radial ribs and trailing filaments.
  for(let i=0;i<130;i++) for(let j=0;j<48;j++){
    const a=tau*i/130,b=j/47*1.64,r=.62*sin(b)*(1+.035*sin(13*a));
    add(1,r*cos(a),-.73+.52*(1-cos(b))+.04*cos(a*13)*sin(b),r*sin(a),i%10===0||j===47?1.75:.83,1);
  }
  for(let i=0;i<32;i++){
    const a=tau*i/32,r=.2+rnd()*.38,length=.49+rnd()*.64;
    for(let j=0;j<92;j++){
      const t=j/92;
      add(1,r*cos(a)*(1-t*.52),-.19+t*length,r*sin(a)*(1-t*.52),.85,t+1);
    }
  }
  for(let i=0;i<1500;i++){
    const a=rnd()*tau,b=Math.acos(2*rnd()-1),r=.16+rnd()*.05;
    add(2,r*cos(a)*sin(b),r*sin(a)*sin(b),r*cos(b),1.4);
  }
  function branch(x,y,z,a,b,d) {
    const n=12+d*5;
    for(let i=0;i<n;i++) {
      a+=(rnd()-.5)*.24; b+=(rnd()-.5)*.2;
      x+=.007*cos(a)*cos(b);y+=.007*sin(a)*cos(b);z+=.007*sin(b);
      add(2,x,y,z,.6+.34*d);
    }
    if(d) for(const s of [-1,1]) branch(x,y,z,a+s*(.23+rnd()*.55),b+(rnd()-.5),d-1);
    else add(2,x,y,z,1.8);
  }
  for(let i=0;i<10;i++){
    const a=tau*i/10;
    branch(.12*cos(a),.12*sin(a),0,a,rnd()-.5,4);
  }
  let index=0, angle=0, drag=null, time=0, visible=false, frame, last=0, size=0;
  const frozen=()=>document.documentElement.classList.contains('paused');
  function draw(){
    const cx=canvas.width/2,cy=canvas.height/2;
    const s=sin(angle), c=cos(angle);
    const tilt=index===0 ? -.53 : .13;
    const u=sin(tilt),v=cos(tilt);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=labels[index][2];
    const beat=.5+.5*sin(time*2.4);
    for(const p of points[index]){
      let {x,y,z,weight:w}=p;
      if(index===1) {
        const stretch=1-.18*beat;
        x*=stretch;z*=stretch;y-=.08*beat;
        if(w>1) {
          x+=.17*(w-1)*sin(w*8-time*2.4+z);
          z+=.08*(w-1)*cos(w*9-time*2.4+x);
        }
      }
      const depth=c*z-s*x, k=3.4/(3.4-depth);
      const xx=c*x+s*z;
      const px=cx+(xx*v-y*u)*k*size, py=cy+(xx*u+y*v)*k*size;
      const radius=p.r*k*size/195;
      ctx.globalAlpha=Math.min(.94,(.48+.37*depth)*(.56+.8*p.light));
      ctx.fillRect(px-radius/2,py-radius/2,radius,radius);
      if(p.light>.92){
        ctx.globalAlpha=.06+.04*sin(time*2+x*5+y*8);
        ctx.fillRect(px-radius*1.8,py-radius*1.8,radius*3.6,radius*3.6);
      }
    }
    canvas.setAttribute('aria-valuenow',Math.floor(((angle/tau%1)+1)%1*360));
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if(now-last<32)return;
    const dt=Math.min(60,now-last)/1000;last=now;
    time+=dt;
    if(!drag)angle+=dt*.22;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if(visible && !frozen() && !document.hidden)frame=requestAnimationFrame(tick);
    else draw();
  }
  new ResizeObserver(()=>{
    const dpr=Math.min(2,devicePixelRatio);
    canvas.width=canvas.clientWidth*dpr;canvas.height=canvas.clientHeight*dpr;
    size=Math.min(canvas.width,canvas.height)*.46;
    draw();
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
  document.addEventListener('visibilitychange',sync);
  addEventListener('motionchange',sync);
  function show(i) {
    index=i; angle=0;
    choices.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
    const [title,text,color]=labels[i];
    document.querySelector('#atlas').style.setProperty('--accent',color);
    details.querySelector('h3').textContent=title;
    details.querySelector('p').textContent=text;
    if(!frozen()) {
      details.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:440});
      canvas.animate([{opacity:.1,filter:'blur(6px)'},{opacity:1,filter:'none'}],{duration:470});
    }
    draw();
  }
  choices.forEach((button,i)=>button.onclick=()=>{show(i);tone([392,523,659][i])});
  addEventListener('specimen',e=>show(e.detail));
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,a:angle}};
  canvas.onpointermove=e=>{
    if(!drag)return;
    angle=drag.a+(e.clientX-drag.x)*tau/canvas.clientWidth;
    draw();
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home'||e.key==='End') angle=e.key==='Home'?0:tau*359/360;
    else angle+=e.key==='ArrowLeft'?-.24:.24;
    draw();
  };
})();
