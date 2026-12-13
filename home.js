'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduced.matches;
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
  if (paused || !$('h1').animate) return;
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
$('h1').onclick = assemble;
const scenes = [['DNA 双螺旋','#5bcfff'],['深海水母','#42e7dd'],['神经元','#c6a1ff']];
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
  for (const m of motes) {
    m.y=(1+m.y-dt*m.size*.000009)%1;
    const x=m.x*width+Math.sin(now*.0004+m.drift)*15, y=m.y*height;
    const dx=pointer?x-pointer.x:0, dy=pointer?y-pointer.y:0;
    const force=Math.max(0,1-Math.hypot(dx,dy)/145);
    m.offsetX+=(dx*force-m.offsetX)*.12;
    m.offsetY+=(dy*force-m.offsetY)*.12;
    ctx.globalAlpha=.36+.27*Math.sin(now*.001+m.drift);
    ctx.beginPath(); ctx.arc(x+m.offsetX,y+m.offsetY,m.size,0,Math.PI*2);ctx.fill();
  }
}
function syncFrame() {
  const live=!paused && scrollY<height && !document.hidden;
  if (live && !frame) frame=requestAnimationFrame(animate);
  if (!live && frame) {cancelAnimationFrame(frame);frame=0}
}
function motion(off) {
  paused=off;
  root.classList.toggle('paused',off);
  const btn=$('#motion');
  btn.title=off?'开启动效':'暂停动效';
  btn.setAttribute('aria-label',btn.title);
  btn.querySelector('path').setAttribute('d',off?'M6 4 19 12 6 20Z':'M8 5v14m8-14v14');
  if (off) {
    ctx.clearRect(0,0,width,height);
    document.getAnimations().filter(a=>a.effect.getComputedTiming().endTime!==Infinity).forEach(a=>a.finish());
  }
  syncFrame();
}
$('#motion').onclick=()=>motion(!paused);
reduced.onchange=()=>motion(reduced.matches);
resize(); motion(paused); assemble();
document.addEventListener('visibilitychange',syncFrame);
const nav=all('nav a'), cards=all('article');
function scrollPage() {
  $('header').classList.toggle('solid',scrollY>40);
  const line=innerHeight*.46;
  const active=$('#play').getBoundingClientRect().top<line || scrollY+innerHeight>=root.scrollHeight-3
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

// Matching game. Only the lowest completed move count is stored locally.
const symbols = [
  ['叶片','M5 19C-1 5 14 7 20 3Q23 21 5 19ZM3 22 16 9M10 15v-4m0 4h5'],
  ['双螺旋','M6 2c0 10 12 10 12 20M18 2c0 10-12 10-12 20M7 5h10M9 9h6M9 15h6M7 19h10'],
  ['鱼','M2 12Q9 2 17 11L22 7v10l-5-4Q9 22 2 12ZM7 11h.4M11 8q3 4 0 8'],
  ['水母','M3 13a9 9 0 1 1 18 0ZM6 13c3 3-3 5 0 8m4-8c3 3-3 5 0 9m4-9c3 3-3 5 0 7m4-7c3 3-3 5 0 8'],
  ['蘑菇','M2 13Q1 4 12 3Q23 4 22 13ZM10 13l-2 8h8l-2-8M8 9h1m2-3h1m3 4h1'],
  ['蝴蝶','M12 13C2-4-2 8 6 14C0 22 9 23 12 15C15 23 24 22 18 14C26 8 22-4 12 13ZM12 13l-2-9m2 9 2-9']
];
const board=$('#board'), statusText=$('#status');
let first, moves, matched, timer, best;
try {best=Number(localStorage.getItem('qltox-best'))} catch {}
$('#best').textContent=best||'—';
function face(tile,show) {
  tile.classList.toggle('open',show);
  tile.setAttribute('aria-label',tile.number+' 号，'+(show?tile.symbol[0]:'未翻开'));
  tile.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+
    (show?tile.symbol[1]:'M12 3Q13 11 21 12Q13 13 12 21Q11 13 3 12Q11 11 12 3Z')+'"/></svg>';
}
function flip(tile) {
  if (timer || tile.classList.contains('open')) return;
  face(tile,true);tone(440);
  if (!first) {first=tile;return}
  $('#moves').textContent=++moves;
  const pair=first;first=null;
  if (pair.symbol===tile.symbol) {
    for (const t of [pair,tile]) {
      t.classList.add('matched'); t.setAttribute('aria-disabled','true');
    }
    matched++;tone(660);
    statusText.textContent=pair.symbol[0]+'配对成功 · '+matched+' / 6';
    if (matched===6) {
      statusText.textContent='全部找齐！共用了 '+moves+' 步。';
      if (!best || moves<best) {
        best=moves; $('#best').textContent=moves;
        try {localStorage.setItem('qltox-best',moves)} catch {}
      }
    }
  } else {
    statusText.textContent=pair.symbol[0]+'和'+tile.symbol[0]+'，再试试。';
    timer=setTimeout(()=>{face(pair,false);face(tile,false);timer=null},850);
  }
}
function deal() {
  clearTimeout(timer);timer=first=null;moves=matched=0;
  board.replaceChildren();$('#moves').textContent=0;statusText.textContent='';
  const deck=symbols.concat(symbols);
  for (let i=deck.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [deck[i],deck[j]]=[deck[j],deck[i]];
  }
  deck.forEach((symbol,i)=>{
    const tile=document.createElement('button');
    tile.className='tile';tile.symbol=symbol;tile.number=i+1;
    face(tile,false); tile.onclick=()=>flip(tile);board.append(tile);
  });
}
$('#restart').onclick=()=>{deal();tone(330)};
deal();
