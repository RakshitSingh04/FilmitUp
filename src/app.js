// FILMITUP homepage interactions

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- intro: 3-2-1 film countdown (once per visit) ----
(function intro() {
  let seen = false;
  try { seen = sessionStorage.getItem('fiu-intro') === '1'; } catch {}
  if (seen || reduceMotion) { root.classList.add('ready'); return; }

  const el = document.createElement('div');
  el.className = 'intro-screen';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <button class="intro-skip" type="button">Skip</button>
    <div class="intro-ring">
      <svg viewBox="0 0 100 100">
        <line class="cross" x1="0" y1="50" x2="100" y2="50"/><line class="cross" x1="50" y1="0" x2="50" y2="100"/>
        <circle class="track" cx="50" cy="50" r="44"/><circle class="track" cx="50" cy="50" r="36"/>
        <circle class="sweep" cx="50" cy="50" r="44" pathLength="1"/>
      </svg>
      <div class="intro-num">3</div>
    </div>
    <div class="intro-word">FILMITUP</div>`;
  document.body.prepend(el);
  root.style.overflow = 'hidden';

  const num = $('.intro-num', el);
  let n = 3, done = false;
  const finish = () => {
    if (done) return;
    done = true;
    try { sessionStorage.setItem('fiu-intro', '1'); } catch {}
    el.classList.add('out');
    root.style.overflow = '';
    root.classList.add('ready');
    setTimeout(() => el.remove(), 900);
  };
  $('.sweep', el).addEventListener('animationiteration', () => { n -= 1; num.textContent = n; });
  $('.sweep', el).addEventListener('animationend', finish);
  $('.intro-skip', el).addEventListener('click', finish);
  setTimeout(finish, 3000); // safety net
})();

// ---- word-by-word headline reveal ----
function splitWords(el) {
  let i = 0;
  const wrap = text => text.split(/(\s+)/).map(part => {
    if (!part.trim()) return document.createTextNode(part);
    const w = document.createElement('span');
    w.className = 'w';
    w.innerHTML = `<span style="--i:${i++}"></span>`;
    w.firstChild.textContent = part;
    return w;
  });
  [...el.childNodes].forEach(node => {
    if (node.nodeType === 3) node.replaceWith(...wrap(node.textContent));
    else if (node.nodeName !== 'BR') {
      const w = document.createElement('span');
      w.className = 'w';
      const inner = document.createElement('span');
      inner.style.setProperty('--i', i++);
      node.replaceWith(w); w.append(inner); inner.append(node);
    }
  });
}
if (!reduceMotion) {
  const heads = $$('.display, .intro h2, .brands .head h2');
  heads.forEach(splitWords);
  const hio = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('words-in'); hio.unobserve(e.target); }
  }), { threshold: 0.3 });
  heads.forEach(h => hio.observe(h));
}

// ---- tickers ----
const top = $('#topTrack');
const topWords = ['Now booking 2027', 'Brand films', 'Reels', 'Social', 'Design', 'Web', 'Based in India'];
top.innerHTML = [...topWords, ...topWords].map(w => `<span>${w}</span><span>·</span>`).join('');
$$('.ticker .track').forEach(t => {
  const words = t.dataset.words.split('|');
  const once = words.map(w => `<span>${w}</span><span>✦</span>`).join('');
  t.innerHTML = once + once;
});

// ---- brand marquees ----
const brands = ['wedding-pulav.jpg', 'nazara.jpg', 'annpurna.jpg', 'tinkus.png', 'shreedhi.png', 'nm-group.png', 'hiranandani.jpg', 'kenys-salon.jpg', 'raagi.jpg', 'shot-story.jpg', 'ekdanteshwar.jpg', 'dr-joos.jpg', 'colors-packaging.jpg', 'yagana.jpg', 'vaayu.jpg', 'michelin.jpg', 'kaviha.jpg', 'sundowner.png'];
const logoRow = list => [...list, ...list].map(b => `<img src="/brands/${b}" alt="${b.split('.')[0].replace(/-/g, ' ')}" loading="lazy">`).join('');
$('#marquee1').innerHTML = logoRow(brands.slice(0, 9));
$('#marquee2').innerHTML = logoRow(brands.slice(9));

// ---- menu ----
const menu = $('#menu'), menuBtn = $('#menuBtn');
menuBtn.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
$$('#menu a').forEach(a => a.addEventListener('click', () => menu.classList.remove('open')));

// ---- reveal + counters ----
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (!e.isIntersecting) return;
  e.target.classList.add('in');
  const n = e.target.querySelector('[data-count]');
  if (n) {
    const target = +n.dataset.count, suffix = n.dataset.suffix || '', start = performance.now();
    const tick = now => {
      const p = Math.min((now - start) / 1400, 1);
      n.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  io.unobserve(e.target);
}), { threshold: 0.15 });
$$('.reveal').forEach(el => io.observe(el));

// ---- video cards ----
$$('.card').forEach(card => {
  const v = $('video', card), b = $('.play', card);
  card.addEventListener('mouseenter', () => { if (v.muted) v.play().catch(() => {}); });
  card.addEventListener('mouseleave', () => { if (v.muted) v.pause(); });
  b.addEventListener('click', () => {
    if (v.paused || v.muted) {
      $$('.card video').forEach(o => { if (o !== v) { o.pause(); o.muted = true; o.nextElementSibling.textContent = '▶'; } });
      v.muted = false; v.play(); b.textContent = '❚❚';
    } else { v.pause(); b.textContent = '▶'; }
  });
});

// ---- pause motion ----
$('#motion').addEventListener('click', function () {
  const p = document.body.classList.toggle('paused');
  this.textContent = p ? '▶ Play motion' : '⏸ Pause motion';
});

// ---- draggable stickers ----
$$('.sticker').forEach(el => {
  let sx, sy, ox = 0, oy = 0;
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId);
    sx = e.clientX - ox; sy = e.clientY - oy;
    el.style.zIndex = 10;
  });
  el.addEventListener('pointermove', e => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    ox = e.clientX - sx; oy = e.clientY - sy;
    el.style.transform = `translate(${ox}px, ${oy}px)`;
  });
});


// ---- toast ----
const toast = $('#toast');
let toastTimer;
function showToast(kind, msg) {
  toast.className = 'toast show ' + kind;
  toast.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4500);
}

// ---- contact form → Web3Forms ----
const form = $('#contactForm');
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (form.botcheck.checked) return;
  if (!form.reportValidity()) return;

  const btn = $('button[type=submit]', form);
  const label = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = 'Sending…';

  const data = Object.fromEntries(new FormData(form));
  data.services = $$('input[name=services]:checked', form).map(i => i.value).join(', ') || 'Not specified';
  delete data.botcheck;
  data.access_key = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY || '';

  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(data),
    });
    const out = await res.json();
    if (res.ok && out.success) {
      showToast('ok', "Sent! We'll get back to you within a day ✦");
      form.reset();
    } else {
      showToast('err', out.message || 'Something went wrong. Try WhatsApp?');
    }
  } catch {
    showToast('err', "Couldn't reach the server. Try WhatsApp?");
  } finally {
    btn.disabled = false;
    btn.innerHTML = label;
  }
});
