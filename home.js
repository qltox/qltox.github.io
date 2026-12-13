'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
let paused = root.classList.contains("paused");
let sound;
const audio = $('#audio');
if (!window.AudioContext) audio.style.display = 'none';
audio.onclick = () => {
  sound ??= new AudioContext();
  sound.resume();
  const on = audio.getAttribute('aria-pressed') !== 'true';
  audio.setAttribute('aria-pressed', on);
  audio.querySelector('span').textContent = on ? '音效 ON' : '音效 OFF';
  tone(523);
};
function tone(frequency) {
  if (!sound || audio.getAttribute('aria-pressed') !== 'true') return;
  const osc = sound.createOscillator(), gain = sound.createGain();
  const t = sound.currentTime;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(.06, t+.015);
  gain.gain.exponentialRampToValueAtTime(.0001, t+.55);
  osc.connect(gain).connect(sound.destination);
  osc.start(); osc.stop(t+.56);
}

// Split each glyph into strips and bring them back to the original baseline.
const letters = all('h1 span');
function assemble() {
  if (paused || root.classList.contains('opening') || !$('h1').animate) return;
  letters.forEach((letter, i) => {
    letter.getAnimations().forEach(a => a.cancel());
    letter.animate([
      {opacity:0, transform:'translateY(25%) scale(.88)', filter:'blur(6px)'},
      {opacity:1, transform:'translateY(-4%)', filter:'blur(0px)', offset:.62},
      {transform:'none'}
    ], {duration:590, delay:i*50, easing:'ease-out', fill:'backwards'});
    for (let k=0;k<3;k++) {
      const piece = document.createElement('i');
      piece.setAttribute('aria-hidden','true');
      piece.style.cssText = 'position:absolute;inset:0;margin:0;color:inherit;pointer-events:none;clip-path:inset('+ k*33 +'% 0 '+ (66-k*33) +'% 0)';
      piece.style.fontStyle = 'normal';
      piece.textContent = letter.firstChild.textContent;
      letter.style.position = 'relative';
      letter.append(piece);
      const move = (k===1 ? -1 : 1) * (20+Math.random()*55);
      piece.animate([{transform:'translateX('+move+'px)',opacity:.85},{transform:'none',opacity:0}],
        {duration:390,delay:40*i,easing:'ease-out',fill:'both'}).finished.then(()=>piece.remove());
    }
  });
}
$('h1').onpointerenter = e => {if (e.pointerType==='mouse') assemble()};
const scenes = [['DNA 双螺旋','#5bcfff'],['水母','#42e7dd'],['神经元','#c6a1ff']];
let current = 0;
function changeScene(delta) {
  current = (current+delta+scenes.length)%scenes.length;
  all('.scenes img').forEach((img,i)=>img.classList.toggle('active',current===i));
  root.style.setProperty('--accent',scenes[current][1]);
  root.style.setProperty('--slide',current*100+'%');
  $('#caption').textContent = scenes[current][0];
  $('.count strong').textContent = '0'+(current+1);
  tone([392,523,659][current]);
  assemble();
  window.dispatchEvent(new CustomEvent("specimen",{detail:current}));
}
$('#prev').onclick = ()=>changeScene(-1);
$('#next').onclick = ()=>changeScene(1);
let start;
$('#home').ontouchstart = e => {start=e.touches[0]};
$('#home').ontouchend = e => {
  if (!start) return;
  const x = e.changedTouches[0].clientX-start.clientX;
  if (Math.abs(x)>65 && Math.abs(e.changedTouches[0].clientY-start.clientY)<40) changeScene(x<0?1:-1);
  start = null;
};

// Floating particles in front of the specimen, deflected by the pointer.
const canvas = $('canvas'), ctx = canvas.getContext('2d');
let width, height, frame, last=0, pointer;
const motes = Array.from({length:165},()=>({
  x:Math.random(), y:Math.random(), size:Math.random()**3*1.8+.35,
  drift:Math.random()*6.28, offsetX:0, offsetY:0
}));
$('#home').onpointermove = e => {pointer={x:e.clientX,y:e.clientY+scrollY}};
$('#home').onpointerleave = ()=>{pointer=null};
function resize() {
  const dpr = Math.min(devicePixelRatio,2);
  width=canvas.clientWidth; height=canvas.clientHeight;
  canvas.width=width*dpr; canvas.height=height*dpr;
  ctx.scale(dpr,dpr);
}
function animate(now) {
  frame = requestAnimationFrame(animate);
  if(now-last<32) return;
  const dt=Math.min(60,now-last); last=now;
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle=scenes[current][1];
  ctx.strokeStyle=ctx.fillStyle;
  const marker=pointer || {x:width*(.69+.15*Math.cos(now*.00036)),y:height*(.5+.24*Math.sin(now*.00033))};
  for (const m of motes) {
    m.y=(1+m.y-dt*m.size*.000009)%1;
    const x=m.x*width+Math.sin(now*.0004+m.drift)*15, y=m.y*height;
    const dx=pointer?x-pointer.x:0, dy=pointer?y-pointer.y:0;
    const force=Math.max(0,1-Math.hypot(dx,dy)/145);
    m.offsetX+=(dx*force-m.offsetX)*.12;
    m.offsetY+=(dy*force-m.offsetY)*.12;
    ctx.globalAlpha=.36+.27*Math.sin(now*.001+m.drift);
    const distance=Math.hypot(x-marker.x,y-marker.y);
    if(distance<130){
      ctx.beginPath();ctx.moveTo(marker.x,marker.y);ctx.lineTo(x+m.offsetX,y+m.offsetY);
      ctx.globalAlpha=.22*(1-distance/130);ctx.stroke();
      ctx.globalAlpha=.85;
    }
    ctx.beginPath(); ctx.arc(x+m.offsetX,y+m.offsetY,m.size,0,Math.PI*2);ctx.fill();
  }
}
function syncFrame() {
  const live=!paused && scrollY<height && !document.hidden;
  if (live && !frame) frame=requestAnimationFrame(animate);
  if (!live && frame) {cancelAnimationFrame(frame);frame=0}
}
addEventListener('motionchange',()=>{
  paused=root.classList.contains('paused');
  if(paused) ctx.clearRect(0,0,width,height);
  scrollPage();
});
resize(); assemble();
document.addEventListener('visibilitychange',syncFrame);
const nav=all('nav a[href^="#"]'), cards=all('article');
function scrollPage() {
  $('header').classList.toggle('solid',scrollY>40);
  const line=innerHeight*.46;
  const active=$('#atlas').getBoundingClientRect().top<line || scrollY+innerHeight>=root.scrollHeight-3
    ? 2 : $('#log').getBoundingClientRect().top<line ? 1 : 0;
  nav.forEach((link,i)=>{
    if(i===active) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  cards.forEach((card,i)=>{
    if (!cards[i+1]) return;
    const gap=cards[i+1].getBoundingClientRect().top-card.getBoundingClientRect().top;
    const depth=paused || innerHeight<=620 ? 0 : Math.max(0,1-gap/card.offsetHeight);
    card.style.transform='scale('+(1-.045*depth)+')';
  });
  syncFrame();
}
addEventListener('scroll',scrollPage,{passive:true});
addEventListener('resize',()=>{resize();scrollPage()});
scrollPage();

// Abstract migration paths, curves and helix illustrations.
function path(group,d,opacity) {
  const line=document.createElementNS('http://www.w3.org/2000/svg','path');
  line.setAttribute('d',d); line.setAttribute('opacity',opacity);
  group.append(line);
}
for(let i=0;i<38;i++) {
  path($('.tracks'),'M35 '+(200-i)+' C120 '+(230-i*5)+' 235 '+(10+i*4)+' 364 '+(30+i),.46);
  path($('.waves'),'M20 135 Q90 '+(i*6)+' 158 125 T280 '+(75+i*2)+' T380 94',.48);
}
for(let i=0;i<88;i++) {
  const x=30+i*3.9, y=120+Math.cos(i/14)*21, dy=Math.sin(i/10)*69;
  path($('.helix'),'M'+x+' '+(y-dy)+' l0 '+(dy*2),.42);
  for(const sign of [-1,1]) path($('.helix'),'M'+x+' '+(y+dy*sign)+'h1',1);
}
