// דור קנה — portfolio. Content lives in data.js; this file only draws it.
(function () {
  const S = window.SITE;
  const $ = (s) => document.querySelector(s);
  const thumb = (id, w) => 'https://drive.google.com/thumbnail?id=' + id + '&sz=w' + (w || 640);
  const MEDIA = 'https://github.com/rodhank/personal-projects/releases/download/dorkane-media/';
  const LOCAL = { showcase: { t: 'שואוקייס — דור קנה', src: 'media/showcase.mp4' } };

  // ---------------- player (Google Drive preview for works, local file for the showcase)
  let list = [], idx = 0;
  function open(items, i) {
    list = items; idx = i;
    show();
    $('#player').hidden = false;
    document.body.style.overflow = 'hidden';
    const v = $('#heroVideo'); if (v) v.pause();
  }
  function show() {
    const it = list[idx];
    $('#playerTitle').textContent = it.t;
    const f = $('#frame');
    f.innerHTML = '';
    const drive = () => {
      f.innerHTML = '';
      const fr = document.createElement('iframe');
      fr.src = 'https://drive.google.com/file/d/' + it.id + '/preview';
      fr.allow = 'autoplay; fullscreen'; fr.allowFullscreen = true;
      f.appendChild(fr);
      $('#playerHelp').hidden = false;
    };
    const direct = it.drive_only ? null : (it.src || MEDIA + it.id + '.mp4');   // converted copy; Drive player if it isn't there yet
    $('#playerHelp').hidden = true;
    if (!it.src) $('#driveLink').href = 'https://drive.google.com/file/d/' + it.id + '/view';
    if (direct) {
      const v = document.createElement('video');
      v.src = direct; v.controls = true; v.autoplay = true; v.playsInline = true;
      if (!it.src) v.onerror = drive;   // direct copy missing: fall back to the Drive player
      f.appendChild(v);
    } else drive();
    $('#prevBtn').style.visibility = $('#nextBtn').style.visibility = list.length > 1 ? 'visible' : 'hidden';
  }
  function close() {
    $('#player').hidden = true; $('#frame').innerHTML = '';
    document.body.style.overflow = '';
    const v = $('#heroVideo'); if (v && !$('#page-home').hidden) v.play().catch(() => {});
  }
  $('#closeBtn').onclick = close;
  $('#player').addEventListener('click', (e) => { if (e.target.id === 'player') close(); });
  $('#nextBtn').onclick = () => { idx = (idx + 1) % list.length; show(); };
  $('#prevBtn').onclick = () => { idx = (idx - 1 + list.length) % list.length; show(); };
  document.addEventListener('keydown', (e) => {
    if ($('#player').hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') $('#nextBtn').click();
    if (e.key === 'ArrowRight') $('#prevBtn').click();
  });
  document.querySelectorAll('[data-play]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.play;
    if (k === 'tdreel') open([S.reel], 0); else open([LOCAL[k]], 0);
  }));

  // ---------------- cards
  function card(it, items, i, big) {
    const b = document.createElement('button');
    b.className = 'card fade';
    b.style.animationDelay = Math.min(i * 25, 500) + 'ms';
    const img = new Image();
    img.loading = 'lazy'; img.decoding = 'async'; img.alt = it.t;
    img.src = thumb(it.id, big ? 960 : 560);
    img.onerror = () => { img.style.visibility = 'hidden'; };
    b.appendChild(img);
    b.insertAdjacentHTML('beforeend', '<span class="playi"></span><span class="cap"></span>');
    b.querySelector('.cap').textContent = it.t;
    b.onclick = () => open(items, i);
    return b;
  }

  // Everything made with AI or based on AI, from all over the site: the film first, then the
  // AI Drive folder (S.ai, so it follows the sync), then AI works that live in other lists.
  // To add a work by hand, put its Drive id in AI_MORE.
  const AI_FILM = '1vb65cLfnFo1Gcm_NxBGef8_uoA472XfI';   // I dreamt I was a butterfly
  const AI_MORE = [
    '18CTVAG-pKz4JEXm2ya17Jy2tnElYZsIV',   // Mutations - Live AI Transformation
    '1hSfcwhF-A6_QimCzjc_fUVTylxdNo5cC',   // Mutations - Mixed AI Looks
    '1ScQWNAb5OL2yIaPzPlSgME2xwR5pyu9l',   // Picasso Portrait
    '10TvBIX8hO28uoqd081nZAugTTu2-qcLi',   // AI Props
    '144FMocAD-9Fd9xiyM7LeXhYiHsTDZU6M',   // Faces in Motion
    '1XYK5Hu4VdCIdMRUdoCQdNBskWtp0403G',   // AI with music 2
  ];
  const aiKey = (t) => t.toLowerCase().replace(/\bfinal\b/g, '').replace(/[^a-z0-9\u0590-\u05ff]/g, '');
  const AI_NAMES = {   // file names that need a nicer title
    aiwithmusic: 'AI with music', liquidfluo: 'Liquid fluo', memory8: 'Memory 8', aidrawings: 'AI drawings',
    aitalkwithbuttonlive: 'AI talk – button', aitalkwithvoicelive: 'AI talk – voice', facetracking: 'Face tracking',
    faceswap: 'Face swap', livefaceswap: 'Live face swap', liveshapeswap: 'Live shape swap', masks: 'Masks',
    canadiansamsonwithcredit: 'Canadian Samson', mutationsliveaitransformation: 'Mutations – Live AI transformation',
    mutationsmixedailooks: 'Mutations – Mixed AI looks', picassoportraitlivecubistlook: 'Picasso portrait – Live cubist look',
    aipropsinteractiveobjects: 'AI props – Interactive objects',
  };
  function aiWorks() {
    const every = S.td.concat(S.films), ai = S.ai || [];
    const movieFolder = ((S.aiFolders || {}).folders || []).find((f) => f.name.trim().toLowerCase() === 'movies');
    const movies = movieFolder ? movieFolder.works : [];
    const pool = S.films.filter((x) => x.id === AI_FILM)
      .concat(ai.filter((x) => movies.includes(x.id)), AI_MORE.map((id) => every.find((x) => x.id === id)).filter(Boolean),
        ai.filter((x) => !movies.includes(x.id)));
    const seen = new Set();   // the same work can sit in several Drive folders: show it once
    return pool.filter((x) => { const k = aiKey(x.t); return !seen.has(k) && seen.add(k); })
      .map((x) => Object.assign({}, x, { t: AI_NAMES[aiKey(x.t)] || x.t }));
  }

  // TouchDesigner page with simple filters
  const FILTERS = [
    ['sel', 'נבחרות', (x) => x.sel],
    ['all', 'הכל', () => true],
    ['interactive', 'Interactive', (x) => x.interactive === true],
    ['ai', 'AI', null],   // not only TouchDesigner: see aiWorks()
    ['sound', 'מגיב לסאונד', (x) => x.tag === 'sound'],
    ['abstract', 'אבסטרקט', (x) => x.tag === 'abstract'],
  ];
  const worksOf = (k) => k === 'ai' ? aiWorks() : S.td.filter(FILTERS.find((f) => f[0] === k)[2]);
  const LINKED = ['interactive', 'ai'];   // filters with an address of their own
  let filter = 'sel';
  function drawTd() {
    const chips = $('#tdChips'); chips.innerHTML = '';
    for (const [k, label] of FILTERS) {
      const c = document.createElement('button');
      c.className = 'chip' + (k === filter ? ' on' : '');
      c.innerHTML = label + '<span class="n"></span>';
      c.querySelector('.n').textContent = worksOf(k).length;
      c.onclick = () => {
        filter = k;
        history.replaceState(null, '', '#/touchdesigner' + (LINKED.includes(k) ? '/' + k : ''));
        drawTd();
      };
      chips.appendChild(c);
    }
    const items = worksOf(filter);
    const g = $('#tdGrid'); g.innerHTML = '';
    items.forEach((it, i) => g.appendChild(card(it, items, i)));
  }
  function drawVideo() {
    const films = S.films.filter((f) => f.kind === 'film'), shorts = S.films.filter((f) => f.kind !== 'film');
    const fg = $('#filmGrid'), sg = $('#shortGrid'); fg.innerHTML = sg.innerHTML = '';
    films.forEach((it, i) => fg.appendChild(card(it, films, i, true)));
    shorts.forEach((it, i) => sg.appendChild(card(it, shorts, i, true)));
    $('#shortHead').hidden = sg.hidden = !shorts.length;
    $('#filmHead').hidden = !shorts.length;
  }
  function drawAi() {
    const items = S.ai || [];
    const g = $('#aiGrid'); g.innerHTML = '';
    const byId = new Map(items.map(it => [it.id, it]));
    const addGrid = (parent, works) => {
      if (!works.length) return;
      const grid = document.createElement('div');
      grid.className = 'grid films';
      works.forEach((it, i) => grid.appendChild(card(it, works, i, true)));
      parent.appendChild(grid);
    };
    const drawFolder = (folder, parent, depth) => {
      const section = document.createElement('section');
      section.className = 'ai-folder' + (depth > 1 ? ' ai-subfolder' : '');
      const title = document.createElement('h' + Math.min(depth + 2, 6));
      title.className = 'ai-folder-title';
      title.dir = 'auto';
      title.textContent = folder.name;
      section.appendChild(title);
      addGrid(section, folder.works.map(id => byId.get(id)).filter(Boolean));
      folder.folders.forEach(child => drawFolder(child, section, depth + 1));
      parent.appendChild(section);
    };
    if (S.aiFolders) {
      addGrid(g, S.aiFolders.works.map(id => byId.get(id)).filter(Boolean));
      // Feature movies first on the site; leave the Drive order untouched.
      const isMovies = folder => folder.name.trim().toLowerCase() === 'movies';
      const folders = S.aiFolders.folders;
      folders.filter(isMovies).concat(folders.filter(folder => !isMovies(folder)))
        .forEach(folder => drawFolder(folder, g, 1));
    } else {
      addGrid(g, items);
    }
    $('#aiEmpty').hidden = items.length !== 0;
  }
  function drawChoices() {
    const pick = (arr, n) => arr.slice(0, n);
    const td = pick(S.td.filter((x) => x.sel), 6), vid = pick(S.films, 6);
    const ai = S.ai || [];
    const featured = ['1be82O7o85nLnswQd6ekn_pA598gLN42d', '1InBorrAL6tb9X_3EJOs7-h0VlYrw_u82'];
    const aiPicks = pick(featured.map(id => ai.find(it => it.id === id)).filter(Boolean)
      .concat(ai.filter(it => !featured.includes(it.id))), 6);
    for (const [el, arr] of [['#choiceTd', td], ['#choiceVideo', vid], ['#choiceAi', aiPicks]]) {
      const box = $(el);
      arr.forEach((it) => { const im = new Image(); im.loading = 'lazy'; im.alt = ''; im.onerror = () => { im.style.visibility = 'hidden'; }; im.src = thumb(it.id, 480); box.appendChild(im); });
    }
  }

  // ---------------- routing (#/touchdesigner, #/video, #/contact)
  const pages = ['home', 'touchdesigner', 'video', 'ai', 'contact'];
  let drawn = {};
  function route() {
    const h = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
    if (h === 'choose') return;
    const linked = LINKED.find((k) => h === 'touchdesigner/' + k);
    const p = linked ? 'touchdesigner' : (pages.includes(h) ? h : 'home');
    if (linked && filter !== linked) {
      filter = linked;
      drawn.td = 0;
    }
    pages.forEach((x) => { $('#page-' + x).hidden = x !== p; });
    document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === p));
    if (p === 'touchdesigner' && !drawn.td) { drawTd(); drawn.td = 1; }
    if (p === 'video' && !drawn.video) { drawVideo(); drawn.video = 1; }
    if (p === 'ai' && !drawn.ai) { drawAi(); drawn.ai = 1; }
    const v = $('#heroVideo');
    if (p === 'home') v.play().catch(() => {}); else v.pause();
    window.scrollTo(0, 0);
    solid();
  }
  function solid() { $('#top').classList.toggle('solid', window.scrollY > 40 || $('#page-home').hidden); }
  window.addEventListener('scroll', solid, { passive: true });
  window.addEventListener('hashchange', route);
  $('#year').textContent = new Date().getFullYear();
  drawChoices();
  route();
})();
