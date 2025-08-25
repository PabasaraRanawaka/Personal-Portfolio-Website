/* ---- FX Portfolio — Interactions ---- */

// Helpers
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/* ----- Navbar (mobile) ----- */
const navBtn = $('.nav-toggle');
const navMenu = $('[data-nav]');
if (navBtn && navMenu) {
  navBtn.addEventListener('click', () => {
    const open = navMenu.classList.toggle('open');
    navBtn.setAttribute('aria-expanded', String(open));
  });
  // Close on link click (mobile)
  $$('.nav-links a').forEach(a =>
    a.addEventListener('click', () => navMenu.classList.remove('open'))
  );
}

/* ----- Year in footer ----- */
$('#year') && ($('#year').textContent = new Date().getFullYear());

/* ----- Reveal on scroll ----- */
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('revealed');
      io.unobserve(e.target);
    }
  });
}, { threshold: 0.18 });
$$('[data-reveal]').forEach(el => io.observe(el));

/* ----- Animated counters ----- */
const format = (val) => Number.isInteger(val) ? val.toString() : val.toFixed(1);
$$('.stat .value').forEach(el => {
  const target = parseFloat(el.dataset.count);
  const isPercent = el.textContent.trim().endsWith('%');
  let cur = 0, steps = 36, i = 0;
  const inc = target / steps;
  const tick = () => {
    i++; cur += inc;
    if (i >= steps) cur = target;
    el.textContent = format(cur) + (isPercent ? '%' : '');
    if (i < steps) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});

/* ----- Hero sparkline (canvas) ----- */
(function sparkline(){
  const c = document.getElementById('spark');
  if (!c) return;
  const ctx = c.getContext('2d');
  const w = c.width, h = c.height;
  const N = 60;
  let y = h * 0.6;
  const pts = Array.from({length: N}, () => {
    y += (Math.random() - 0.4) * 10;
    y = Math.max(h*0.25, Math.min(h*0.85, y));
    return y;
  });
  // bg grid
  ctx.fillStyle = '#0b1820';
  ctx.fillRect(0,0,w,h);
  ctx.strokeStyle = 'rgba(155,168,171,.10)';
  ctx.lineWidth = 1;
  for (let gx=0; gx<w; gx+=40){
    ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,h); ctx.stroke();
  }
  for (let gy=0; gy<h; gy+=40){
    ctx.beginPath(); ctx.moveTo(0,gy); ctx.lineTo(w,gy); ctx.stroke();
  }
  // gradient line
  const grad = ctx.createLinearGradient(0,0,0,h);
  grad.addColorStop(0,'#CCD0CF');
  grad.addColorStop(1,'#4A5C6A');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  const dx = w/(N-1);
  pts.forEach((py,i)=>{ const x = i*dx; i? ctx.lineTo(x,py): ctx.moveTo(x,py); });
  ctx.stroke();
  // under fill
  const fill = ctx.createLinearGradient(0,0,0,h);
  fill.addColorStop(0,'rgba(204,208,207,.18)');
  fill.addColorStop(1,'rgba(204,208,207,0)');
  ctx.lineTo(w,h); ctx.lineTo(0,h); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill();
})();

/* ----- Ticker marquee ----- */
(function ticker(){
  const track = document.getElementById('tickerTrack');
  if (!track) return;
  const pairs = [
    {sym:'EURUSD', p: (1.05 + Math.random()*0.1).toFixed(5), ch: rndCh()},
    {sym:'GBPUSD', p: (1.23 + Math.random()*0.1).toFixed(5), ch: rndCh()},
    {sym:'USDJPY', p: (150 + Math.random()*5).toFixed(3), ch: rndCh()},
    {sym:'XAUUSD', p: (2300 + Math.random()*50).toFixed(2), ch: rndCh()},
    {sym:'AUDUSD', p: (0.65 + Math.random()*0.05).toFixed(5), ch: rndCh()},
    {sym:'USDCAD', p: (1.30 + Math.random()*0.03).toFixed(5), ch: rndCh()},
  ];
  function rndCh(){ const v = (Math.random()*1.2).toFixed(2); return Math.random()>.5? `+${v}%`:`-${v}%`; }
  function chip({sym,p,ch}){
    const up = ch.startsWith('+');
    const el = document.createElement('div');
    el.className = 'chip';
    el.innerHTML = `<span class="sym">${sym}</span> <span class="price">${p}</span> <span class="chg ${up?'up':'down'}">${ch}</span>`;
    return el;
  }
  track.style.willChange = 'transform';
  track.style.display = 'flex';
  track.style.gap = '28px';
  pairs.concat(pairs).forEach(x => track.appendChild(chip(x)));

  let x = 0;
  function loop(){
    x -= 0.5;
    if (Math.abs(x) > track.firstElementChild.offsetWidth + 28){
      track.appendChild(track.firstElementChild);
      x += track.firstElementChild.offsetWidth + 28;
    }
    track.style.transform = `translateX(${x}px)`;
    requestAnimationFrame(loop);
  }
  loop();
})();

/* ----- Equity Chart (Canvas, interactive) ----- */
const chart = (() => {
  const c = document.getElementById('equityChart');
  if (!c) return;
  const ctx = c.getContext('2d');
  let data = seed();
  draw();

  function seed(){
    const arr = [];
    let eq = 0;
    for (let i=0;i<12;i++){
      const r = (Math.random()*3 - 0.5);
      eq += r;
      arr.push({ m: i+1, eq: +eq.toFixed(2) });
    }
    return arr;
  }

  function draw(){
    const w = c.width, h = c.height;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#0b1820';
    ctx.fillRect(0,0,w,h);

    ctx.strokeStyle = 'rgba(155,168,171,.18)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(48, 16); ctx.lineTo(48, h-32); ctx.lineTo(w-16, h-32); ctx.stroke();

    const padding = {left: 56, right: 24, top: 24, bottom: 40};
    const innerW = w - padding.left - padding.right;
    const innerH = h - padding.top - padding.bottom;

    const minEq = Math.min(0, ...data.map(d=>d.eq));
    const maxEq = Math.max(2, ...data.map(d=>d.eq));
    const x = i => padding.left + (i/(data.length-1))*innerW;
    const y = v => padding.top + (1 - (v - minEq) / (maxEq - minEq)) * innerH;

    ctx.strokeStyle = 'rgba(155,168,171,.10)';
    for (let i=0;i<=5;i++){
      const gy = padding.top + (i/5)*innerH;
      ctx.beginPath(); ctx.moveTo(padding.left, gy); ctx.lineTo(w - padding.right, gy); ctx.stroke();
    }

    const grad = ctx.createLinearGradient(0, padding.top, 0, padding.top+innerH);
    grad.addColorStop(0,'#CCD0CF'); grad.addColorStop(1,'#4A5C6A');
    ctx.lineWidth = 2;
    ctx.strokeStyle = grad;
    ctx.beginPath();
    data.forEach((d,i)=> i? ctx.lineTo(x(i), y(d.eq)) : ctx.moveTo(x(i), y(d.eq)));
    ctx.stroke();

    const fill = ctx.createLinearGradient(0, padding.top, 0, padding.top+innerH);
    fill.addColorStop(0,'rgba(204,208,207,.18)');
    fill.addColorStop(1,'rgba(204,208,207,0)');
    ctx.lineTo(x(data.length-1), padding.top+innerH);
    ctx.lineTo(x(0), padding.top+innerH);
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();

    ctx.fillStyle = '#9BA8AB';
    ctx.font = '12px system-ui, -apple-system, Segoe UI, Roboto, Arial';
    data.forEach((d,i)=>{ if(i%2===0) ctx.fillText(`M${d.m}`, x(i)-8, h-18); });

    const last = data[data.length-1];
    const lx = x(data.length-1), ly = y(last.eq);
    ctx.fillStyle = '#CCD0CF';
    ctx.fillRect(lx+8, ly-10, 46, 20);
    ctx.fillStyle = '#06141B';
    ctx.fillText(`${last.eq.toFixed(2)} R`, lx+12, ly+5);
  }

  function addMonth(){ const last = data[data.length-1] || {eq:0, m:0}; const r = (Math.random()*3 - 0.5);
    const next = { m: (last.m%12)+1, eq: +(last.eq + r).toFixed(2) };
    data.push(next);
    if (data.length > 24) data.shift();
    draw();
  }

  function reset(){ data = seed(); draw(); }
  function download(){ const a = document.createElement('a'); a.download='equity-curve.png'; a.href=c.toDataURL('image/png'); a.click(); }

  $('#addMonth')?.addEventListener('click', addMonth);
  $('#resetCurve')?.addEventListener('click', reset);
  $('#downloadPNG')?.addEventListener('click', download);

  return { addMonth, reset };
})();

/* ----- Carousel ----- */
(function carousel(){
  const track = $('#carouselTrack');
  const prev = $('.carousel-btn.prev');
  const next = $('.carousel-btn.next');
  if (!track || !prev || !next) return;
  const slides = $$('.slide', track);
  let idx = 0, timer;

  function go(i){ idx = (i + slides.length) % slides.length; track.style.transform = `translateX(${-idx*100}%)`; slides.forEach((s,j)=> s.classList.toggle('active', j===idx)); }
  function auto(){ timer = setInterval(()=>go(idx+1), 5000); }
  function stop(){ clearInterval(timer); }

  prev.addEventListener('click', ()=>{ stop(); go(idx-1); auto(); });
  next.addEventListener('click', ()=>{ stop(); go(idx+1); auto(); });
  auto();
})();

/* ----- Contact form (demo only) ----- */
$('#contactForm')?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  const name = fd.get('name')?.toString().trim();
  const email = fd.get('email')?.toString().trim();
  const msg = fd.get('message')?.toString().trim();
  const consent = fd.get('consent');
  const status = $('#formStatus');

  if (!name || !email || !msg || !consent){
    status.textContent = 'Please complete all fields and consent to be contacted.';
    return;
  }
  status.textContent = 'Thanks! Your message has been sent.';
  e.currentTarget.reset();
});

/* ----- Accessible focus for keyboard users ----- */
(function focusRing(){
  function handle(e){ if (e.key === 'Tab') document.body.classList.add('user-tabbing'); }
  window.addEventListener('keydown', handle, {once:true});
})();
