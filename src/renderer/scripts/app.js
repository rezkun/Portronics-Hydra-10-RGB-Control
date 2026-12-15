/**
 * src/renderer/scripts/app.js
 * UI layer for Hydra 10 RGB Controller.
 */
(() => {
  'use strict';
  const { KEY_LAYOUT, LAYOUT_TOTAL_W, LAYOUT_ROWS } = window.HydraProtocol;
  const engine = window.HydraEngine;

  const $ = (id) => document.getElementById(id);
  const keyboardEl = $('keyboard');
  const statusDot = $('statusDot');
  const statusText = $('statusText');
  const statusSub = $('statusSub');
  const btnConnect = $('btnConnect');
  const btnConnectLabel = $('btnConnectLabel');
  const colorInput = $('colorInput');
  const hexInput = $('hexInput');
  const rInput = $('rInput');
  const gInput = $('gInput');
  const bInput = $('bInput');
  const secondaryInput = $('secondaryInput');
  const secondaryHex = $('secondaryHex');
  const brightness = $('brightness');
  const speed = $('speed');
  const density = $('density');
  const brightnessVal = $('brightnessVal');
  const speedVal = $('speedVal');
  const densityVal = $('densityVal');
  const selCount = $('selCount');
  const sbDevice = $('sbDevice');
  const sbEffect = $('sbEffect');
  const sbHint = $('sbHint');
  const profilesList = $('profilesList');
  const profilesEmpty = $('profilesEmpty');
  const diagDrawer = $('diagDrawer');
  const diagConnection = $('diagConnection');
  const diagLog = $('diagLog');
  const toastWrap = $('toastWrap');
  const perkeyTarget = $('perkeyTarget');
  const keyColorChips = $('keyColorChips');

  let selected = new Set();
  let painting = false;
  let logs = [];
  const MAX_LOGS = 200;
  const PRESETS = ['#00E5FF','#FF2BD6','#7C3AED','#00FF8A','#FFB800','#FF3B3B','#3B82F6','#FFFFFF','#FF6A00','#A3FF12','#00A3FF','#FF7AD9'];

  const Icons = window.HydraIcons;

  const EFFECTS = [
    { id:'static', name:'Static', desc:'Solid color', icon:'static' },
    { id:'breathing', name:'Breathing', desc:'Smooth pulse', icon:'breathing' },
    { id:'spectrum', name:'Spectrum', desc:'Cycle all hues', icon:'spectrum' },
    { id:'rainbow', name:'Rainbow', desc:'Across keyboard', icon:'rainbow' },
    { id:'wave', name:'Wave', desc:'Color wave flow', icon:'wave' },
    { id:'gradient', name:'Gradient', desc:'Two-color blend', icon:'gradient' },
    { id:'aurora', name:'Aurora', desc:'Northern lights', icon:'aurora' },
    { id:'fire', name:'Fire', desc:'Warm flame', icon:'fire' },
    { id:'ocean', name:'Ocean', desc:'Deep sea flow', icon:'ocean' },
    { id:'neon_pulse', name:'Neon Pulse', desc:'Neon beat glow', icon:'neon_pulse' },
    { id:'sparkle', name:'Sparkle', desc:'Twinkling stars', icon:'sparkle' },
    { id:'rain', name:'Rain', desc:'Falling drops', icon:'rain' },
    { id:'matrix', name:'Matrix', desc:'Digital rain', icon:'matrix' },
    { id:'color_chase', name:'Color Chase', desc:'Chasing band', icon:'color_chase' },
    { id:'scanner', name:'Scanner', desc:'KITT sweep', icon:'scanner' },
    { id:'twinkle', name:'Twinkle', desc:'Random glow', icon:'twinkle' },
    { id:'pulse_rings', name:'Pulse Rings', desc:'Rings from center', icon:'pulse_rings' },
    { id:'comet', name:'Comet', desc:'Tail across keys', icon:'comet' },
    { id:'snake', name:'Snake', desc:'Snake run', icon:'snake' },
    { id:'music_pulse', name:'Music Pulse', desc:'Beat visualizer', icon:'music_pulse' },
    { id:'reactive', name:'Reactive', desc:'Press = light up', icon:'reactive' },
    { id:'ripple', name:'Ripple', desc:'Ripple on press', icon:'ripple' },
    { id:'type_wave', name:'Type Wave', desc:'Wave per keypress', icon:'type_wave' },
    { id:'ripple_trail', name:'Ripple Trail', desc:'Trail on press', icon:'ripple_trail' },
    { id:'starlight', name:'Starlight', desc:'Stars + press burst', icon:'starlight' },
    { id:'custom', name:'My Custom', desc:'Your saved effect', icon:'custom' },
    { id:'perkey', name:'Per-Key', desc:'Your custom map', icon:'perkey' },
    { id:'off', name:'Off', desc:'All lights off', icon:'off' },
  ];

  function toast(msg, type='info') {
    const el = document.createElement('div'); el.className = `toast ${type}`; el.textContent = msg; toastWrap.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(()=>el.remove(), 250); }, 2600);
  }
  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function normHex(h){ if (!h) return null; h = h.trim(); if (/^[0-9a-fA-F]{6}$/.test(h)) h = '#'+h; return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toUpperCase() : null; }
  function hexToRgb(hex){ const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex); return m?{r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}:{r:0,g:229,b:255}; }
  function rgbToHex(r,g,b){ return '#' + [r,g,b].map(v=>clamp(Math.round(+v||0),0,255).toString(16).padStart(2,'0')).join('').toUpperCase(); }
  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }
  function hex4(v){ return '0x'+(v>>>0).toString(16).toUpperCase().padStart(4,'0'); }
  function getCurrentHex(){ return normHex(hexInput.value) || colorInput.value.toUpperCase(); }

  function setColorUI(hex, {syncEngine=true, applyToSelection=false}={}){
    const n = normHex(hex); if (!n) return;
    colorInput.value = n; hexInput.value = n;
    const {r,g,b} = hexToRgb(n); rInput.value=r; gInput.value=g; bInput.value=b;
    document.documentElement.style.setProperty('--active-color', n);
    const glow = $('colorGlow'); if (glow) glow.style.background = n;
    document.querySelectorAll('.preset').forEach(p => p.classList.toggle('active', p.dataset.color === n));
    if (syncEngine) engine.setColor(n);
    if (applyToSelection && selected.size) {
      for (const led of selected) engine.setPerKey(led, n);
      ensurePerKeyMode(); renderKeyColorsFromState(); renderPerKeyPanel();
      toast(`Applied ${n} to ${selected.size} key(s)`);
    }
  }
  function setSecondaryUI(hex, sync=true){ const n = normHex(hex); if (!n) return; secondaryInput.value = n; secondaryHex.value = n; if (sync) engine.setSecondary(n); }
  function ensurePerKeyMode(){ if (engine.state.effect !== 'perkey') { engine.setEffect('perkey'); syncEffectUI(); } }

  function renderKeyboard() {
    keyboardEl.innerHTML = '';
    const totalW = LAYOUT_TOTAL_W, totalH = LAYOUT_ROWS;
    for (const k of KEY_LAYOUT) {
      const el = document.createElement('button');
      el.className = 'key' + (k.nav ? ' nav' : '') + (k.w >= 1.75 ? ' wide' : '') + (k.w >= 6 ? ' space' : '');
      el.dataset.led = String(k.ledIndex);
      el.style.left = `calc(${(k.x / totalW) * 100}% + 2px)`;
      el.style.top = `calc(${(k.row / totalH) * 100}% + 2px)`;
      el.style.width = `calc(${(k.w / totalW) * 100}% - 4px)`;
      el.style.height = `calc(${(1 / totalH) * 100}% - 4px)`;
      el.innerHTML = `<span class="key-label">${escapeHtml(k.label)}</span><span class="key-glow"></span><span class="key-dots"></span>`;
      el.title = `${k.label} (LED ${k.ledIndex})`;
      el.addEventListener('mousedown', (e) => onKeyDown(e, k));
      el.addEventListener('mouseenter', (e) => onKeyEnter(e, k));
      keyboardEl.appendChild(el);
    }
    window.addEventListener('mouseup', () => { painting = false; });
  }

  function onKeyDown(e, k) {
    e.preventDefault(); painting = true; const led = k.ledIndex;
    if (e.ctrlKey || e.metaKey) { if (selected.has(led)) selected.delete(led); else selected.add(led); }
    else if (e.shiftKey && selected.size) { selected.add(led); }
    else { if (selected.size === 1 && selected.has(led)) selected.clear(); else { selected.clear(); selected.add(led); } }
    if (engine.state.effect === 'perkey' && !e.ctrlKey && !e.metaKey) { engine.setPerKey(led, getCurrentHex()); }
    else if (e.altKey) { engine.addPerKeyColor(led, getCurrentHex()); ensurePerKeyMode(); }
    engine.triggerReactive(led, getCurrentHex());
    syncSelectionUI(); renderKeyColorsFromState(); renderPerKeyPanel();
  }
  function onKeyEnter(e, k) {
    if (!painting) return; const led = k.ledIndex; selected.add(led);
    if (engine.state.effect === 'perkey' || e.altKey) { engine.setPerKey(led, getCurrentHex()); if (e.altKey) ensurePerKeyMode(); }
    engine.triggerReactive(led, getCurrentHex());
    syncSelectionUI(); renderKeyColorsFromState(); renderPerKeyPanel();
  }

  function syncSelectionUI() {
    keyboardEl.querySelectorAll('.key').forEach(el => el.classList.toggle('selected', selected.has(+el.dataset.led)));
    selCount.textContent = `${selected.size} key${selected.size===1?'':'s'} selected`;
  }

  function renderKeyColorsFromState() {
    keyboardEl.querySelectorAll('.key').forEach(el => {
      const led = +el.dataset.led; let color = null;
      if (engine.state.effect === 'perkey') {
        const colors = engine.getPerKeyColors(led); color = colors.length ? colors[0] : null; renderKeyDots(el, colors);
      } else if (engine.state.effect === 'static' || engine.state.effect === 'breathing') {
        color = engine.state.color; renderKeyDots(el, []);
      } else if (engine.state.effect === 'off') {
        color = null; renderKeyDots(el, []);
      } else {
        color = el._frameColor || engine.state.color; renderKeyDots(el, []);
      }
      // show overlay dot indicator for keys with custom per-key colors
      if (engine.state.perKeyOverlay && engine.state.effect !== 'perkey') {
        const oc = engine.getPerKeyColors(led); if (oc.length) renderKeyDots(el, oc);
      }
      applyKeyColor(el, color);
    });
  }
  function renderKeyDots(el, colors) { const dots = el.querySelector('.key-dots'); if (!dots) return; if (!colors || colors.length <= 1) { dots.innerHTML=''; return; } dots.innerHTML = colors.slice(0,5).map(c => `<span class="kd" style="background:${c}"></span>`).join(''); }
  function applyKeyColor(el, hex) { if (!hex) { el.style.setProperty('--key-color','transparent'); el.style.setProperty('--key-glow-o','0'); return; } el.style.setProperty('--key-color', hex); el.style.setProperty('--key-glow-o','1'); }

  function renderPerKeyPanel() {
    const leds = [...selected];
    if (leds.length === 0) { perkeyTarget.innerHTML = '<span class="muted">No key selected. Click a key on the keyboard.</span>'; keyColorChips.innerHTML = '<div class="empty-state small">No colors assigned.</div>'; return; }
    const names = leds.map(led => KEY_LAYOUT.find(k=>k.ledIndex===led)?.label || led).slice(0,8);
    perkeyTarget.innerHTML = `<b>${leds.length}</b> key(s): ${escapeHtml(names.join(', '))}${leds.length>8?'…':''}`;
    const firstOff = engine.isPerKeyOff(leds[0]);
    const firstColors = engine.getPerKeyColors(leds[0]);
    const mixed = leds.some(led => engine.isPerKeyOff(led) !== firstOff || JSON.stringify(engine.getPerKeyColors(led)) !== JSON.stringify(firstColors));
    if (firstOff && !mixed) { keyColorChips.innerHTML = '<div class="empty-state small">This key is forced OFF (no light) across effects.</div>'; return; }
    if (!firstColors.length) { keyColorChips.innerHTML = `<div class="empty-state small">${mixed?'Mixed selection.':'No colors assigned (follows effect / off in Per-Key mode).'}</div>`; return; }
    keyColorChips.innerHTML = (mixed ? '<div class="mixed-note">Showing first selected key colors (mixed selection)</div>' : '')
      + '<div class="chip-row">' + firstColors.map((c) => `<div class="color-chip"><span class="chip-swatch" style="background:${c}"></span><span class="chip-hex">${c}</span><button class="chip-x" data-remove-color="${c}" title="Remove color">×</button></div>`).join('') + '</div>';
    keyColorChips.querySelectorAll('[data-remove-color]').forEach(btn => btn.addEventListener('click', () => { const hex = btn.getAttribute('data-remove-color'); for (const led of leds) engine.removePerKeyColor(led, hex); ensurePerKeyMode(); renderKeyColorsFromState(); renderPerKeyPanel(); }));
  }

  function applyPerKeyToSelected(mode) {
    if (!selected.size) { toast('Select one or more keys first', 'warn'); return; }
    const hex = getCurrentHex();
    for (const led of selected) {
      if (mode === 'set') engine.setPerKey(led, hex);
      else if (mode === 'add') engine.addPerKeyColor(led, hex);
      else if (mode === 'off') engine.setPerKeyOff(led);
      else if (mode === 'clear') engine.clearPerKey(led);
    }
    // When turning keys off, enable overlay so it applies over any effect (and don't force perkey mode)
    if (mode === 'off') {
      engine.setPerKeyOverlay(true);
      const ov = $('perKeyOverlayToggle'); if (ov) ov.checked = true;
    } else {
      // for set/add, keep perkey mode if already there; otherwise enable overlay so it shows on current effect
      if (engine.state.effect !== 'perkey') {
        engine.setPerKeyOverlay(true);
        const ov = $('perKeyOverlayToggle'); if (ov) ov.checked = true;
      }
    }
    renderKeyColorsFromState(); renderPerKeyPanel();
    const msg = mode === 'set' ? `Set ${hex} on ${selected.size} key(s) (overlay on)` : mode === 'add' ? `Added ${hex} to ${selected.size} key(s) (overlay on)` : mode === 'off' ? `Set ${selected.size} key(s) to NO LIGHT (stays off across effects)` : `Cleared ${selected.size} key(s) (will follow effect)`;
    toast(msg);
  }

  function renderEffects() {
    const grid = $('effectsGrid'); grid.innerHTML = '';
    for (const ef of EFFECTS) {
      const card = document.createElement('button');
      card.className = 'effect-card' + (engine.state.effect === ef.id ? ' active' : '');
      card.dataset.effect = ef.id;
      card.innerHTML = `<div class="effect-icon">${Icons.svg(ef.icon, 20)}</div><div class="effect-name">${ef.name}</div><div class="effect-desc">${ef.desc}</div>`;
      card.addEventListener('click', () => {
        engine.setEffect(ef.id);
        if (ef.id === 'perkey' && Object.keys(engine.state.perKey).length === 0) engine.fillPerKey(getCurrentHex());
        syncEffectUI(); renderKeyColorsFromState(); sbEffect.textContent = ef.name; toast(`Effect: ${ef.name}`);
      });
      grid.appendChild(card);
    }
  }
  function syncEffectUI() {
    document.querySelectorAll('.effect-card').forEach(c => c.classList.toggle('active', c.dataset.effect === engine.state.effect));
    const ef = EFFECTS.find(e => e.id === engine.state.effect); sbEffect.textContent = ef ? ef.name : engine.state.effect;
  }

  function renderPresets() {
    const wrap = $('presetColors'); wrap.innerHTML = '';
    for (const c of PRESETS) { const b = document.createElement('button'); b.className='preset'; b.dataset.color=c.toUpperCase(); b.style.background=c; b.title=c; b.addEventListener('click', ()=>setColorUI(c, {applyToSelection: selected.size>0 && engine.state.effect==='perkey'})); wrap.appendChild(b); }
    const pal = $('perkeyPalette'); if (pal) { pal.innerHTML=''; for (const c of PRESETS) { const b=document.createElement('button'); b.className='preset'; b.style.background=c; b.title=`Add ${c}`; b.addEventListener('click', ()=>{ if(!selected.size){ setColorUI(c); toast('Color picked. Select a key to apply.'); return; } for(const led of selected) engine.addPerKeyColor(led,c); ensurePerKeyMode(); renderKeyColorsFromState(); renderPerKeyPanel(); toast(`Added ${c}`); }); pal.appendChild(b); } }
    const cpal = $('customPalette'); if (cpal) { cpal.innerHTML=''; for (const c of PRESETS) { const b=document.createElement('button'); b.className='preset'; b.style.background=c; b.title=`Add ${c}`; b.addEventListener('click', ()=> addCustomColor(c)); cpal.appendChild(b); } }
  }

  // ---------- custom effect editor ----------
  function renderCustomEditor() {
    const cfg = engine.getCustom();
    const list = $('customColorsList');
    if (list) {
      list.innerHTML = '';
      (cfg.colors || []).forEach((c, i) => {
        const chip = document.createElement('div'); chip.className='color-chip';
        chip.innerHTML = `<span class="chip-swatch" style="background:${c}"></span><span class="chip-hex">${c}</span><button class="chip-x" data-ci="${i}" title="Remove">×</button>`;
        chip.querySelector('.chip-x').addEventListener('click', ()=>{ const cur=engine.getCustom(); cur.colors.splice(i,1); engine.setCustom({colors:cur.colors}); renderCustomEditor(); });
        list.appendChild(chip);
      });
      if (!cfg.colors || !cfg.colors.length) list.innerHTML = '<div class="empty-state small">No colors. Add some colors below.</div>';
    }
    const mode = $('customMode'); if (mode) mode.value = cfg.mode || 'gradient';
    const dir = $('customDirection'); if (dir) dir.value = cfg.direction || 'right';
    const cs = $('customSpeed'); if (cs) { cs.value = cfg.speed ?? 50; const v=$('customSpeedVal'); if(v) v.textContent = (cfg.speed ?? 50)+'%'; }
    const cb = $('customBrightness'); if (cb) { cb.value = cfg.brightness ?? 100; const v=$('customBrightnessVal'); if(v) v.textContent = (cfg.brightness ?? 100)+'%'; }
    const cd = $('customDensity'); if (cd) { cd.value = cfg.density ?? 50; const v=$('customDensityVal'); if(v) v.textContent = (cfg.density ?? 50)+'%'; }
    const ub = $('customUseBg'); if (ub) ub.checked = !!cfg.useBackground;
    const bg = $('customBg'); if (bg) bg.value = cfg.background || '#000000';
  }
  function addCustomColor(hex) {
    const n = normHex(hex) || getCurrentHex(); if (!n) return;
    const cur = engine.getCustom(); cur.colors = cur.colors || []; if (!cur.colors.includes(n)) cur.colors.push(n);
    engine.setCustom({colors: cur.colors}); renderCustomEditor(); toast(`Added ${n} to custom effect`);
  }
  function syncCustomFromUI() {
    engine.setCustom({
      mode: $('customMode')?.value || 'gradient',
      direction: $('customDirection')?.value || 'right',
      speed: +($('customSpeed')?.value ?? 50),
      brightness: +($('customBrightness')?.value ?? 100),
      density: +($('customDensity')?.value ?? 50),
      useBackground: !!$('customUseBg')?.checked,
      background: $('customBg')?.value || '#000000',
    });
  }

  // ---------- profiles ----------
  const PROFILE_KEY = 'hydra10.profiles';
  function loadProfiles() { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '[]'); } catch { return []; } }
  function saveProfiles(list) { localStorage.setItem(PROFILE_KEY, JSON.stringify(list)); }
  function renderProfiles() {
    const list = loadProfiles(); profilesList.innerHTML = ''; profilesEmpty.style.display = list.length ? 'none' : 'block';
    list.forEach((p, idx) => {
      const row = document.createElement('div'); row.className='profile-row';
      const name = document.createElement('div'); name.className='profile-name'; name.innerHTML = `<span class="profile-dot" style="background:${p.config?.color||'#00E5FF'}"></span>${escapeHtml(p.name)}`;
      const actions = document.createElement('div'); actions.className='profile-actions';
      actions.append(button('Load','btn-ghost btn-xs',()=>applyProfile(p)), button('Delete','btn-ghost btn-xs danger-hover',()=>{ const l=loadProfiles(); l.splice(idx,1); saveProfiles(l); renderProfiles(); toast('Profile deleted'); }));
      row.append(name, actions); profilesList.appendChild(row);
    });
  }
  function button(text, cls, onClick){ const b=document.createElement('button'); b.className=`btn ${cls}`; b.textContent=text; b.addEventListener('click', onClick); return b; }
  function applyProfile(p) { if (!p || !p.config) return; engine.applyConfig(p.config); syncAllUI(); toast(`Profile loaded: ${p.name}`); }
  function syncAllUI() {
    setColorUI(engine.state.color, {syncEngine:false}); setSecondaryUI(engine.state.secondary, false);
    brightness.value = engine.state.brightness; brightnessVal.textContent = engine.state.brightness + '%';
    speed.value = engine.state.speed; speedVal.textContent = engine.state.speed + '%';
    density.value = engine.state.density ?? 50; densityVal.textContent = (engine.state.density ?? 50) + '%';
    document.querySelectorAll('.dir-btn').forEach(b => b.classList.toggle('active', b.dataset.dir === engine.state.direction));
    const ov = $('perKeyOverlayToggle'); if (ov) ov.checked = !!engine.state.perKeyOverlay;
    syncEffectUI(); renderKeyColorsFromState(); renderPerKeyPanel(); renderCustomEditor();
  }
  function saveCurrentProfile() {
    const name = $('profileName').value.trim() || `Profile ${new Date().toLocaleString()}`;
    const list = loadProfiles(); const profile = { name, savedAt: new Date().toISOString(), config: engine.exportConfig().config };
    const i = list.findIndex(x => x.name.toLowerCase() === name.toLowerCase()); if (i>=0) list[i]=profile; else list.unshift(profile);
    saveProfiles(list); $('profileName').value=''; renderProfiles(); toast('Profile saved');
  }
  async function exportProfile() {
    const data = engine.exportConfig(); data.name = $('profileName').value.trim() || 'Hydra 10 Profile';
    if (window.hydraApp && window.hydraApp.exportProfile) { const res = await window.hydraApp.exportProfile({ suggestedName: data.name.replace(/[^a-z0-9-_ ]/gi,'_') + '.json', data }); if (res.ok) toast('Profile exported'); else if (!res.canceled) toast('Export failed', 'error'); }
    else { const blob = new Blob([JSON.stringify(data,null,2)], {type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=(data.name.replace(/[^a-z0-9-_ ]/gi,'_')||'hydra10-profile')+'.json'; a.click(); URL.revokeObjectURL(a.href); toast('Profile exported'); }
  }
  async function importProfile() {
    try {
      let data = null;
      if (window.hydraApp && window.hydraApp.importProfile) { const res = await window.hydraApp.importProfile(); if (!res.ok) { if(!res.canceled) toast('Import failed','error'); return; } data=res.data; }
      else { data = await pickFileJson(); }
      if (!data) return; const cfg = data.config || data; if (!cfg.effect && !cfg.color && !cfg.perKey && !cfg.custom) { toast('Invalid profile file','error'); return; }
      applyProfile({ name: data.name || 'Imported profile', config: cfg });
      const list = loadProfiles(); list.unshift({ name: data.name || 'Imported profile', savedAt: new Date().toISOString(), config: cfg }); saveProfiles(list); renderProfiles(); toast('Profile imported');
    } catch (e) { console.error(e); toast('Import failed: ' + (e.message||e), 'error'); }
  }
  function pickFileJson() { return new Promise((resolve) => { const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json'; inp.onchange=async()=>{ const f=inp.files&&inp.files[0]; if(!f) return resolve(null); resolve(JSON.parse(await f.text())); }; inp.click(); }); }

  function refreshDiagnostics() { diagConnection.textContent = JSON.stringify(engine.getDiagnostics(), null, 2); }
  function appendLog(entry) { logs.push(entry); if (logs.length>MAX_LOGS) logs=logs.slice(-MAX_LOGS); diagLog.textContent = logs.map(e => `[${new Date(e.t).toLocaleTimeString()}] ${e.level.toUpperCase()}: ${e.msg}`).join('\n'); diagLog.scrollTop = diagLog.scrollHeight; }

  engine.on('status', (s) => {
    const st = s.status; statusDot.className = 'dot ' + (st === 'connected' ? 'ok' : st === 'connecting' ? 'warn' : st === 'error' ? 'err' : '');
    statusText.textContent = st === 'connected' ? 'Connected' : st === 'connecting' ? 'Connecting…' : st === 'error' ? 'Error' : 'Disconnected';
    statusSub.textContent = s.detail || 'USB wired'; btnConnectLabel.textContent = st === 'connected' ? 'Disconnect' : 'Connect Keyboard'; btnConnect.classList.toggle('connected', st === 'connected');
    sbDevice.textContent = (s.device && s.device.productName) ? `${s.device.productName} (${hex4(s.device.vendorId)}:${hex4(s.device.productId)})` : 'None';
    if (st === 'connected') sbHint.textContent = 'Live. Changes are sent to the keyboard in real time.'; else if (st === 'error') sbHint.textContent = s.detail || 'Connection error. See Diagnostics.'; else sbHint.textContent = 'WebHID ready. Connect your Hydra 10 via USB.';
    refreshDiagnostics();
  });
  engine.on('log', appendLog);

  let lastPreview = 0;
  engine.on('frame', (perLed) => {
    const t = performance.now(); if (t - lastPreview < 50) return; lastPreview = t;
    if (engine.state.effect === 'perkey' || engine.state.effect === 'static' || engine.state.effect === 'off') return;
    for (const k of KEY_LAYOUT) { const el = keyboardEl.querySelector(`.key[data-led="${k.ledIndex}"]`); if (!el) continue; const c = perLed[k.ledIndex] || [0,0,0]; const hex = rgbToHex(c[0],c[1],c[2]); el._frameColor = hex; applyKeyColor(el, hex); if (engine.state.perKeyOverlay) { const oc = engine.getPerKeyColors(k.ledIndex); if (oc.length) renderKeyDots(el, oc); else renderKeyDots(el, []); } }
  });

  const THEME_KEY = 'hydra10.theme';
  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    const btn = $('btnThemeToggle');
    const label = $('themeToggleLabel');
    if (btn) { btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false'); btn.title = t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'; }
    if (label) label.textContent = t === 'dark' ? 'Light mode' : 'Dark mode';
    try { localStorage.setItem(THEME_KEY, t); } catch {}
  }
  function initTheme() {
    let t = 'light';
    try { t = localStorage.getItem(THEME_KEY) || 'light'; } catch {}
    applyTheme(t);
  }

  function wire() {
    // Window controls (frameless)
    const winMin = $('btnWinMin'), winMax = $('btnWinMax'), winClose = $('btnWinClose');
    if (winMin) winMin.addEventListener('click', () => window.hydraApp?.minimize?.());
    if (winMax) winMax.addEventListener('click', async () => {
      await window.hydraApp?.maximize?.();
      const maximized = await window.hydraApp?.isMaximized?.();
      winMax.classList.toggle('is-max', !!maximized);
    });
    if (winClose) winClose.addEventListener('click', () => window.hydraApp?.close?.());

    const themeBtn = $('btnThemeToggle');
    if (themeBtn) themeBtn.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      applyTheme(cur === 'dark' ? 'light' : 'dark');
    });

    btnConnect.addEventListener('click', async () => { if (engine.isConnected()) await engine.disconnect(); else await engine.connect(); });
    colorInput.addEventListener('input', (e) => setColorUI(e.target.value, {applyToSelection: selected.size > 0 && engine.state.effect==='perkey'}));
    hexInput.addEventListener('change', () => { const n = normHex(hexInput.value); if (n) setColorUI(n); else hexInput.value = getCurrentHex(); });
    hexInput.addEventListener('input', () => { const n = normHex(hexInput.value); if (n) setColorUI(n); });
    [rInput,gInput,bInput].forEach(inp => inp.addEventListener('input', () => setColorUI(rgbToHex(rInput.value, gInput.value, bInput.value))));
    secondaryInput.addEventListener('input', (e) => setSecondaryUI(e.target.value));
    secondaryHex.addEventListener('input', () => { const n = normHex(secondaryHex.value); if (n) setSecondaryUI(n); });
    $('btnSwapColors').addEventListener('click', () => { const a=getCurrentHex(), b=normHex(secondaryHex.value)||'#FF2BD6'; setColorUI(b); setSecondaryUI(a); toast('Colors swapped'); });
    brightness.addEventListener('input', (e)=>{ brightnessVal.textContent = e.target.value+'%'; engine.setBrightness(e.target.value); });
    speed.addEventListener('input', (e)=>{ speedVal.textContent = e.target.value+'%'; engine.setSpeed(e.target.value); });
    density.addEventListener('input', (e)=>{ densityVal.textContent = e.target.value+'%'; engine.setDensity(e.target.value); });
    document.querySelectorAll('.dir-btn').forEach(btn => btn.addEventListener('click', () => { document.querySelectorAll('.dir-btn').forEach(b=>b.classList.remove('active')); btn.classList.add('active'); engine.setDirection(btn.dataset.dir); }));

    $('btnApplyColor').addEventListener('click', () => { const hex = getCurrentHex(); engine.setColor(hex); engine.setEffect('static'); syncEffectUI(); renderKeyColorsFromState(); toast('Applied static color'); });
    $('btnFillAll').addEventListener('click', () => { const hex = getCurrentHex(); engine.fillPerKey(hex); engine.setEffect('perkey'); syncEffectUI(); renderKeyColorsFromState(); renderPerKeyPanel(); toast('Filled all keys (per-key)'); });
    $('btnApplyToSelected').addEventListener('click', () => applyPerKeyToSelected('set'));
    $('btnNoLightSelected').addEventListener('click', () => applyPerKeyToSelected('off'));
    $('btnAllOff').addEventListener('click', () => { engine.setEffect('off'); syncEffectUI(); renderKeyColorsFromState(); });
    $('btnSelectAll').addEventListener('click', () => { selected = new Set(KEY_LAYOUT.map(k=>k.ledIndex)); syncSelectionUI(); renderPerKeyPanel(); });
    $('btnSelectNone').addEventListener('click', () => { selected.clear(); syncSelectionUI(); renderPerKeyPanel(); });

    // per-key tab
    $('btnSetKeyColor').addEventListener('click', () => applyPerKeyToSelected('set'));
    $('btnAddKeyColor').addEventListener('click', () => applyPerKeyToSelected('add'));
    $('btnKeyNoLight').addEventListener('click', () => applyPerKeyToSelected('off'));
    $('btnClearKeyColors').addEventListener('click', () => applyPerKeyToSelected('clear'));
    $('btnFillAllPerKey').addEventListener('click', () => { engine.fillPerKey(getCurrentHex()); ensurePerKeyMode(); renderKeyColorsFromState(); renderPerKeyPanel(); toast('All keys filled (Per-Key mode)'); });
    $('btnAllKeysOff').addEventListener('click', () => { engine.allKeysOff(); engine.setPerKeyOverlay(true); const ov = $('perKeyOverlayToggle'); if (ov) ov.checked = true; renderKeyColorsFromState(); renderPerKeyPanel(); toast('All keys set to NO LIGHT (stays off across effects)'); });
    $('btnOnlySelectedLit').addEventListener('click', () => { if (!selected.size) { toast('Select keys first', 'warn'); return; } const hex=getCurrentHex(); for (const k of KEY_LAYOUT) { if (selected.has(k.ledIndex)) engine.setPerKey(k.ledIndex, hex); else engine.setPerKeyOff(k.ledIndex); } engine.setPerKeyOverlay(true); const ov = $('perKeyOverlayToggle'); if (ov) ov.checked = true; renderKeyColorsFromState(); renderPerKeyPanel(); toast('Only selected keys lit (others forced off across effects)'); });
    $('btnRainbowAll').addEventListener('click', () => { for (const k of KEY_LAYOUT) { engine.setPerKey(k.ledIndex, hsvToHex(Math.round((k.colFrac ?? (k.x/17.5))*360),1,1)); } ensurePerKeyMode(); renderKeyColorsFromState(); renderPerKeyPanel(); toast('Rainbow applied to all keys (Per-Key mode)'); });

    const ov = $('perKeyOverlayToggle'); if (ov) ov.addEventListener('change', (e)=>{ engine.setPerKeyOverlay(e.target.checked); toast(e.target.checked ? 'Per-key overlay ON (over effects)' : 'Per-key overlay OFF'); renderKeyColorsFromState(); });

    // custom effect editor
    $('btnAddCustomColor')?.addEventListener('click', () => addCustomColor(getCurrentHex()));
    $('btnClearCustomColors')?.addEventListener('click', () => { engine.setCustom({colors:[]}); renderCustomEditor(); });
    $('customMode')?.addEventListener('change', syncCustomFromUI);
    $('customDirection')?.addEventListener('change', syncCustomFromUI);
    $('customSpeed')?.addEventListener('input', (e)=>{ $('customSpeedVal').textContent = e.target.value+'%'; syncCustomFromUI(); });
    $('customBrightness')?.addEventListener('input', (e)=>{ $('customBrightnessVal').textContent = e.target.value+'%'; syncCustomFromUI(); });
    $('customDensity')?.addEventListener('input', (e)=>{ $('customDensityVal').textContent = e.target.value+'%'; syncCustomFromUI(); });
    $('customUseBg')?.addEventListener('change', syncCustomFromUI);
    $('customBg')?.addEventListener('input', syncCustomFromUI);
    $('btnSaveCustomEffect')?.addEventListener('click', () => { syncCustomFromUI(); engine.saveCustom(); toast('Custom effect saved'); });
    $('btnPlayCustomEffect')?.addEventListener('click', () => { syncCustomFromUI(); engine.saveCustom(); engine.setEffect('custom'); syncEffectUI(); toast('Playing custom effect'); });

    // profiles
    $('btnSaveProfile').addEventListener('click', saveCurrentProfile);
    $('btnExportProfile').addEventListener('click', exportProfile);
    $('btnImportProfile').addEventListener('click', importProfile);
    $('profileName').addEventListener('keydown', (e)=>{ if(e.key==='Enter') saveCurrentProfile(); });

    // safety / diag
    $('btnRestoreDefaults').addEventListener('click', async () => { await engine.restoreDefaults(); syncAllUI(); toast('Restored defaults (off)'); });
    $('btnDiagnostics').addEventListener('click', () => { diagDrawer.classList.add('open'); diagDrawer.setAttribute('aria-hidden','false'); refreshDiagnostics(); });
    $('btnCloseDiag').addEventListener('click', () => { diagDrawer.classList.remove('open'); diagDrawer.setAttribute('aria-hidden','true'); });
    $('btnRefreshDiag').addEventListener('click', refreshDiagnostics);
    $('btnCopyDiag').addEventListener('click', async () => { try { await navigator.clipboard.writeText(diagConnection.textContent + '\n\nLOG:\n' + diagLog.textContent); toast('Diagnostics copied'); } catch { toast('Copy failed', 'error'); } });
    $('btnTestPattern').addEventListener('click', () => engine.testPattern());

    document.querySelectorAll('.tab').forEach(tab => tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active', t===tab));
      document.querySelectorAll('.tab-page').forEach(p=>p.classList.toggle('active', p.id === 'tab-' + tab.dataset.tab));
    }));

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return; const tag = (document.activeElement && document.activeElement.tagName) || ''; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const led = keyEventToLed(e); if (led != null) engine.triggerReactive(led, getCurrentHex());
    });

    restoreLastSession();
  }

  function hsvToHex(h,s,v){ const c=v*s, x=c*(1-Math.abs(((h/60)%2)-1)), m=v-c; let r,g,b; if(h<60)[r,g,b]=[c,x,0]; else if(h<120)[r,g,b]=[x,c,0]; else if(h<180)[r,g,b]=[0,c,x]; else if(h<240)[r,g,b]=[0,x,c]; else if(h<300)[r,g,b]=[x,0,c]; else [r,g,b]=[c,0,x]; return rgbToHex((r+m)*255,(g+m)*255,(b+m)*255); }
  function keyEventToLed(e) {
    const k = e.key.toLowerCase();
    const map = { 'escape':'esc','1':'1','2':'2','3':'3','4':'4','5':'5','6':'6','7':'7','8':'8','9':'9','0':'0','-':'minus','=':'equal','backspace':'bksp','tab':'tab','q':'q','w':'w','e':'e','r':'r','t':'t','y':'y','u':'u','i':'i','o':'o','p':'p','[':'lbr',']':'rbr','\\':'bsls','delete':'del','home':'home','capslock':'caps','a':'a','s':'s','d':'d','f':'f','g':'g','h':'h','j':'j','k':'k','l':'l',';':'semi',"'":'apos','enter':'enter','pageup':'pgup','shift':'lshift','z':'z','x':'x','c':'c','v':'v','b':'b','n':'n','m':'m',',':'comma','.':'dot','/':'slash','arrowup':'up','pagedown':'pgdn','control':'lctrl','meta':'lwin','alt':'lalt',' ':'space','arrowleft':'left','arrowdown':'down','arrowright':'right' };
    const id0 = map[k]; if (!id0) return null; let id=id0; if (k==='shift'&&e.location===2) id='rshift'; if (k==='control'&&e.location===2) id='rctrl'; if (k==='alt'&&e.location===2) id='ralt';
    const found = KEY_LAYOUT.find(x=>x.id===id) || KEY_LAYOUT.find(x=>x.id===id0); return found ? found.ledIndex : null;
  }

  const SESSION_KEY = 'hydra10.lastSession';
  function persistSession() { try { localStorage.setItem(SESSION_KEY, JSON.stringify(engine.exportConfig())); } catch {} }
  function restoreLastSession() { try { const raw = localStorage.getItem(SESSION_KEY); if (!raw) return; const data = JSON.parse(raw); if (data && data.config) applyProfile({name:'Last session', config: data.config}); } catch {} }
  setInterval(persistSession, 2000); window.addEventListener('beforeunload', persistSession);

  function init() {
    initTheme();
    Icons.hydrate(document);
    renderKeyboard(); renderPresets(); renderEffects(); renderProfiles();
    syncAllUI(); wire(); syncSelectionUI(); refreshDiagnostics(); renderCustomEditor();
    appendLog({t:Date.now(), level:'info', msg:'Hydra 10 RGB Controller ready.'});
    if (!('hid' in navigator)) { appendLog({t:Date.now(), level:'warn', msg:'WebHID not available in this context. Run via the Electron app (npm start) or Chrome/Edge.'}); sbHint.textContent='WebHID unavailable here. Use the Electron desktop app (npm start).'; }
    else {
      appendLog({t:Date.now(), level:'info', msg:'WebHID available. Target: VID 0x258A PID 0x010C (SinoWealth, wired).'});
      // Auto-connect silently if the device was previously permitted (no picker).
      engine.autoConnectSilent().catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
