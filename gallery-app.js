import { createSkyEngine } from './sky-engine.js';

const API_BASE = 'https://genshin.jmp.blue';
const STORAGE_KEY = 'hoshi_aquarium_saved_v1';

const ELEMENT_AURA = {
  Hydro: ['#5CE1E6', '#3B82F6'],
  Electro: ['#C084FC', '#FF6B9D'],
  Pyro: ['#FF7B6B', '#FFB86C'],
  Cryo: ['#8CEBFF', '#A5B4FC'],
  Anemo: ['#5EEAD4', '#60A5FA'],
  Geo: ['#FCD34D', '#F59E0B'],
  Dendro: ['#6EE7B7', '#34D399'],
  Starlight: ['#5CE1E6', '#FF6B9D']
};

// Instant-paint starter roster of iconic Genshin Impact heroines
const STARTER_HEROINES = [
  { id: 'furina', name: 'Furina', title: 'Endless Solo of Solitude', vision: 'Hydro', nation: 'Fontaine', rarity: 5 },
  { id: 'raiden', name: 'Raiden Shogun', title: 'Plane of Euthymia', vision: 'Electro', nation: 'Inazuma', rarity: 5 },
  { id: 'hu-tao', name: 'Hu Tao', title: 'Fragrance in Thaw', vision: 'Pyro', nation: 'Liyue', rarity: 5 },
  { id: 'ayaka', name: 'Kamisato Ayaka', title: 'Frostflake Heron', vision: 'Cryo', nation: 'Inazuma', rarity: 5 },
  { id: 'ganyu', name: 'Ganyu', title: 'Plenilune Gaze', vision: 'Cryo', nation: 'Liyue', rarity: 5 },
  { id: 'yae-miko', name: 'Yae Miko', title: 'Astute Amusement', vision: 'Electro', nation: 'Inazuma', rarity: 5 },
  { id: 'keqing', name: 'Keqing', title: 'Driving Thunder', vision: 'Electro', nation: 'Liyue', rarity: 5 },
  { id: 'nilou', name: 'Nilou', title: 'Dance of Lotuslight', vision: 'Hydro', nation: 'Sumeru', rarity: 5 },
  { id: 'navia', name: 'Navia', title: 'Helm of the Radiant Rose', vision: 'Geo', nation: 'Fontaine', rarity: 5 },
  { id: 'clorinde', name: 'Clorinde', title: 'Candlebearer, Shadowhunter', vision: 'Electro', nation: 'Fontaine', rarity: 5 },
  { id: 'arlecchino', name: 'Arlecchino', title: 'Dire Balemoon', vision: 'Pyro', nation: 'Snezhnaya', rarity: 5 },
  { id: 'yoimiya', name: 'Yoimiya', title: 'Frolicking Flames', vision: 'Pyro', nation: 'Inazuma', rarity: 5 },
  { id: 'shenhe', name: 'Shenhe', title: 'Lonesome Transcendence', vision: 'Cryo', nation: 'Liyue', rarity: 5 },
  { id: 'yelan', name: 'Yelan', title: 'Valley Orchid', vision: 'Hydro', nation: 'Liyue', rarity: 5 },
  { id: 'kokomi', name: 'Sangonomiya Kokomi', title: 'Pearl of Wisdom', vision: 'Hydro', nation: 'Inazuma', rarity: 5 },
  { id: 'eula', name: 'Eula', title: 'Dance of the Shimmering Wave', vision: 'Cryo', nation: 'Mondstadt', rarity: 5 },
  { id: 'mona', name: 'Mona', title: 'Astral Reflection', vision: 'Hydro', nation: 'Mondstadt', rarity: 5 },
  { id: 'jean', name: 'Jean', title: 'Dandelion Knight', vision: 'Anemo', nation: 'Mondstadt', rarity: 5 },
  { id: 'nahida', name: 'Nahida', title: 'Physic of Purity', vision: 'Dendro', nation: 'Sumeru', rarity: 5 },
  { id: 'fischl', name: 'Fischl', title: 'Prinzessin der Verurteilung', vision: 'Electro', nation: 'Mondstadt', rarity: 4 },
  { id: 'kuki-shinobu', name: 'Kuki Shinobu', title: 'Mender of Tribulations', vision: 'Electro', nation: 'Inazuma', rarity: 4 },
  { id: 'ningguang', name: 'Ningguang', title: 'Eclipsing Star', vision: 'Geo', nation: 'Liyue', rarity: 4 },
  { id: 'yanfei', name: 'Yanfei', title: 'Wise Innocence', vision: 'Pyro', nation: 'Liyue', rarity: 4 },
  { id: 'xiangling', name: 'Xiangling', title: 'Exquisite Delicacy', vision: 'Pyro', nation: 'Liyue', rarity: 4 }
];

const ART_MODES = ['gacha-splash', 'portrait', 'card'];
const ART_LABELS = {
  'gacha-splash': 'Art: Splash',
  portrait: 'Art: Portrait',
  card: 'Art: Card'
};

function getSavedSet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function persistSavedSet(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota restrictions
  }
}

function slugFromName(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-');
}

function buildImageChain(id, preferredMode) {
  const ordered = [preferredMode, ...ART_MODES.filter((m) => m !== preferredMode), 'icon-big', 'icon'];
  return ordered.map((type) => `${API_BASE}/characters/${encodeURIComponent(id)}/${type}`);
}

function loadWithFallback(imgEl, urls, onReady) {
  let index = 0;
  imgEl.classList.add('is-loading');

  function tryNext() {
    if (index >= urls.length) {
      imgEl.classList.remove('is-loading');
      return;
    }
    const candidate = urls[index++];
    imgEl.onload = () => {
      imgEl.classList.remove('is-loading');
      if (onReady) onReady();
    };
    imgEl.onerror = () => {
      tryNext();
    };
    imgEl.src = candidate;
  }

  tryNext();
}

function initObservatory() {
  const canvas = document.getElementById('sky-canvas');
  const sky = createSkyEngine(canvas);
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  const heroineStage = document.getElementById('heroine-stage');
  const heroineImg = document.getElementById('heroine-img');
  const orbitNodesEl = document.getElementById('orbit-nodes');
  const whisperEl = document.getElementById('whisper-line');

  const elBadge = document.getElementById('heroine-element');
  const elRarity = document.getElementById('heroine-rarity');
  const elNation = document.getElementById('heroine-nation');
  const elName = document.getElementById('heroine-name');
  const elTitle = document.getElementById('heroine-title');

  const btnLove = document.getElementById('btn-love');
  const btnArtMode = document.getElementById('btn-art-mode');
  const btnWish = document.getElementById('btn-wish');

  const navPrev = document.getElementById('nav-prev');
  const navStage = document.getElementById('nav-stage');
  const navCast = document.getElementById('nav-cast');
  const navSaved = document.getElementById('nav-saved');
  const navNext = document.getElementById('nav-next');

  const castOverlay = document.getElementById('cast-overlay');
  const castHeading = document.getElementById('cast-heading');
  const castSearch = document.getElementById('cast-search');
  const castClose = document.getElementById('cast-close');
  const elementFiltersEl = document.getElementById('element-filters');
  const castGrid = document.getElementById('cast-grid');

  const prismPad = document.getElementById('prism-pad');
  const prismOrb = document.getElementById('prism-orb');

  let heroines = [...STARTER_HEROINES];
  let currentIndex = 0;
  let artModeIndex = 0;
  let overlayMode = null; // null | 'cast' | 'saved'
  let activeElementFilter = 'All';
  let searchQuery = '';
  const savedIds = getSavedSet();

  // Spring physics for 3D heroine stage tilt
  let targetTiltX = 0;
  let targetTiltY = 0;
  let currentTiltX = 0;
  let currentTiltY = 0;
  let tiltRaf = null;

  function stepTilt() {
    if (motionQuery.matches || document.hidden) {
      tiltRaf = null;
      return;
    }
    currentTiltX += (targetTiltX - currentTiltX) * 0.1;
    currentTiltY += (targetTiltY - currentTiltY) * 0.1;

    heroineStage.style.transform =
      `rotateX(${currentTiltX.toFixed(2)}deg) rotateY(${currentTiltY.toFixed(2)}deg)`;

    if (
      Math.abs(targetTiltX - currentTiltX) > 0.03 ||
      Math.abs(targetTiltY - currentTiltY) > 0.03
    ) {
      tiltRaf = requestAnimationFrame(stepTilt);
    } else {
      tiltRaf = null;
    }
  }

  function scheduleTilt() {
    if (!tiltRaf && !motionQuery.matches && !document.hidden) {
      tiltRaf = requestAnimationFrame(stepTilt);
    }
  }

  window.addEventListener('pointermove', (e) => {
    if (overlayMode || motionQuery.matches) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    targetTiltY = nx * 8;
    targetTiltX = -ny * 6;
    scheduleTilt();
  });

  function applyAura(vision) {
    const [primary, secondary] = ELEMENT_AURA[vision] || ELEMENT_AURA.Starlight;
    document.documentElement.style.setProperty('--aura-a', primary);
    document.documentElement.style.setProperty('--aura-b', secondary);
    sky.setPalette(primary, secondary);
  }

  function updateLoveButton(heroine) {
    const isLoved = savedIds.has(heroine.id);
    btnLove.classList.toggle('is-loved', isLoved);
    btnLove.textContent = isLoved ? 'Saved in Stars' : 'Save Starlight';
    btnLove.setAttribute('aria-pressed', String(isLoved));
  }

  function renderOrbitNodes() {
    orbitNodesEl.textContent = '';
    const count = 6;
    const step = Math.max(1, Math.floor(heroines.length / count));

    for (let i = 0; i < count; i++) {
      const idx = (currentIndex + 1 + i * step) % heroines.length;
      if (idx === currentIndex) continue;
      const char = heroines[idx];

      const angle = ((i / count) * Math.PI * 2) - Math.PI / 2;
      const radiusX = 43;
      const radiusY = 41;
      const leftPct = 50 + Math.cos(angle) * radiusX;
      const topPct = 50 + Math.sin(angle) * radiusY;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'orbit-node';
      btn.style.left = `${leftPct}%`;
      btn.style.top = `${topPct}%`;
      btn.setAttribute('aria-label', `Observe ${char.name}`);

      const avatar = document.createElement('img');
      avatar.alt = char.name;
      avatar.loading = 'lazy';
      loadWithFallback(avatar, [
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/icon-big`,
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/card`,
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/portrait`
      ]);

      const label = document.createElement('span');
      label.className = 'orbit-node-label';
      label.textContent = char.name;

      btn.appendChild(avatar);
      btn.appendChild(label);
      btn.addEventListener('click', () => selectHeroine(idx));
      orbitNodesEl.appendChild(btn);
    }
  }

  function selectHeroine(index) {
    if (!heroines.length) return;
    currentIndex = (index + heroines.length) % heroines.length;
    const heroine = heroines[currentIndex];
    const mode = ART_MODES[artModeIndex];

    applyAura(heroine.vision);
    elBadge.textContent = heroine.vision || 'Starlight';
    elRarity.textContent = '★'.repeat(heroine.rarity || 5);
    elNation.textContent = heroine.nation || 'Teyvat';
    elName.textContent = heroine.name;
    elTitle.textContent = heroine.title || 'Starlit Heroine';
    whisperEl.textContent = `${heroine.vision || 'Starlight'} constellation in the midnight rain`;
    heroineImg.alt = `${heroine.name} — ${heroine.title || 'Genshin Impact'}`;

    updateLoveButton(heroine);
    loadWithFallback(heroineImg, buildImageChain(heroine.id, mode));
    renderOrbitNodes();

    const [primary] = ELEMENT_AURA[heroine.vision] || ELEMENT_AURA.Starlight;
    sky.triggerStarburst(window.innerWidth * 0.5, window.innerHeight * 0.44, primary);
  }

  function renderElementFilters() {
    const elements = ['All', 'Hydro', 'Electro', 'Pyro', 'Cryo', 'Anemo', 'Geo', 'Dendro'];
    elementFiltersEl.textContent = '';

    for (const el of elements) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip' + (activeElementFilter === el ? ' is-selected' : '');
      chip.textContent = el;
      chip.addEventListener('click', () => {
        activeElementFilter = el;
        renderElementFilters();
        renderCastGrid();
      });
      elementFiltersEl.appendChild(chip);
    }
  }

  function renderCastGrid() {
    castGrid.textContent = '';
    const q = searchQuery.trim().toLowerCase();

    const list = heroines.filter((char) => {
      if (overlayMode === 'saved' && !savedIds.has(char.id)) return false;
      if (activeElementFilter !== 'All' && char.vision !== activeElementFilter) return false;
      if (q) {
        const hay = `${char.name} ${char.title} ${char.nation} ${char.vision}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'cast-empty';
      empty.textContent =
        overlayMode === 'saved'
          ? 'No heroines saved in your starlight album yet. Tap "Save Starlight" on anyone you love.'
          : 'No matching Genshin Impact heroines found under this constellation.';
      castGrid.appendChild(empty);
      return;
    }

    for (const char of list) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'cast-card';

      const img = document.createElement('img');
      img.alt = char.name;
      img.loading = 'lazy';
      loadWithFallback(img, [
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/card`,
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/portrait`,
        `${API_BASE}/characters/${encodeURIComponent(char.id)}/gacha-splash`
      ]);

      const scrim = document.createElement('div');
      scrim.className = 'cast-card-scrim';

      const nameEl = document.createElement('div');
      nameEl.className = 'cast-card-name';
      nameEl.textContent = char.name;

      const metaEl = document.createElement('div');
      metaEl.className = 'cast-card-meta';
      metaEl.textContent = `${char.vision || 'Starlight'} · ${char.nation || 'Teyvat'}`;

      scrim.appendChild(nameEl);
      scrim.appendChild(metaEl);
      card.appendChild(img);
      card.appendChild(scrim);

      card.addEventListener('click', () => {
        const idx = heroines.findIndex((h) => h.id === char.id);
        closeOverlay();
        if (idx !== -1) selectHeroine(idx);
      });

      castGrid.appendChild(card);
    }
  }

  function setNavActive(activeBtn) {
    for (const btn of [navStage, navCast, navSaved]) {
      btn.classList.toggle('is-active', btn === activeBtn);
    }
  }

  function openOverlay(mode) {
    overlayMode = mode;
    castHeading.textContent = mode === 'saved' ? 'Saved Starlight Album' : 'All Genshin Heroines';
    setNavActive(mode === 'saved' ? navSaved : navCast);
    renderElementFilters();
    renderCastGrid();
    castOverlay.classList.add('is-open');
    castOverlay.setAttribute('aria-hidden', 'false');
  }

  function closeOverlay() {
    overlayMode = null;
    setNavActive(navStage);
    castOverlay.classList.remove('is-open');
    castOverlay.setAttribute('aria-hidden', 'true');
  }

  // Interactive Rain & Aura Prism Pad
  let prismActive = false;

  function updatePrismFromEvent(e) {
    const rect = prismPad.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    prismOrb.style.left = `${rx * 100}%`;
    prismOrb.style.top = `${ry * 100}%`;

    const windX = (rx - 0.5) * 2.1;
    const windY = 0.55 + ry * 1.15;
    sky.setWind(windX, windY);
  }

  prismPad.addEventListener('pointerdown', (e) => {
    prismActive = true;
    prismPad.setPointerCapture(e.pointerId);
    updatePrismFromEvent(e);
    sky.triggerStarburst(window.innerWidth * 0.5, window.innerHeight * 0.44);
  });

  prismPad.addEventListener('pointermove', (e) => {
    if (!prismActive) return;
    updatePrismFromEvent(e);
  });

  prismPad.addEventListener('pointerup', () => {
    prismActive = false;
  });

  prismPad.addEventListener('pointercancel', () => {
    prismActive = false;
  });

  // Buttons & Keyboard Navigation
  btnLove.addEventListener('click', () => {
    const current = heroines[currentIndex];
    if (!current) return;
    if (savedIds.has(current.id)) {
      savedIds.delete(current.id);
    } else {
      savedIds.add(current.id);
      sky.triggerStarburst(window.innerWidth * 0.5, window.innerHeight * 0.44, '#FF6B9D');
    }
    persistSavedSet(savedIds);
    updateLoveButton(current);
  });

  btnArtMode.addEventListener('click', () => {
    artModeIndex = (artModeIndex + 1) % ART_MODES.length;
    btnArtMode.textContent = ART_LABELS[ART_MODES[artModeIndex]];
    selectHeroine(currentIndex);
  });

  btnWish.addEventListener('click', () => {
    if (heroines.length < 2) return;
    let next = currentIndex;
    while (next === currentIndex) {
      next = Math.floor(Math.random() * heroines.length);
    }
    selectHeroine(next);
  });

  navPrev.addEventListener('click', () => selectHeroine(currentIndex - 1));
  navNext.addEventListener('click', () => selectHeroine(currentIndex + 1));
  navStage.addEventListener('click', closeOverlay);
  navCast.addEventListener('click', () => openOverlay('cast'));
  navSaved.addEventListener('click', () => openOverlay('saved'));
  castClose.addEventListener('click', closeOverlay);

  castSearch.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderCastGrid();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlayMode) {
      closeOverlay();
      return;
    }
    if (overlayMode) return;
    if (e.key === 'ArrowRight') selectHeroine(currentIndex + 1);
    if (e.key === 'ArrowLeft') selectHeroine(currentIndex - 1);
  });

  // Enrich starter cast with the full live roster of female characters
  async function loadFullRoster() {
    try {
      const [idsRes, allRes] = await Promise.all([
        fetch(`${API_BASE}/characters`),
        fetch(`${API_BASE}/characters/all?lang=en`)
      ]);
      if (!idsRes.ok || !allRes.ok) return;

      const canonicalIds = await idsRes.json();
      const allChars = await allRes.json();
      if (!Array.isArray(allChars) || !Array.isArray(canonicalIds)) return;

      const idLookup = new Set(canonicalIds);
      const existingById = new Map(heroines.map((h) => [h.id, h]));

      for (const item of allChars) {
        if (String(item.gender || '').toLowerCase() !== 'female') continue;

        let resolvedId = item.id || slugFromName(item.name);
        if (!idLookup.has(resolvedId)) {
          const lastWord = slugFromName(item.name).split('-').pop();
          if (idLookup.has(lastWord)) {
            resolvedId = lastWord;
          } else {
            continue;
          }
        }

        if (!existingById.has(resolvedId)) {
          existingById.set(resolvedId, {
            id: resolvedId,
            name: item.name,
            title: item.title || `${item.nation || 'Teyvat'} Heroine`,
            vision: item.vision || 'Starlight',
            nation: item.nation || 'Teyvat',
            rarity: Number(item.rarity) || 5
          });
        }
      }

      heroines = [...existingById.values()];
      renderOrbitNodes();
      if (overlayMode) renderCastGrid();
    } catch {
      // Starter roster continues working seamlessly offline or if network is slow
    }
  }

  selectHeroine(0);
  loadFullRoster();
}

initObservatory();
