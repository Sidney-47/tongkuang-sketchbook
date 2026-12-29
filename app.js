/* 同框 · 应用逻辑（纯本地存储） */
(function () {
  'use strict';
  const D = window.DATA;
  const META_KEY = 'tongkuang_meta_v1';
  const DB_NAME = 'tongkuang_imgs_v1';
  const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

  /* ---------- 工具 ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const pad = n => String(n).padStart(2, '0');
  const dateStr = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const todayStr = () => dateStr(new Date());
  const dateAdd = (str, delta) => { const [y, m, d] = str.split('-').map(Number); const dt = new Date(y, m - 1, d + delta); return dateStr(dt); };
  const fmtShort = str => { const [, m, d] = str.split('-'); return Number(m) + '月' + Number(d) + '日'; };

  let toastTimer;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ---------- 图片存储：IndexedDB，失败降级 localStorage ---------- */
  const ImgDB = {
    db: null, ok: true, fallbackKey: 'tongkuang_img_fallback_v1',
    init() {
      return new Promise(resolve => {
        if (!window.indexedDB) { this.ok = false; return resolve(); }
        try {
          const req = indexedDB.open(DB_NAME, 1);
          req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('imgs')) req.result.createObjectStore('imgs'); };
          req.onsuccess = () => { this.db = req.result; resolve(); };
          req.onerror = () => { this.ok = false; resolve(); };
        } catch (e) { this.ok = false; resolve(); }
      });
    },
    put(key, val) {
      return new Promise((resolve, reject) => {
        if (!this.ok || !this.db) {
          try { const m = JSON.parse(localStorage.getItem(this.fallbackKey) || '{}'); m[key] = val; localStorage.setItem(this.fallbackKey, JSON.stringify(m)); resolve(); }
          catch (e) { reject(new Error('本机存储空间不足，请删掉一些旧素材或导出备份')); }
          return;
        }
        const tx = this.db.transaction('imgs', 'readwrite');
        tx.objectStore('imgs').put(val, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(new Error('保存图片失败'));
      });
    },
    get(key) {
      return new Promise(resolve => {
        if (!this.ok || !this.db) {
          try { resolve(JSON.parse(localStorage.getItem(this.fallbackKey) || '{}')[key] || null); } catch (e) { resolve(null); }
          return;
        }
        const tx = this.db.transaction('imgs', 'readonly');
        const req = tx.objectStore('imgs').get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    },
    del(key) {
      return new Promise(resolve => {
        if (!this.ok || !this.db) {
          try { const m = JSON.parse(localStorage.getItem(this.fallbackKey) || '{}'); delete m[key]; localStorage.setItem(this.fallbackKey, JSON.stringify(m)); } catch (e) {}
          return resolve();
        }
        const tx = this.db.transaction('imgs', 'readwrite');
        tx.objectStore('imgs').delete(key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    },
    async all() {
      const out = {};
      if (!this.ok || !this.db) {
        try { return JSON.parse(localStorage.getItem(this.fallbackKey) || '{}'); } catch (e) { return out; }
      }
      return new Promise(resolve => {
        const tx = this.db.transaction('imgs', 'readonly');
        const store = tx.objectStore('imgs');
        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
          const keys = keysReq.result;
          if (!keys.length) return resolve(out);
          const valReq = store.getAll();
          valReq.onsuccess = () => { keys.forEach((k, i) => { out[k] = valReq.result[i]; }); resolve(out); };
          valReq.onerror = () => resolve(out);
        };
        keysReq.onerror = () => resolve(out);
      });
    },
    async clear() {
      if (!this.ok || !this.db) { localStorage.removeItem(this.fallbackKey); return; }
      return new Promise(resolve => { const tx = this.db.transaction('imgs', 'readwrite'); tx.objectStore('imgs').clear(); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); });
    }
  };

  function compressImage(file, maxSide = 1000, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) return reject(new Error('请选择图片文件'));
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          let w = img.width, h = img.height;
          const s = Math.min(1, maxSide / Math.max(w, h));
          w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', quality));
        };
        img.onerror = () => reject(new Error('图片读取失败'));
        img.src = reader.result;
      };
      reader.onerror = () => reject(new Error('图片读取失败'));
      reader.readAsDataURL(file);
    });
  }

  /* ---------- 状态 ---------- */
  const DEFAULT = {
    refs: [], checkins: [], works: [], favSites: ['lineofaction', 'posemaker'],
    favThemes: [], extraWords: {}, stats: { dimCount: {} },
    settings: { dailyGoal: 3 }, pendingTheme: null,
    draftCheckin: { theme: '', mode: '速写', sheets: '3', minutes: '20', weak: [], note: '' }
  };

  const state = Object.assign({}, DEFAULT);
  const ui = {
    tab: 'ref', refKind: '全部', refCat: '全部', siteKind: '全部', structIdx: 0,
    drawMode: 'normal', currentDraw: null, calMonth: todayStr().slice(0, 7), wordsOpen: false,
    workFilter: '全部', workSearch: '', compare: [], tempImg: {}, uploadFor: null
  };

  function loadMeta() {
    try {
      const raw = localStorage.getItem(META_KEY);
      if (raw) Object.assign(state, JSON.parse(raw));
    } catch (e) { console.warn('读取本地数据失败', e); }
    // 合并默认字段，避免旧备份缺字段
    Object.keys(DEFAULT).forEach(k => { if (state[k] === undefined) state[k] = JSON.parse(JSON.stringify(DEFAULT[k])); });
    state.settings = Object.assign({}, DEFAULT.settings, state.settings || {});
    state.stats = Object.assign({}, DEFAULT.stats, state.stats || {});
    state.stats.dimCount = state.stats.dimCount || {};
    state.draftCheckin = Object.assign({}, DEFAULT.draftCheckin, state.draftCheckin || {});
    state.draftCheckin.weak = state.draftCheckin.weak || [];
    // 把自定义词合并进词库
    Object.keys(state.extraWords || {}).forEach(dim => {
      if (!D.THEME_DIMS[dim]) D.THEME_DIMS[dim] = [];
      (state.extraWords[dim] || []).forEach(w => { if (!D.THEME_DIMS[dim].includes(w)) D.THEME_DIMS[dim].push(w); });
    });
  }
  function saveMeta() {
    try { localStorage.setItem(META_KEY, JSON.stringify(state)); }
    catch (e) { toast('本机存储已满，建议先导出备份并清理旧图片'); }
  }

  async function hydrateImages(root) {
    const els = $$('img[data-img]', root || document);
    for (const el of els) {
      if (el.dataset.loaded) continue;
      const url = await ImgDB.get(el.dataset.img);
      if (url) { el.src = url; el.dataset.loaded = '1'; }
    }
  }

  /* ---------- 统计 ---------- */
  function streakDays() {
    const days = new Set(state.checkins.map(c => c.date));
    let d = todayStr();
    if (!days.has(d)) d = dateAdd(d, -1);
    let n = 0;
    while (days.has(d)) { n++; d = dateAdd(d, -1); }
    return n;
  }
  function totalSheets() { return state.checkins.reduce((a, c) => a + (Number(c.sheets) || 0), 0); }
  function totalMinutes() { return state.checkins.reduce((a, c) => a + (Number(c.minutes) || 0), 0); }
  function weakRank() {
    const map = {};
    state.checkins.forEach(c => (c.weak || []).forEach(w => { map[w] = (map[w] || 0) + 1; }));
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }
  function bumpDims(dims) {
    if (!dims || typeof dims !== 'object') return;
    Object.keys(dims).forEach(dim => {
      const word = dims[dim];
      if (!word) return;
      state.stats.dimCount[dim] = state.stats.dimCount[dim] || {};
      state.stats.dimCount[dim][word] = (state.stats.dimCount[dim][word] || 0) + 1;
    });
  }

  /* ---------- 主题抽签 ---------- */
  function drawTheme(mode) {
    mode = mode || 'normal';
    const counts = state.stats.dimCount || {};
    const dimNames = Object.keys(D.THEME_DIMS);
    const picked = {};
    dimNames.forEach(dim => {
      const list = D.THEME_DIMS[dim];
      const sorted = list.slice().sort((a, b) => ((counts[dim] || {})[a] || 0) - ((counts[dim] || {})[b] || 0));
      let pool = list;
      if (mode === 'push') pool = sorted.slice(0, Math.max(3, Math.ceil(list.length * 0.45)));
      else if (mode === 'easy') {
        const byUsed = list.slice().sort((a, b) => ((counts[dim] || {})[b] || 0) - ((counts[dim] || {})[a] || 0));
        pool = byUsed.slice(0, Math.max(3, Math.ceil(list.length * 0.55)));
      }
      picked[dim] = pool[Math.floor(Math.random() * pool.length)] || list[0];
    });
    const hints = [
      `「${picked['场景']}」的${picked['光线']}里，两人${picked['关系']}，空气里停着${picked['情绪']}。`,
      `${picked['场景']}，${picked['光线']}落在${picked['关系']}的间隙里，谁都没先开口。`,
      `这一刻的${picked['场景']}，${picked['情绪']}被${picked['光线']}慢慢铺开，两个人${picked['关系']}。`,
      `「${picked['场景']}」里，${picked['光线']}把${picked['情绪']}照得很轻，两个人${picked['关系']}。`
    ];
    return {
      id: uid(), mode, dims: picked,
      title: picked['场景'] + ' · ' + picked['情绪'],
      hint: hints[Math.floor(Math.random() * hints.length)],
      stamp: Date.now()
    };
  }

  /* ---------- 渲染入口 ---------- */
  function render() {
    $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === ui.tab));
    const root = $('#view-root');
    if (ui.tab === 'ref') root.innerHTML = renderRef();
    else if (ui.tab === 'inspire') root.innerHTML = renderInspire();
    else if (ui.tab === 'checkin') root.innerHTML = renderCheckin();
    else root.innerHTML = renderWorks();
    $('#streak-num').textContent = streakDays();
    hydrateImages(root);
  }
  function switchTab(tab) {
    ui.tab = tab; render();
    $('#view-root').scrollTop = 0;
    window.scrollTo(0, 0);
  }

  /* ---------- 参考页 ---------- */
  function renderRef() {
    const sites = D.SITES.filter(s => {
      if (ui.siteKind === '★ 收藏') return state.favSites.includes(s.id);
      if (ui.siteKind === '全部') return true;
      return s.kinds.includes(ui.siteKind);
    });
    const siteChips = D.SITE_KINDS.map(k => `<button class="chip soft ${ui.siteKind === k ? 'active' : ''}" data-act="site-kind" data-v="${esc(k)}">${esc(k)}</button>`).join('');
    const siteCards = sites.length ? sites.map(s => {
      const fav = state.favSites.includes(s.id);
      return `<div class="site-card">
        <div class="site-icon" style="background:var(--${s.tone}-soft);color:var(--${s.tone})">${s.icon}</div>
        <div class="site-body">
          <div class="site-name">${esc(s.name)} <span class="badge ${s.tone}">${esc(s.free)}</span></div>
          <div class="site-desc">${esc(s.desc)}</div>
          <div class="site-meta">${s.tags.map(t => `<span class="mini" style="background:var(--soft);padding:2px 7px;border-radius:6px">${esc(t)}</span>`).join('')}</div>
        </div>
        <div class="site-acts">
          <button class="icon-btn ${fav ? 'on' : ''}" data-act="fav-site" data-id="${s.id}" title="收藏置顶">${fav ? '★' : '☆'}</button>
          <a class="open-link" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">打开 ↗</a>
        </div>
      </div>`;
    }).join('') : `<div class="empty"><span class="em">☆</span>还没有收藏的网站，点一下星星把常用站放进来吧</div>`;

    const structCards = D.STRUCT_CARDS.map((c, i) => `
      <button class="struct-card" data-act="struct" data-i="${i}">
        ${c.svg}
        <div class="cap">${esc(c.name)}<small>${esc(c.sub)}</small></div>
      </button>`).join('');

    const cats = ['全部', '姿势', '手部', '脚部', '双人互动', '结构'];
    const catChips = cats.map(c => `<button class="chip ${ui.refCat === c ? 'active' : ''}" data-act="ref-cat" data-v="${esc(c)}">${esc(c)}</button>`).join('');
    const refs = state.refs.filter(r => ui.refCat === '全部' || r.cat === ui.refCat).slice().reverse();
    const refHTML = refs.length ? `<div class="ref-grid">${refs.map(r => `
      <div class="ref-item">
        <img class="ref-thumb" data-img="ref:${esc(r.id)}" src="${PIXEL}" alt="${esc(r.title)}" data-act="view-ref" data-id="${esc(r.id)}">
        <button class="ref-del" data-act="del-ref" data-id="${esc(r.id)}" title="删除">×</button>
        <div class="ref-info"><div class="ref-title">${esc(r.title)}</div><div class="ref-sub">${esc(r.cat)} · ${fmtShort(r.date)}</div></div>
      </div>`).join('')}</div>` :
      `<div class="empty"><span class="em">＋</span>把自己攒的姿势图、手部照片、喜欢的线稿放进来<br>会按分类收好，随时对照着画</div>`;

    return `
      <div class="section-head"><div class="section-title"><span class="dot"></span>专业姿势参考站</div><span class="section-note">${D.SITES.length} 个已核实</span></div>
      <div class="chips">${siteChips}</div>
      ${siteCards}
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--lav)"></span>结构速查卡</div><span class="section-note">点击看讲解</span></div>
      <div class="struct-grid">${structCards}</div>
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--mint)"></span>我的素材库</div>
        <button class="btn btn-soft btn-sm" data-act="add-ref">＋ 补充素材</button></div>
      <div class="chips">${catChips}</div>
      ${refHTML}
      <p class="mini" style="margin:14px 4px 0;line-height:1.6">小提醒：外部网站的图片版权归原作者，仅作个人练习参考；自己上传的素材只存在这台设备上，不会上传网络。</p>
    `;
  }

  /* ---------- 灵感页 ---------- */
  function renderInspire() {
    const draw = ui.currentDraw || drawTheme('normal');
    if (!ui.currentDraw) ui.currentDraw = draw;
    const modeLabel = { normal: '今日灵感', easy: '轻松热身', push: '跳出舒适圈' }[ui.drawMode];
    const chips = Object.entries(draw.dims).map(([k, v]) => `<span>${esc(k)} · ${esc(v)}</span>`).join('');
    const seedCards = D.SEED_THEMES.map((s, i) => `
      <button class="seed-card" data-act="seed" data-i="${i}">
        <div class="st">${esc(s.title)}</div>
        <div class="sd">${esc(s.hint)}</div>
      </button>`).join('');
    const dimBlocks = Object.entries(D.THEME_DIMS).map(([dim, list]) => `
      <div class="dim-block">
        <div class="dim-head"><span class="dim-name">${esc(dim)}</span><button class="link-btn" data-act="add-word" data-dim="${esc(dim)}">＋ 加词</button></div>
        <div class="dim-words">${list.map(w => `<span class="word-tag ${(state.extraWords[dim] || []).includes(w) ? 'new' : ''}">${esc(w)}</span>`).join('')}</div>
      </div>`).join('');
    const favs = state.favThemes.length ? state.favThemes.slice().reverse().map(t => `
      <div class="fav-theme">
        <div class="ft">${esc(t.text)}</div>
        <div class="btn-row"><button class="btn btn-ghost btn-sm" data-act="use-fav" data-id="${esc(t.id)}">画它</button>
        <button class="icon-btn" data-act="del-fav" data-id="${esc(t.id)}">×</button></div>
      </div>`).join('') : `<div class="empty"><span class="em">♡</span>遇到想画的主题就点「收藏」，攒成自己的题库</div>`;

    return `
      <div class="draw-card ${ui.drawMode === 'easy' ? 'easy' : ui.drawMode === 'push' ? 'push' : ''}">
        <div class="draw-label">${modeLabel}</div>
        <div class="draw-title">${esc(draw.title)}</div>
        <div class="draw-chips">${chips}</div>
        <div class="draw-hint">${esc(draw.hint)}</div>
        <div class="draw-actions" style="margin-top:14px">
          <button class="btn btn-white" data-act="draw-again">↻ 换一题</button>
          <button class="btn btn-trans" data-act="fav-draw">♡ 收藏</button>
          <button class="btn btn-trans" data-act="start-draw">去画 →</button>
        </div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="dim-head"><span class="dim-name">抽题模式</span><span class="mini">选「跳出舒适圈」会优先抽你没练过的词</span></div>
        <div class="picker">
          <button class="pick ${ui.drawMode === 'easy' ? 'on' : ''}" data-act="draw-mode" data-v="easy">轻松热身</button>
          <button class="pick ${ui.drawMode === 'normal' ? 'on' : ''}" data-act="draw-mode" data-v="normal">随机灵感</button>
          <button class="pick ${ui.drawMode === 'push' ? 'on' : ''}" data-act="draw-mode" data-v="push">跳出舒适圈</button>
        </div>
      </div>
      <div class="section-head"><div class="section-title"><span class="dot"></span>精选主题种子</div><span class="section-note">点一下直接用</span></div>
      <div class="seed-grid">${seedCards}</div>
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--lav)"></span>我的收藏主题</div><span class="section-note">${state.favThemes.length} 个</span></div>
      ${favs}
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--mint)"></span>主题词库</div>
        <button class="link-btn" data-act="toggle-words">${ui.wordsOpen ? '收起词库 ▴' : '展开词库 ▾（可加词）'}</button></div>
      ${ui.wordsOpen ? `<div class="card">${dimBlocks}</div>` : ''}
    `;
  }

  /* ---------- 打卡页 ---------- */
  function renderCal() {
    const [y, m] = ui.calMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const days = new Date(y, m, 0).getDate();
    const blank = first.getDay();
    const byDate = {};
    state.checkins.forEach(c => { byDate[c.date] = (byDate[c.date] || 0) + (Number(c.sheets) || 0); });
    let out = ['日', '一', '二', '三', '四', '五', '六'].map(d => `<div class="cal-dow">${d}</div>`).join('');
    for (let i = 0; i < blank; i++) out += `<div class="cal-cell blank"></div>`;
    const today = todayStr();
    for (let d = 1; d <= days; d++) {
      const key = `${y}-${pad(m)}-${pad(d)}`;
      const n = byDate[key] || 0;
      const lv = n === 0 ? '' : n <= 3 ? 'l1' : n <= 8 ? 'l2' : 'l3';
      out += `<div class="cal-cell ${lv} ${key === today ? 'today' : ''}" title="${key}：${n} 张"><span>${d}</span>${n ? `<span class="cd">${n}张</span>` : ''}</div>`;
    }
    return `
      <div class="cal-head"><div class="cal-title">${y} 年 ${m} 月 · 练习日历</div>
        <div class="cal-nav"><button class="btn btn-ghost btn-sm" data-act="cal-prev">‹</button><button class="btn btn-ghost btn-sm" data-act="cal-next">›</button></div></div>
      <div class="cal-grid">${out}</div>
      <div class="cal-legend">少 <i style="background:var(--soft)"></i><i style="background:#f9d7e1"></i><i style="background:#efadc1"></i><i style="background:#df7d9b"></i> 多</div>
    `;
  }

  function renderCheckin() {
    const d = state.draftCheckin;
    const weakList = ['人体动态', '手部', '脚部', '透视', '表情', '衣褶', '构图', '上色'];
    const weakPicks = weakList.map(w => `<button class="pick mint ${d.weak.includes(w) ? 'on' : ''}" data-act="draft-weak" data-v="${esc(w)}">${esc(w)}</button>`).join('');
    const modes = ['速写', '结构练习', '临摹参考', '完整创作'];
    const modePicks = modes.map(m => `<button class="pick ${d.mode === m ? 'on' : ''}" data-act="draft-mode" data-v="${esc(m)}">${esc(m)}</button>`).join('');
    const goal = Number(state.settings.dailyGoal) || 3;
    const todaySheets = state.checkins.filter(c => c.date === todayStr()).reduce((a, c) => a + (Number(c.sheets) || 0), 0);
    const pct = Math.min(100, Math.round(todaySheets / goal * 100));

    const ranking = weakRank();
    const weakHTML = ranking.length ? ranking.slice(0, 5).map(([name, n]) => `
      <div class="weak-row"><div class="weak-name">${esc(name)}</div>
        <div class="weak-bar"><i style="width:${Math.round(n / ranking[0][1] * 100)}%"></i></div>
        <div class="weak-count">${n}次</div></div>`).join('') + `
        <div class="card-flat card" style="padding:10px 12px;margin-top:10px">
          <div class="mini" style="font-weight:700;color:var(--accent-dark);margin-bottom:3px">针对最常卡住的「${esc(ranking[0][0])}」</div>
          <div class="tiny muted">${esc(D.WEAK_TIPS[ranking[0][0]] || '多画几组，慢慢就会顺手。')}</div>
        </div>` :
      `<div class="empty" style="padding:18px"><span class="em">✎</span>打卡时标一下卡在哪，这里会帮你找出最值得练的薄弱环节</div>`;

    const logs = state.checkins.slice().sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).slice(0, 30).map(c => `
      <div class="log-item">
        <div class="log-date"><b>${Number(c.date.slice(8))}</b><span>${Number(c.date.slice(5, 7))}月</span></div>
        <div class="log-body">
          <div class="log-title">${esc(c.theme || '自由练习')}</div>
          <div class="log-meta">${esc(c.mode)} · ${c.sheets} 张 · ${c.minutes} 分钟</div>
          ${(c.weak && c.weak.length) ? `<div class="log-tags">${c.weak.map(w => `<span class="badge gray">卡在：${esc(w)}</span>`).join('')}</div>` : ''}
          ${c.note ? `<div class="log-note">${esc(c.note)}</div>` : ''}
        </div>
        <button class="icon-btn" style="width:26px;height:26px;font-size:12px" data-act="del-checkin" data-id="${esc(c.id)}" title="删除">×</button>
      </div>`).join('') || `<div class="empty"><span class="em">✦</span>还没有打卡记录，今天画一张就算开始</div>`;

    return `
      <div class="stat-hero">
        <div class="stat-box"><div class="stat-num">${streakDays()}</div><div class="stat-lab">连续天数</div></div>
        <div class="stat-box"><div class="stat-num mint">${totalSheets()}</div><div class="stat-lab">累计张数</div></div>
        <div class="stat-box"><div class="stat-num lav">${Math.round(totalMinutes() / 60 * 10) / 10}h</div><div class="stat-lab">累计时长</div></div>
      </div>
      <div class="card">
        <div class="dim-head"><span class="dim-name">今日目标 · ${todaySheets}/${goal} 张</span>
          <button class="link-btn" data-act="set-goal">调整目标</button></div>
        <div class="weak-bar" style="height:9px"><i style="width:${pct}%;background:linear-gradient(90deg,#f0b6c6,#d96c87)"></i></div>
      </div>
      <div class="section-head"><div class="section-title"><span class="dot"></span>今日打卡</div><span class="section-note">${fmtShort(todayStr())}</span></div>
      <form class="card" data-form="checkin">
        <div class="field"><label for="ci-theme">今天画了什么 / 主题</label>
          <input class="input" id="ci-theme" name="theme" value="${esc(d.theme)}" placeholder="比如：雨夜告别 · 撑伞背影，或自由练习"></div>
        <div class="field"><label>练习形式</label><div class="picker">${modePicks}</div></div>
        <div class="form-grid">
          <div class="field"><label for="ci-sheets">完成张数</label><input class="input" id="ci-sheets" name="sheets" type="number" min="0" max="99" value="${esc(d.sheets)}"></div>
          <div class="field"><label for="ci-minutes">用时（分钟）</label><input class="input" id="ci-minutes" name="minutes" type="number" min="0" max="999" value="${esc(d.minutes)}"></div>
        </div>
        <div class="field"><label>今日卡点</label><div class="picker">${weakPicks}</div></div>
        <div class="field"><label for="ci-note">一句话复盘</label>
          <textarea class="textarea" id="ci-note" name="note" placeholder="哪里终于画顺了？哪里还想再练练？">${esc(d.note)}</textarea></div>
        <div class="field"><label>附一张今天的成果（可选）</label>
          <div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" data-act="pick-image" data-for="checkin">＋ 选图片</button>
            ${ui.tempImg.checkin ? '<button class="btn btn-ghost btn-sm" type="button" data-act="clear-image" data-for="checkin">移除</button>' : ''}</div>
          ${ui.tempImg.checkin ? `<img id="preview-checkin" src="${ui.tempImg.checkin}" style="width:100%;max-height:220px;object-fit:contain;border-radius:12px;margin-top:8px;background:var(--soft)">` : ''}
        </div>
        <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--ink2);margin-bottom:12px">
          <input type="checkbox" id="ci-to-works" ${ui.tempImg.checkin ? 'checked' : ''}> 同时放进「作品展示」
        </label>
        <button class="btn btn-primary btn-block" type="submit">✓ 完成今日打卡</button>
      </form>
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--mint)"></span>打卡日历</div></div>
      <div class="card">${renderCal()}</div>
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--lav)"></span>薄弱项雷达</div><span class="section-note">累计统计</span></div>
      <div class="card">${weakHTML}</div>
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--amber)"></span>练习足迹</div><span class="section-note">最近 30 条</span></div>
      <div class="card">${logs}</div>
    `;
  }

  /* ---------- 作品页 ---------- */
  function renderWorks() {
    let list = state.works.slice().reverse();
    if (ui.workFilter !== '全部') list = list.filter(w => w.status === ui.workFilter);
    if (ui.workSearch.trim()) {
      const q = ui.workSearch.trim().toLowerCase();
      list = list.filter(w => (w.title + ' ' + (w.theme || '') + ' ' + (w.tags || []).join(' ')).toLowerCase().includes(q));
    }
    const filters = ['全部', '完成', '草稿'].map(f => `<button class="chip ${ui.workFilter === f ? 'active' : ''}" data-act="work-filter" data-v="${esc(f)}">${esc(f)}</button>`).join('');
    const grid = list.length ? `<div class="work-grid">${list.map(w => `
      <div class="work-card">
        <button class="pick-compare ${ui.compare.includes(w.id) ? 'on' : ''}" data-act="toggle-compare" data-id="${esc(w.id)}" title="加入成长对比">${ui.compare.includes(w.id) ? '✓' : '＋'}</button>
        <img class="work-thumb" data-img="work:${esc(w.id)}" src="${PIXEL}" alt="${esc(w.title)}" data-act="view-work" data-id="${esc(w.id)}">
        <div class="work-cap">
          <div class="work-title">${esc(w.title)}</div>
          <div class="work-sub"><span>${fmtShort(w.date)}</span><span class="badge ${w.status === '完成' ? 'mint' : 'amber'}">${esc(w.status)}</span></div>
        </div>
      </div>`).join('')}</div>` :
      `<div class="empty"><span class="em">🖼</span>把画好的作品放进来吧<br>过一个月再翻，会明显看到自己的变化</div>`;

    const compareBar = ui.compare.length ? `<div class="compare-bar"><span>成长对比已选 ${ui.compare.length}/2</span>
      <div class="btn-row"><button class="btn btn-sm btn-soft" data-act="do-compare" ${ui.compare.length < 2 ? 'disabled style="opacity:.5"' : ''}>并排看看</button>
      <button class="btn btn-sm btn-ghost" data-act="clear-compare">清空</button></div></div>` : '';

    return `
      <div class="hero-tip" style="background:linear-gradient(135deg,#e7f5f0 0%,#f0ecfa 100%);border-color:#e3e0f2">
        <h3>你的成长画廊 ✿</h3>
        <p>点左上角 ＋ 选两张作品，就能并排对比前后的变化；画得潦草也值得收进来。</p>
      </div>
      <div class="section-head"><div class="section-title"><span class="dot"></span>作品展示</div>
        <button class="btn btn-primary btn-sm" data-act="add-work">＋ 上传作品</button></div>
      <div class="chips">${filters}</div>
      <input class="input" id="work-search" value="${esc(ui.workSearch)}" placeholder="按标题、主题或标签搜索…" style="margin-bottom:10px">
      ${compareBar}
      ${grid}
      <div class="section-head"><div class="section-title"><span class="dot" style="background:var(--mint)"></span>数据备份</div></div>
      <div class="backup-box">
        <div class="tiny muted" style="margin-bottom:9px">记录与图片只存在这台设备的浏览器里。换手机或清理浏览器前，记得导出一份备份。</div>
        <div class="btn-row">
          <button class="btn btn-ghost btn-sm" data-act="export-data">↓ 导出备份</button>
          <button class="btn btn-ghost btn-sm" data-act="import-data">↑ 恢复备份</button>
        </div>
      </div>
    `;
  }

  /* ---------- 弹层 ---------- */
  function openModal(html) {
    const layer = $('#modal-layer');
    layer.innerHTML = `<div class="modal-sheet"><div class="modal-handle"></div>${html}</div>`;
    layer.hidden = false;
    hydrateImages(layer);
  }
  function closeModal() { const l = $('#modal-layer'); l.hidden = true; l.innerHTML = ''; }
  function modalHead(title) {
    return `<div class="modal-head"><div class="modal-title">${esc(title)}</div><button class="modal-close" data-act="close-modal">×</button></div>`;
  }

  function showStruct(idx) {
    const c = D.STRUCT_CARDS[idx];
    openModal(`${modalHead(c.name)}
      <div class="struct-detail">${c.svg}</div>
      <div class="card" style="margin-bottom:12px"><div style="font-weight:700;margin-bottom:6px">怎么用它</div><div class="muted" style="font-size:12.5px;line-height:1.7">${esc(c.intro)}</div></div>
      <div class="btn-row">
        <button class="btn btn-ghost" data-act="struct" data-i="${(idx - 1 + D.STRUCT_CARDS.length) % D.STRUCT_CARDS.length}">‹ 上一张</button>
        <button class="btn btn-ghost" style="flex:1" data-act="struct" data-i="${(idx + 1) % D.STRUCT_CARDS.length}">下一张 ›</button>
      </div>`);
  }

  function showImageModal(key, title, sub) {
    openModal(`${modalHead(title)}
      <img class="big-img" data-img="${esc(key)}" src="${PIXEL}" alt="${esc(title)}">
      ${sub ? `<div class="tiny muted" style="margin-bottom:12px">${esc(sub)}</div>` : ''}`);
  }

  function showAddRef() {
    ui.tempImg.ref = null;
    openModal(`${modalHead('补充我的素材')}
      <form data-form="ref">
        <div class="field"><label>选择图片</label>
          <div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" data-act="pick-image" data-for="ref">＋ 从相册选图</button>
            <button class="btn btn-ghost btn-sm" type="button" data-act="clear-image" data-for="ref" style="display:none" id="ref-clear">移除</button></div>
          <div id="preview-ref"></div></div>
        <div class="field"><label for="rf-title">素材名称</label><input class="input" id="rf-title" name="title" placeholder="比如：双手交握 / 回眸站姿" required></div>
        <div class="field"><label>分类</label>
          <div class="picker" id="ref-cat-picker">
            ${['姿势', '手部', '脚部', '双人互动', '结构'].map((c, i) => `<button type="button" class="pick ${i === 0 ? 'on' : ''}" data-act="pick-cat" data-v="${esc(c)}">${esc(c)}</button>`).join('')}
          </div></div>
        <div class="field"><label for="rf-note">备注（可选）</label><input class="input" id="rf-note" name="note" placeholder="记一下要留意的关节、透视…"></div>
        <button class="btn btn-primary btn-block" type="submit">保存素材</button>
      </form>`);
    ui.refFormCat = '姿势';
  }

  function showWorkForm(work) {
    ui.tempImg.work = null;
    const w = work || { title: '', theme: '', status: '完成', tags: [], date: todayStr(), note: '' };
    openModal(`${modalHead(work ? '编辑作品' : '上传作品')}
      <form data-form="work" data-id="${esc(work ? work.id : '')}">
        <div class="field"><label>作品图片</label>
          <div class="btn-row"><button class="btn btn-ghost btn-sm" type="button" data-act="pick-image" data-for="work">＋ 选择图片</button>
            ${work ? `<button class="btn btn-ghost btn-sm" type="button" data-act="clear-image" data-for="work">移除</button>` : ''}</div>
          <div id="preview-work">${work ? `<img class="big-img" style="margin-top:8px" data-img="work:${esc(work.id)}" src="${PIXEL}" alt="当前作品">` : ''}</div></div>
        <div class="field"><label for="wk-title">作品标题</label><input class="input" id="wk-title" name="title" value="${esc(w.title)}" placeholder="给这张画起个名字" required></div>
        <div class="form-grid">
          <div class="field"><label for="wk-date">日期</label><input class="input" id="wk-date" name="date" type="date" value="${esc(w.date)}"></div>
          <div class="field"><label for="wk-status">状态</label><select class="select" id="wk-status" name="status"><option ${w.status === '完成' ? 'selected' : ''}>完成</option><option ${w.status === '草稿' ? 'selected' : ''}>草稿</option></select></div>
        </div>
        <div class="field"><label for="wk-theme">关联主题</label><input class="input" id="wk-theme" name="theme" value="${esc(w.theme || '')}" placeholder="比如：雨夜告别"></div>
        <div class="field"><label for="wk-tags">标签（用空格或逗号分开）</label><input class="input" id="wk-tags" name="tags" value="${esc((w.tags || []).join(' '))}" placeholder="双人 手势 逆光"></div>
        <div class="field"><label for="wk-note">画后记</label><textarea class="textarea" id="wk-note" name="note" placeholder="满意的地方、下次想改进的地方…">${esc(w.note || '')}</textarea></div>
        <button class="btn btn-primary btn-block" type="submit">${work ? '保存修改' : '放进画廊'}</button>
      </form>`);
  }

  function showWorkDetail(id) {
    const w = state.works.find(x => x.id === id);
    if (!w) return;
    openModal(`${modalHead(w.title)}
      <img class="big-img" data-img="work:${esc(w.id)}" src="${PIXEL}" alt="${esc(w.title)}">
      <div class="card" style="margin-bottom:10px">
        <div class="btn-row" style="margin-bottom:8px">
          <span class="badge ${w.status === '完成' ? 'mint' : 'amber'}">${esc(w.status)}</span>
          <span class="badge gray">${fmtShort(w.date)}</span>
          ${w.theme ? `<span class="badge pink">${esc(w.theme)}</span>` : ''}
        </div>
        ${(w.tags || []).length ? `<div class="btn-row" style="margin-bottom:8px">${w.tags.map(t => `<span class="mini" style="background:var(--soft);padding:2px 8px;border-radius:6px">#${esc(t)}</span>`).join('')}</div>` : ''}
        ${w.note ? `<div class="tiny muted" style="line-height:1.6">${esc(w.note)}</div>` : ''}
      </div>
      <div class="btn-row">
        <button class="btn btn-ghost" style="flex:1" data-act="edit-work" data-id="${esc(w.id)}">编辑</button>
        <button class="btn btn-ghost" style="flex:1" data-act="download-img" data-key="work:${esc(w.id)}" data-name="${esc(w.title)}">保存图片</button>
        <button class="btn btn-ghost" data-act="del-work" data-id="${esc(w.id)}">删除</button>
      </div>`);
  }

  function showCompare() {
    const [a, b] = ui.compare.map(id => state.works.find(w => w.id === id)).filter(Boolean);
    if (!a || !b) return toast('请先选两张作品');
    const [early, late] = a.date <= b.date ? [a, b] : [b, a];
    openModal(`${modalHead('成长对比')}
      <div class="compare-pair">
        <figure><img data-img="work:${esc(early.id)}" src="${PIXEL}" alt="${esc(early.title)}"><figcaption>${fmtShort(early.date)}<br>${esc(early.title)}</figcaption></figure>
        <figure><img data-img="work:${esc(late.id)}" src="${PIXEL}" alt="${esc(late.title)}"><figcaption>${fmtShort(late.date)}<br>${esc(late.title)}</figcaption></figure>
      </div>
      <div class="card" style="margin-top:12px"><div class="tiny muted">相隔 ${Math.max(0, Math.round((new Date(late.date) - new Date(early.date)) / 86400000))} 天。看看动态线、体块和手部是不是比从前更稳了？给自己记一笔吧。</div></div>`);
  }

  /* ---------- 交互 ---------- */
  document.addEventListener('click', async e => {
    const tabBtn = e.target.closest('.tab');
    if (tabBtn) return switchTab(tabBtn.dataset.tab);
    if (e.target.id === 'modal-layer') return closeModal();
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id, v = el.dataset.v;

    switch (act) {
      case 'close-modal': closeModal(); break;
      case 'site-kind': ui.siteKind = v; render(); break;
      case 'fav-site': {
        const i = state.favSites.indexOf(id);
        if (i >= 0) state.favSites.splice(i, 1); else state.favSites.push(id);
        saveMeta(); render(); toast(i >= 0 ? '已取消收藏' : '已收藏到 ★');
        break;
      }
      case 'struct': showStruct(Number(el.dataset.i)); break;
      case 'ref-cat': ui.refCat = v; render(); break;
      case 'add-ref': showAddRef(); break;
      case 'pick-cat': {
        ui.refFormCat = v;
        $$('#ref-cat-picker .pick').forEach(b => b.classList.toggle('on', b.dataset.v === v));
        break;
      }
      case 'pick-image': ui.uploadFor = el.dataset.for; $('#file-input').accept = 'image/*'; $('#file-input').value = ''; $('#file-input').click(); break;
      case 'clear-image': {
        const k = el.dataset.for; ui.tempImg[k] = null;
        const box = $('#preview-' + k); if (box) box.innerHTML = '';
        if (k === 'checkin') render();
        break;
      }
      case 'view-ref': {
        const r = state.refs.find(x => x.id === id);
        if (r) showImageModal('ref:' + id, r.title, `${r.cat} · ${fmtShort(r.date)}${r.note ? ' · ' + r.note : ''}`);
        break;
      }
      case 'del-ref': {
        if (!confirm('删除这条素材？')) break;
        state.refs = state.refs.filter(x => x.id !== id);
        await ImgDB.del('ref:' + id); saveMeta(); render(); closeModal(); toast('已删除');
        break;
      }
      case 'toggle-words': ui.wordsOpen = !ui.wordsOpen; render(); break;
      case 'draw-mode': ui.drawMode = v; ui.currentDraw = drawTheme(v); render(); break;
      case 'draw-again': ui.currentDraw = drawTheme(ui.drawMode); render(); break;
      case 'fav-draw': {
        const d = ui.currentDraw;
        if (state.favThemes.some(t => t.text === d.title)) return toast('已经收藏过啦');
        state.favThemes.push({ id: uid(), text: d.title, dims: d.dims, hint: d.hint });
        saveMeta(); render(); toast('已收藏主题 ♡');
        break;
      }
      case 'start-draw': {
        const d = ui.currentDraw;
        state.pendingTheme = d.title + '（' + d.dims['关系'] + ' · ' + d.dims['光线'] + '）';
        state.draftCheckin.theme = state.pendingTheme;
        state.draftCheckin.dims = d.dims;
        saveMeta(); switchTab('checkin'); toast('主题已填入今日打卡，开画吧！');
        break;
      }
      case 'seed': {
        const s = D.SEED_THEMES[Number(el.dataset.i)];
        ui.currentDraw = { id: uid(), mode: 'seed', title: s.title, hint: s.hint, dims: Object.fromEntries(Object.keys(D.THEME_DIMS).map((k, i) => [k, s.dims[i]])) };
        render(); toast('已选用「' + s.title + '」');
        break;
      }
      case 'use-fav': {
        const t = state.favThemes.find(x => x.id === id);
        if (!t) break;
        state.draftCheckin.theme = t.text; state.draftCheckin.dims = t.dims;
        saveMeta(); switchTab('checkin'); toast('已填入今日打卡');
        break;
      }
      case 'del-fav': state.favThemes = state.favThemes.filter(x => x.id !== id); saveMeta(); render(); break;
      case 'add-word': {
        const dim = el.dataset.dim;
        const word = prompt('给「' + dim + '」加一个新词（用逗号可一次加多个）');
        if (!word || !word.trim()) break;
        const words = word.split(/[,，、\s]+/).map(s => s.trim()).filter(Boolean);
        state.extraWords[dim] = state.extraWords[dim] || [];
        words.forEach(w => { if (!D.THEME_DIMS[dim].includes(w)) { D.THEME_DIMS[dim].push(w); state.extraWords[dim].push(w); } });
        saveMeta(); render(); toast('已加入 ' + words.length + ' 个新词');
        break;
      }
      case 'draft-weak': {
        const arr = state.draftCheckin.weak;
        const i = arr.indexOf(v);
        if (i >= 0) arr.splice(i, 1); else arr.push(v);
        saveMeta(); render();
        break;
      }
      case 'draft-mode': state.draftCheckin.mode = v; saveMeta(); render(); break;
      case 'set-goal': {
        const g = prompt('每天想画几张？', String(state.settings.dailyGoal));
        if (g && Number(g) > 0) { state.settings.dailyGoal = Math.min(99, Number(g)); saveMeta(); render(); }
        break;
      }
      case 'cal-prev': case 'cal-next': {
        const [y, m] = ui.calMonth.split('-').map(Number);
        const dt = new Date(y, m - 1 + (act === 'cal-prev' ? -1 : 1), 1);
        ui.calMonth = dt.getFullYear() + '-' + pad(dt.getMonth() + 1);
        render(); break;
      }
      case 'del-checkin': {
        if (!confirm('删除这条打卡记录？')) break;
        state.checkins = state.checkins.filter(x => x.id !== id); saveMeta(); render(); toast('已删除');
        break;
      }
      case 'work-filter': ui.workFilter = v; render(); break;
      case 'toggle-compare': {
        const i = ui.compare.indexOf(id);
        if (i >= 0) ui.compare.splice(i, 1);
        else { if (ui.compare.length >= 2) ui.compare.shift(); ui.compare.push(id); }
        render(); break;
      }
      case 'clear-compare': ui.compare = []; render(); break;
      case 'do-compare': showCompare(); break;
      case 'add-work': showWorkForm(null); break;
      case 'edit-work': showWorkForm(state.works.find(w => w.id === id)); break;
      case 'view-work': showWorkDetail(id); break;
      case 'del-work': {
        if (!confirm('删除这件作品？')) break;
        state.works = state.works.filter(x => x.id !== id);
        await ImgDB.del('work:' + id); saveMeta(); closeModal(); render(); toast('已删除');
        break;
      }
      case 'download-img': {
        const url = await ImgDB.get(el.dataset.key);
        if (!url) return toast('图片不存在');
        const a = document.createElement('a'); a.href = url; a.download = (el.dataset.name || '作品') + '.jpg'; a.click();
        break;
      }
      case 'export-data': {
        const imgs = await ImgDB.all();
        const payload = { app: '同框', version: 1, exportedAt: new Date().toISOString(), meta: state, images: imgs };
        const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = '同框备份-' + todayStr() + '.json'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 3000);
        toast('备份已导出，请妥善保存');
        break;
      }
      case 'import-data': ui.uploadFor = 'backup'; $('#file-input').accept = 'application/json,.json'; $('#file-input').value = ''; $('#file-input').click(); break;
    }
  });

  /* 表单输入即时同步（打卡草稿） */
  document.addEventListener('input', e => {
    if (e.target.id === 'work-search') { ui.workSearch = e.target.value; render(); const inp = $('#work-search'); if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); } }
    const form = e.target.closest('[data-form="checkin"]');
    if (form && ['theme', 'sheets', 'minutes', 'note'].includes(e.target.name)) {
      state.draftCheckin[e.target.name] = e.target.value; saveMeta();
    }
  });

  /* 表单提交 */
  document.addEventListener('submit', async e => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const type = form.dataset.form;

    if (type === 'checkin') {
      const sheets = Math.max(0, Number(fd.get('sheets')) || 0);
      const minutes = Math.max(0, Number(fd.get('minutes')) || 0);
      if (!state.draftCheckin.theme.trim() && sheets === 0 && minutes === 0) return toast('至少写下主题，或填一下张数/时长');
      const entry = {
        id: uid(), date: todayStr(), theme: state.draftCheckin.theme.trim(),
        mode: state.draftCheckin.mode, sheets, minutes,
        weak: state.draftCheckin.weak.slice(), note: state.draftCheckin.note.trim(),
        dims: state.draftCheckin.dims || null
      };
      bumpDims(entry.dims || (entry.theme ? matchDims(entry.theme) : null));
      if (ui.tempImg.checkin && $('#ci-to-works') && $('#ci-to-works').checked) {
        const wid = uid();
        const w = { id: wid, title: entry.theme || fmtShort(entry.date) + ' 的练习', theme: entry.theme, date: entry.date, status: '完成', tags: [], note: entry.note };
        state.works.push(w);
        try { await ImgDB.put('work:' + wid, ui.tempImg.checkin); }
        catch (err) { return toast(err.message); }
      }
      state.checkins.push(entry);
      state.draftCheckin = { theme: '', mode: '速写', sheets: '3', minutes: '20', weak: [], note: '' };
      delete state.draftCheckin.dims;
      ui.tempImg.checkin = null; state.pendingTheme = null;
      saveMeta(); render(); toast('打卡完成！今天也画了 ✦');
    }

    else if (type === 'ref') {
      if (!ui.tempImg.ref) return toast('请先选一张图片');
      const title = String(fd.get('title') || '').trim();
      if (!title) return toast('给素材起个名字吧');
      const item = { id: uid(), title, cat: ui.refFormCat || '姿势', note: String(fd.get('note') || '').trim(), date: todayStr() };
      try { await ImgDB.put('ref:' + item.id, ui.tempImg.ref); }
      catch (err) { return toast(err.message); }
      state.refs.push(item); saveMeta(); closeModal(); render(); toast('素材已收进我的库');
    }

    else if (type === 'work') {
      const wid = form.dataset.id;
      const isEdit = !!wid;
      const item = {
        id: wid || uid(),
        title: String(fd.get('title') || '').trim(),
        date: fd.get('date') || todayStr(),
        status: fd.get('status') || '完成',
        theme: String(fd.get('theme') || '').trim(),
        tags: String(fd.get('tags') || '').split(/[,，\s]+/).map(s => s.trim()).filter(Boolean),
        note: String(fd.get('note') || '').trim()
      };
      if (!item.title) return toast('给作品起个名字吧');
      if (ui.tempImg.work || !isEdit) {
        if (!ui.tempImg.work) return toast('请先选一张作品图片');
        try { await ImgDB.put('work:' + item.id, ui.tempImg.work); } catch (err) { return toast(err.message); }
      }
      if (isEdit) { const i = state.works.findIndex(w => w.id === wid); if (i >= 0) state.works[i] = item; }
      else state.works.push(item);
      saveMeta(); closeModal(); render(); toast(isEdit ? '已保存修改' : '作品已放进画廊 ✿');
    }
  });

  function matchDims(text) {
    const found = {};
    Object.entries(D.THEME_DIMS).forEach(([dim, list]) => {
      const hit = list.find(w => text.includes(w));
      if (hit) found[dim] = hit;
    });
    return Object.keys(found).length ? found : null;
  }

  /* 文件选择 */
  $('#file-input').addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    const target = ui.uploadFor;
    ui.uploadFor = null;
    try {
      if (target === 'backup') {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!data || data.app !== '同框' || !data.meta) throw new Error('这不是「同框」导出的备份文件');
        if (!confirm('恢复备份会覆盖当前设备上的记录与图片，确定继续？')) return;
        await ImgDB.clear();
        for (const [k, v] of Object.entries(data.images || {})) await ImgDB.put(k, v);
        localStorage.setItem(META_KEY, JSON.stringify(data.meta));
        loadMeta(); ui.compare = []; render(); toast('备份已恢复');
        return;
      }
      const maxSide = target === 'work' ? 1200 : 1000;
      const dataUrl = await compressImage(file, maxSide, 0.8);
      ui.tempImg[target] = dataUrl;
      if (target === 'checkin') { render(); toast('图片已添加'); }
      else {
        const box = $('#preview-' + target);
        if (box) box.innerHTML = `<img class="big-img" style="margin-top:8px" src="${dataUrl}" alt="预览">`;
        const clearBtn = $('#ref-clear'); if (clearBtn) clearBtn.style.display = '';
      }
    } catch (err) { toast(err.message || '文件处理失败'); }
  });

  /* 启动 */
  async function boot() {
    await ImgDB.init();
    loadMeta();
    if (!ui.currentDraw) ui.currentDraw = drawTheme('normal');
    render();
  }
  boot();
})();
