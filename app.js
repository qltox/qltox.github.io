// Article navigation, comparison charts and original figures.
(() => {
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const root=document.documentElement;
  const menu=$('#menu-btn');
  const header=$('header');
  function setMenu(open){
    header.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
    menu.textContent=open?'收起':'菜单';
  }
  menu.onclick=()=>setMenu(!header.classList.contains('open'));
  document.addEventListener('click',e=>{if (!header.contains(e.target)) setMenu(false)});
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && header.classList.contains('open')) {setMenu(false);menu.focus()}
  });

  for (const button of all('[data-method]')) {
    button.onclick=()=>{
      all('[data-method]').forEach(b=>b.setAttribute('aria-pressed',button===b));
      for(const view of all('.method-view')) {
        const active=view.dataset.view===button.dataset.method;
        view.classList.toggle('active',active);
        view.classList.toggle('replay',active);
        view.setAttribute('aria-hidden',!active);
      }
    };
  }

  const stork=document.body.classList.contains('stork');
  const figures=all('figure img');
  if (figures.length) {
    // Read the stork measurements directly from the visible table.
    // NEE estimates are approximate readings of Fig. 1b, rounded to 0.01.
    const rows=stork ? all('tbody tr:not(.mean)').map(row=>[...row.cells].slice(0,4).map(c=>c.textContent))
      : [['总体','−0.30','−0.18'],['繁殖前','−0.32','−0.20'],['繁殖后','−0.23','−0.12']];
    const labels=stork?['停留时间','95% 家域','50% 核心区']:['刊出值','近似重算值'];
    const chart=document.createElement('section');
    chart.className='plot';
    const title=stork?'有多少落在保护区内？':'迁徙时间每年提前多少？';
    chart.innerHTML='<h3>'+title+'</h3><div class="choices" role="group" aria-label="切换对照指标"></div><div class="values" aria-live="polite"></div>';
    const note=document.createElement('small');
    note.textContent=stork?'标尺范围为 0–35%。停留时间按时长计算，家域与核心区按面积计算。':'单位为天 / 年。负值表示提前，条长表示绝对值。读数取自下方图 1，保留两位小数，区间见原图。';
    chart.append(note);
    $('.stats').after(chart);
    const controls=chart.querySelector('.choices');
    const bars=rows.map(([name])=>{
      const row=document.createElement('div');
      row.className='data-row';
      row.innerHTML='<span></span><i><b style="transform:scaleX(0)"></b></i><output></output>';
      row.firstChild.textContent=name;
      chart.querySelector('.values').append(row);
      return row;
    });
    function select(index) {
      [...controls.children].forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
      bars.forEach((bar,i)=>{
        const value=rows[i][index+1];
        const fraction=parseFloat(value.replace('−',''))/(stork?35:.35);
        bar.querySelector('output').textContent=value;
        bar.querySelector('b').style.transform='scaleX('+fraction+')';
      });
    }
    labels.forEach((label,i)=>{
      const button=document.createElement('button');
      button.textContent=label;
      button.onclick=()=>select(i);
      controls.append(button);
    });
    select(0);
    new IntersectionObserver(([entry],observer)=>{
      if (!entry.isIntersecting)return;
      observer.disconnect();
      if(root.classList.contains('paused'))return;
      bars.forEach((bar,i)=>bar.querySelector('b').animate([{transform:'scaleX(0)'},{}],
        {duration:720,delay:i*90,easing:'ease-out',fill:'backwards'}));
    }).observe(chart);

    const dialog=document.createElement('dialog');
    dialog.innerHTML='<button class="close">关闭 ×</button><img alt="">';
    document.body.append(dialog);
    dialog.onclick=()=>dialog.close();
    for(const img of figures) {
      const button=document.createElement('button');
      button.setAttribute('aria-label','放大查看'+img.alt);
      button.className='zoom';
      img.before(button);button.append(img);
      button.onclick=()=>{
        const full=dialog.querySelector('img');
        full.src=img.src;full.alt=img.alt;
        dialog.setAttribute('aria-label',img.alt);
        dialog.showModal();
      };
    }
  }

  const links=all('.rail ol a');
  const sections=links.map(a=>$(a.hash));
  const cover=$('.photograph');
  let queued=false;
  function paint(){
    queued=false;
    const progress=scrollY/Math.max(1,root.scrollHeight-innerHeight);
    document.body.classList.toggle('scrolled',scrollY>35);
    root.style.setProperty('--progress',Math.min(1,progress));
    cover.style.setProperty('--offset',Math.min(72,scrollY*.17)+'px');
    let active=0;
    sections.forEach((el,i)=>{if(el.getBoundingClientRect().top<innerHeight*.36 || progress>.995)active=i});
    links.forEach((link,i)=>{
      if(i===active)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule(){if(!queued){queued=true;requestAnimationFrame(paint)}}
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule);
  paint();
})();
