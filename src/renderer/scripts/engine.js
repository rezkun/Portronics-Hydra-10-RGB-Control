/**
 * src/renderer/scripts/engine.js
 * Hydra 10 RGB Engine (renderer-side)
 * Verified wired USB HID protocol (SinoWealth 0x258A:0x010C).
 * No invented commands. No firmware writes.
 */
(() => {
  'use strict';
  const P = window.HydraProtocol;
  const { PROTOCOL, KEY_LAYOUT, ALL_LED_INDICES } = P;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a,b,t) => a + (b-a)*t;
  const hexToRgb = (hex) => {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec((hex||'').trim());
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [0, 229, 255];
  };
  const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase();
  const hsvToRgb = (h, s, v) => {
    h = ((h % 360) + 360) % 360;
    const c = v * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = v - c;
    let r=0,g=0,b=0;
    if (h < 60) [r,g,b]=[c,x,0]; else if (h < 120) [r,g,b]=[x,c,0]; else if (h < 180) [r,g,b]=[0,c,x];
    else if (h < 240) [r,g,b]=[0,x,c]; else if (h < 300) [r,g,b]=[x,0,c]; else [r,g,b]=[c,0,x];
    return [Math.round((r+m)*255), Math.round((g+m)*255), Math.round((b+m)*255)];
  };
  const scale = ([r,g,b], pct) => { const k = clamp(pct,0,100)/100; return [r*k,g*k,b*k]; };
  const blend = (a,b,t) => [lerp(a[0],b[0],t), lerp(a[1],b[1],t), lerp(a[2],b[2],t)];
  const add = (a,b) => [clamp(a[0]+b[0],0,255), clamp(a[1]+b[1],0,255), clamp(a[2]+b[2],0,255)];
  const now = () => performance.now();
  const smoothstep = (x)=> x*x*(3-2*x);

  const keyByLed = new Map(KEY_LAYOUT.map(k => [k.ledIndex, k]));

  const DEFAULT_CUSTOM = () => ({
    id: 'custom',
    name: 'My Custom',
    colors: ['#00E5FF', '#FF2BD6', '#7C3AED', '#00FF8A'],
    mode: 'gradient', // gradient, cycle, wave, chase, sparkle, reactive
    direction: 'right',
    speed: 50,
    brightness: 100,
    density: 50,
    background: '#000000',
    useBackground: false,
  });

  const state = {
    effect: 'static',
    color: '#00E5FF',
    secondary: '#FF2BD6',
    brightness: 100,
    speed: 50,
    direction: 'right', // right,left,up,down,in,out
    density: 50,
    perKey: {}, // ledIndex -> '#RRGGBB' | ['#RRGGBB', ...] | null
    perKeyOverlay: false, // when true, per-key colors override on top of any effect
    reactive: [], // {t, ledIndex, color}
    ripples: [],  // {t, x, y, color}
    custom: loadCustom(),
  };

  function loadCustom() {
    try { const raw = localStorage.getItem('hydra10.customEffect'); if (raw) return { ...DEFAULT_CUSTOM(), ...JSON.parse(raw) }; } catch {}
    return DEFAULT_CUSTOM();
  }
  function saveCustom() { try { localStorage.setItem('hydra10.customEffect', JSON.stringify(state.custom)); } catch {} }

  function speedFactor() { return 0.15 + (state.speed / 100) * 2.85; }
  function densityFactor() { return clamp(state.density, 0, 100) / 100; }

  const OFF_SENTINEL = '__OFF__';
  function isPerKeyOff(ledIndex) { return state.perKey[ledIndex] === OFF_SENTINEL; }
  function getPerKeyColors(ledIndex) {
    const v = state.perKey[ledIndex];
    if (!v || v === OFF_SENTINEL) return [];
    if (Array.isArray(v)) return v.filter(c => c && c !== OFF_SENTINEL).map(x => String(x).toUpperCase());
    if (typeof v === 'string' && v) return [v.toUpperCase()];
    return [];
  }
  function setPerKeyValue(ledIndex, value) {
    if (value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0)) delete state.perKey[ledIndex];
    else state.perKey[ledIndex] = value;
  }

  function keyPos(k) { return { x: k.colFrac ?? (k.x / 17.5), y: (k.row / 4) }; }
  function dirValue(k, dirOverride) {
    const dir = dirOverride || state.direction;
    const p = keyPos(k);
    switch (dir) {
      case 'left': return 1 - p.x;
      case 'up': return 1 - p.y;
      case 'down': return p.y;
      case 'in': return 1 - Math.hypot(p.x - 0.5, p.y - 0.5) * 1.6;
      case 'out': return Math.hypot(p.x - 0.5, p.y - 0.5) * 1.6;
      case 'right': default: return p.x;
    }
  }

  function paletteColor(colors, t, speed=50) {
    const list = (colors && colors.length ? colors : ['#00E5FF']).map(c=>normHexSafe(c)).filter(Boolean);
    if (list.length === 1) return hexToRgb(list[0]);
    const period = Math.max(200, 2200 - speed * 18);
    const idx = Math.floor((t / period) % list.length);
    const next = (idx + 1) % list.length;
    const frac = ((t / period) % 1);
    return blend(hexToRgb(list[idx]), hexToRgb(list[next]), smoothstep(frac));
  }
  function normHexSafe(h){ const m=/^#?([a-f\d]{6})$/i.exec((h||'').trim()); return m ? '#'+m[1].toUpperCase() : null; }

  function applyPerKeyOverlay(perLed, t) {
    // Always enforce keys explicitly marked as OFF (so "no light" works across ALL effects).
    // Color overlays apply only when perKeyOverlay is enabled.
    for (const k of KEY_LAYOUT) {
      const v = state.perKey[k.ledIndex];
      if (v === OFF_SENTINEL) { perLed[k.ledIndex] = [0,0,0]; continue; }
      if (!state.perKeyOverlay) continue;
      const colors = getPerKeyColors(k.ledIndex);
      if (!colors.length) continue; // no override
      if (colors.length === 1) { perLed[k.ledIndex] = scale(hexToRgb(colors[0]), state.brightness); continue; }
      const period = Math.max(250, 1800 - (state.speed * 14));
      const idx = Math.floor((t / period) % colors.length);
      const next = (idx + 1) % colors.length;
      const frac = ((t / period) % 1);
      perLed[k.ledIndex] = scale(blend(hexToRgb(colors[idx]), hexToRgb(colors[next]), smoothstep(frac)), state.brightness);
    }
  }

  function computeFrame(t) {
    const perLed = Array.from({length: PROTOCOL.ledCount}, () => [0,0,0]);
    const base = hexToRgb(state.color);
    const sec = hexToRgb(state.secondary);
    const bri = state.brightness;
    const sf = speedFactor();
    const dens = densityFactor();
    const setAll = (rgb) => { for (const i of ALL_LED_INDICES) perLed[i] = rgb; };
    const setKeys = (fn) => { for (const k of KEY_LAYOUT) perLed[k.ledIndex] = fn(k); };

    switch (state.effect) {
      case 'off': break;
      case 'static': setAll(scale(base, bri)); break;
      case 'breathing': {
        const wave = (Math.sin(t * 0.002 * sf) + 1) / 2;
        setAll(scale(base, bri * (0.05 + wave * 0.95))); break;
      }
      case 'spectrum': { const hue = (t * 0.06 * sf) % 360; setAll(scale(hsvToRgb(hue, 1, 1), bri)); break; }
      case 'rainbow': {
        setKeys(k => { const hue = ((dirValue(k) * 360) + t * 0.05 * sf) % 360; return scale(hsvToRgb(hue, 1, 1), bri); }); break;
      }
      case 'wave': {
        setKeys(k => { const d = dirValue(k); const phase = (t * 0.003 * sf) - d * (3.5 + dens * 4); const w = (Math.sin(phase)+1)/2; return scale(blend(base, sec, w), bri * (0.15 + w * 0.85)); }); break;
      }
      case 'gradient': { setKeys(k => scale(blend(base, sec, clamp(dirValue(k),0,1)), bri)); break; }
      case 'aurora': {
        setKeys(k => { const p=keyPos(k); const n=Math.sin(p.x*5+t*0.0012*sf)*0.5+Math.cos(p.y*6-t*0.001*sf)*0.5; const m=(n+1)/2; return scale(hsvToRgb((160+m*120+t*0.01*sf)%360,0.9,1), bri*(0.2+m*0.8)); }); break;
      }
      case 'fire': {
        setKeys(k => { const p=keyPos(k); const flick=(Math.sin(t*0.01*sf+p.x*12)+Math.cos(t*0.013*sf+p.y*10)+2)/4; const heat=clamp((1-p.y)*0.7+flick*0.5,0,1); return scale([255, clamp(40+heat*220,0,255), clamp(heat>0.8?(heat-0.8)*200:0,0,120)], bri*(0.25+heat*0.75)); }); break;
      }
      case 'ocean': {
        setKeys(k => { const p=keyPos(k); const w=(Math.sin(p.x*6+t*0.002*sf)+Math.cos(p.y*4-t*0.0025*sf)+2)/4; const c=blend([0,40,120],[0,220,255],w); return scale(c,bri*(0.25+w*0.75)); }); break;
      }
      case 'neon_pulse': {
        const pulse=(Math.sin(t*0.004*sf)+1)/2; const c=blend(base,sec,pulse); setAll(scale(c,bri*(0.2+pulse*0.8))); break;
      }
      case 'sparkle': {
        setAll(scale(base,bri*0.05));
        setKeys(k => { const seed=k.ledIndex*9973; const period=Math.max(260,1400-dens*900); const phase=(t+seed)%(period*2); const pop=phase<180?(1-phase/180):0; return add(perLed[k.ledIndex], scale([255,255,255], bri*pop)); }); break;
      }
      case 'rain': {
        setAll(scale(base, bri * 0.02));
        for (const k of KEY_LAYOUT) {
          const col = Math.round(k.x * 2); const speed = 0.0015 * sf * (0.7 + ((col * 37) % 10) / 20);
          const drop = ((t * speed + (col * 0.13)) % 1); const y = k.row / 4; const dist = Math.abs(y - drop);
          const tail = clamp(1 - dist * (3.5 - dens*2), 0, 1);
          if (tail > 0) perLed[k.ledIndex] = add(perLed[k.ledIndex], scale(blend(sec, base, tail), bri * tail));
        } break;
      }
      case 'matrix': {
        setAll([0,0,0]);
        for (const k of KEY_LAYOUT) {
          const col = Math.round(k.x * 2); const speed = 0.0012 * sf * (0.6 + ((col * 53) % 10) / 20);
          const drop = ((t * speed + (col * 0.21)) % 1); const y = k.row / 4; const dist = (drop - y + 1) % 1;
          const tail = dist < 0.35 ? (1 - dist/0.35) : 0; if (tail>0) perLed[k.ledIndex] = scale([40,255,90], bri * tail);
        } break;
      }
      case 'color_chase': {
        setKeys(k => { const d=dirValue(k); const pos=((d - t*0.00035*sf)%1+1)%1; const band=Math.exp(-Math.pow((pos-0.5)*(4+dens*6),2)); return scale(blend(base,sec,pos), bri*(0.05+band*0.95)); }); break;
      }
      case 'scanner': {
        const pos=((Math.sin(t*0.0016*sf)+1)/2); setKeys(k=>{ const dist=Math.abs(dirValue(k)-pos); const glow=clamp(1-dist*(4-dens*2),0,1); return scale(blend(sec,base,glow), bri*(0.03+glow)); }); break;
      }
      case 'twinkle': {
        setKeys(k => { const seed=k.ledIndex*131 + Math.floor(t/(500-dens*300+120)); const r=Math.abs(Math.sin(seed*999)); const on=r>(0.78-dens*0.35); const tw=on?(0.4+0.6*Math.abs(Math.sin(t*0.005*sf+k.ledIndex))):0.03; const c=on?hsvToRgb((r*360+t*0.01)%360,0.8,1):base; return scale(c,bri*tw); }); break;
      }
      case 'pulse_rings': {
        setKeys(k => { const p=keyPos(k); const dist=Math.hypot(p.x-0.5,(p.y-0.5)*1.4); const ring=(Math.sin(dist*14 - t*0.005*sf)+1)/2; return scale(blend(base,sec,ring), bri*(0.08+ring*0.92)); }); break;
      }
      case 'comet': {
        const head=((t*0.00045*sf)%1); setKeys(k=>{ const d=dirValue(k); let dist=(head-d+1)%1; const tail=clamp(1-dist*(2.2-dens*1.2),0,1); return scale(blend(sec,base,clamp(1-dist,0,1)), bri*Math.pow(tail,1.5)); }); break;
      }
      case 'snake': {
        setAll([0,0,0]); const total=KEY_LAYOUT.length; const head=Math.floor((t*0.008*sf)%total); const len=4+Math.floor(dens*10);
        for(let i=0;i<len;i++){ const idx=(head-i+total)%total; const led=KEY_LAYOUT[idx].ledIndex; const fade=1-i/len; perLed[led]=scale(blend(sec,base,fade), bri*fade); }
        break;
      }
      case 'music_pulse': {
        const beat=Math.pow((Math.sin(t*0.006*sf)+1)/2,3); const beat2=Math.pow((Math.sin(t*0.006*sf*1.5+1.2)+1)/2,2);
        setKeys(k=>{ const p=keyPos(k); const colWave=(Math.sin(p.x*10 - t*0.004*sf)+1)/2; const level=clamp(0.12+beat*0.55*colWave+beat2*0.35*(1-p.y),0,1); return scale(blend(base,sec,p.x), bri*level); }); break;
      }
      case 'reactive': {
        setAll([0,0,0]);
        const life = Math.max(350, 1100 - dens * 600);
        state.reactive = state.reactive.filter(r => (t - r.t) < life);
        for (const r of state.reactive) {
          const age=(t-r.t)/life; const intensity=(1-age)*(1-age); const col=scale(hexToRgb(r.color||state.color), bri*intensity);
          const origin=keyByLed.get(r.ledIndex) || KEY_LAYOUT[0]; const op=keyPos(origin);
          for (const k of KEY_LAYOUT) { const p=keyPos(k); const dist=Math.hypot(p.x-op.x,(p.y-op.y)*0.9); const fall=Math.max(0,1-dist*(2.4-dens*1.0)); if(fall<=0) continue; perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(col, fall*100)); }
        } break;
      }
      case 'ripple': {
        setAll([0,0,0]);
        const life = 1400 - dens*500;
        state.ripples = state.ripples.filter(r => (t - r.t) < life);
        for (const r of state.ripples) {
          const age=(t-r.t)/life; const radius=age*1.4; const width=0.12;
          for (const k of KEY_LAYOUT) { const p=keyPos(k); const dist=Math.hypot(p.x-r.x,(p.y-r.y)*1.1); const ring=Math.max(0,1-Math.abs(dist-radius)/width); if(ring<=0) continue; perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(hexToRgb(r.color), bri*ring*(1-age))); }
        } break;
      }
      case 'type_wave': {
        setAll([0,0,0]);
        const life = 1000;
        state.reactive = state.reactive.filter(r => (t - r.t) < life);
        for (const r of state.reactive) {
          const age=(t-r.t)/life; const origin=keyByLed.get(r.ledIndex); if(!origin) continue; const op=keyPos(origin);
          for (const k of KEY_LAYOUT) { const p=keyPos(k); const dist=Math.hypot(p.x-op.x,(p.y-op.y)*1.1); const ring=Math.max(0,1-Math.abs(dist-age*1.6)/0.18); if(ring<=0) continue; perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(hexToRgb(r.color||state.secondary), bri*ring*(1-age))); }
        } break;
      }
      case 'ripple_trail': {
        setAll([0,0,0]);
        const life = 1200;
        state.reactive = state.reactive.filter(r => (t - r.t) < life);
        for (const r of state.reactive) {
          const age=(t-r.t)/life; const origin=keyByLed.get(r.ledIndex); if(!origin) continue; const op=keyPos(origin);
          for (const k of KEY_LAYOUT) { const p=keyPos(k); const dx=p.x-op.x; const dy=p.y-op.y; const dist=Math.hypot(dx,dy);
            const bloom=Math.max(0,1-dist*(2.5-age*1.2))*(1-age); if(bloom<=0) continue;
            perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(hexToRgb(r.color||state.color), bri*bloom*0.9));
          }
        } break;
      }
      case 'starlight': {
        // mostly dark with occasional stars; keypress makes burst
        setAll([0,0,0]);
        setKeys(k => { const seed=k.ledIndex*7919 + Math.floor(t/700); const r=Math.abs(Math.sin(seed)); return r>0.93 ? scale([255,255,220], bri*(0.3+0.4*Math.abs(Math.sin(t*0.003+k.ledIndex)))) : [0,0,0]; });
        const life=900; state.reactive = state.reactive.filter(r => (t - r.t) < life);
        for (const r of state.reactive) { const age=(t-r.t)/life; const origin=keyByLed.get(r.ledIndex); if(!origin) continue; const op=keyPos(origin); for(const k of KEY_LAYOUT){ const p=keyPos(k); const dist=Math.hypot(p.x-op.x,(p.y-op.y)*0.9); const fall=Math.max(0,1-dist*2.2); if(fall<=0) continue; perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(hexToRgb(r.color||'#FFFFFF'), bri*(1-age)*fall)); } }
        break;
      }
      case 'perkey': {
        setKeys(k => {
          const colors = getPerKeyColors(k.ledIndex); if (!colors.length) return [0,0,0];
          if (colors.length === 1) return scale(hexToRgb(colors[0]), bri);
          const period = Math.max(250, 1800 - (state.speed * 14));
          const idx = Math.floor((t / period) % colors.length); const next=(idx+1)%colors.length; const frac=((t/period)%1);
          return scale(blend(hexToRgb(colors[idx]), hexToRgb(colors[next]), smoothstep(frac)), bri);
        }); break;
      }
      case 'custom': {
        renderCustom(perLed, t, setAll, setKeys, base, sec, bri, sf, dens); break;
      }
      default: setAll(scale(base, bri));
    }

    // per-key overlay on top of effects (except pure perkey which already is perkey)
    if (state.effect !== 'perkey') applyPerKeyOverlay(perLed, t);
    return perLed;
  }

  function renderCustom(perLed, t, setAll, setKeys, base, sec, bri, sf, dens) {
    const c = state.custom || DEFAULT_CUSTOM();
    const colors = (c.colors && c.colors.length ? c.colors : [state.color, state.secondary]).filter(Boolean);
    const dir = c.direction || state.direction;
    const spd = 0.15 + ((c.speed ?? state.speed) / 100) * 2.85;
    const den = clamp((c.density ?? state.density),0,100)/100;
    const b = clamp((c.brightness ?? state.brightness),0,100);
    const bg = c.useBackground ? hexToRgb(c.background || '#000000') : [0,0,0];
    setAll(scale(bg, b));

    if (c.mode === 'cycle') {
      const col = paletteColor(colors, t, c.speed ?? 50);
      setAll(scale(col, b));
    } else if (c.mode === 'gradient') {
      setKeys(k => { const d=clamp(dirValue(k,dir),0,1); const idx=d*(colors.length-1); const i=Math.floor(idx); const j=Math.min(colors.length-1,i+1); const f=idx-i; return scale(blend(hexToRgb(colors[i]), hexToRgb(colors[j]), f), b); });
    } else if (c.mode === 'wave') {
      setKeys(k => { const d=dirValue(k,dir); const phase=(t*0.003*spd) - d*(3.5+den*4); const w=(Math.sin(phase)+1)/2; const col=paletteColor(colors, t + d*800, c.speed ?? 50); return scale(col, b*(0.15+w*0.85)); });
    } else if (c.mode === 'chase') {
      setKeys(k => { const d=dirValue(k,dir); const pos=((d - t*0.00035*spd)%1+1)%1; const band=Math.exp(-Math.pow((pos-0.5)*(4+den*6),2)); const col=paletteColor(colors, t + d*1200, c.speed ?? 50); return scale(col, b*(0.05+band*0.95)); });
    } else if (c.mode === 'sparkle') {
      const baseC = paletteColor(colors, t, c.speed ?? 50);
      setAll(scale(baseC, b*0.08));
      setKeys(k => { const seed=k.ledIndex*9973; const period=Math.max(260,1400-den*900); const phase=(t+seed)%(period*2); const pop=phase<180?(1-phase/180):0; return add(perLed[k.ledIndex], scale(hexToRgb(colors[k.ledIndex % colors.length] || '#FFFFFF'), b*pop)); });
    } else if (c.mode === 'reactive') {
      setAll(c.useBackground ? scale(bg,b*0.2) : [0,0,0]);
      const life = Math.max(350, 1100 - den * 600);
      state.reactive = state.reactive.filter(r => (t - r.t) < life);
      for (const r of state.reactive) {
        const age=(t-r.t)/life; const intensity=(1-age)*(1-age); const col=scale(hexToRgb(r.color||colors[0]||state.color), b*intensity);
        const origin=keyByLed.get(r.ledIndex) || KEY_LAYOUT[0]; const op=keyPos(origin);
        for (const k of KEY_LAYOUT) { const p=keyPos(k); const dist=Math.hypot(p.x-op.x,(p.y-op.y)*0.9); const fall=Math.max(0,1-dist*(2.4-den*1.0)); if(fall<=0) continue; perLed[k.ledIndex]=add(perLed[k.ledIndex], scale(col, fall*100)); }
      }
    } else {
      // fallback gradient
      setKeys(k => { const d=clamp(dirValue(k,dir),0,1); return scale(blend(hexToRgb(colors[0]||'#00E5FF'), hexToRgb(colors[1]||colors[0]||'#FF2BD6'), d), b); });
    }
  }

  // ---------- packet builder (wired, verified) ----------
  function buildPacket(perLed) {
    const buf = new Uint8Array(PROTOCOL.reportSize);
    buf.set(PROTOCOL.header, 0);
    let offset = PROTOCOL.header.length;
    for (let i = 0; i < PROTOCOL.ledCount; i++) {
      const c = perLed[i] || [0,0,0];
      buf[offset++] = clamp(Math.round(c[0]),0,255) & 0xff;
      buf[offset++] = clamp(Math.round(c[1]),0,255) & 0xff;
      buf[offset++] = clamp(Math.round(c[2]),0,255) & 0xff;
    }
    return buf;
  }

  // ---------- HID transport ----------
  let device = null;
  let strategy = null;
  let raf = null;
  let loopTimer = null;
  let lastSend = 0;
  let sending = false;
  let connected = false;
  let listeners = { status: [], frame: [], log: [] };
  let reconnectTimer = null;
  let consecutiveFailures = 0;

  const emit = (name, payload) => { (listeners[name]||[]).forEach(fn => { try{ fn(payload); }catch(e){ console.error(e); } }); };
  const log = (msg, level='info') => { console[level==='error'?'error':level==='warn'?'warn':'log']('[Hydra]', msg); emit('log', {t:Date.now(), msg, level}); };
  function status(s, detail) { emit('status', { status: s, detail, connected, device: device ? { productName: device.productName, vendorId: device.vendorId, productId: device.productId, opened: device.opened } : null, strategy }); }

  function isTargetDevice(d) { return d && d.vendorId === PROTOCOL.vendorId && d.productId === PROTOCOL.wiredProductId; }
  function isVendorInterface(d) { return (d.collections || []).some(c => c.usagePage >= 0xFF00 && c.usagePage <= 0xFFFF); }
  function findReport(d, kind, reportId) { for (const col of (d.collections || [])) { const list = kind === 'feature' ? (col.featureReports||[]) : (col.outputReports||[]); const hit = list.find(r => r.reportId === reportId); if (hit) return hit; } return null; }
  function reportBytes(report) { const bits = (report.items || []).reduce((n,it)=> n + (it.reportSize||0)*(it.reportCount||0), 0); return Math.ceil(bits/8); }
  function hasWiredRgbChannel(d) { const f6=findReport(d,'feature',PROTOCOL.reportId); const o0=findReport(d,'output',0); const f6b=f6?reportBytes(f6):0; const o0b=o0?reportBytes(o0):0; return !!((f6 && (f6b===0||f6b>=PROTOCOL.reportSize-8)) || (o0 && (o0b===0||o0b>=PROTOCOL.reportSize))); }

  async function tryWrite(strat, buf) {
    try {
      if (strat.kind === 'feature') { await device.sendFeatureReport(strat.reportId, buf); }
      else { const pkt = new Uint8Array(PROTOCOL.reportSize + 1); pkt.set(PROTOCOL.headerWithId, 0); pkt.set(buf.subarray(PROTOCOL.header.length, PROTOCOL.header.length + (PROTOCOL.reportSize - PROTOCOL.header.length)), PROTOCOL.headerWithId.length); await device.sendReport(0, pkt); }
      return true;
    } catch (e) { return false; }
  }
  async function detectStrategy() {
    const candidates = [];
    if (findReport(device, 'feature', PROTOCOL.reportId)) candidates.push({ kind:'feature', reportId: PROTOCOL.reportId, size: PROTOCOL.reportSize });
    if (findReport(device, 'output', 0)) candidates.push({ kind:'output', reportId: 0, size: PROTOCOL.reportSize + 1 });
    if (!candidates.length) { log('No verified wired RGB channel advertised (need feature #6 or output #0).', 'error'); return null; }
    for (const cand of candidates) { const test = new Uint8Array(cand.size); test.set(PROTOCOL.header, 0); const ok = await tryWrite(cand, test); if (ok) { log(`Using ${cand.kind} report #${cand.reportId} (${cand.size}B)`); return cand; } log(`${cand.kind} report #${cand.reportId} rejected`, 'warn'); }
    return null;
  }
  async function requestAndConnect() {
    if (!('hid' in navigator)) { status('error', 'WebHID is not available. Use the Electron app or Chrome/Edge.'); log('WebHID unavailable. On Windows, run the packaged app or Chrome/Edge.', 'error'); return false; }
    try {
      status('connecting', 'Requesting device...');
      let devices = (await navigator.hid.getDevices()).filter(isTargetDevice);
      if (!devices.length) { const picked = await navigator.hid.requestDevice({ filters: [{ vendorId: PROTOCOL.vendorId, productId: PROTOCOL.wiredProductId }] }); devices = picked.filter(isTargetDevice); }
      if (!devices.length) { status('idle', 'No device selected'); return false; }
      const preferred = devices.find(d => isVendorInterface(d) && hasWiredRgbChannel(d)) || devices.find(d => hasWiredRgbChannel(d)) || devices.find(isVendorInterface) || devices[0];
      await openDevice(preferred); return true;
    } catch (e) { log(`Connect failed: ${e.message || e}`, 'error'); status('error', e.message || String(e)); return false; }
  }

  async function autoConnectSilent() {
    if (!('hid' in navigator) || connected) return false;
    try {
      const devices = (await navigator.hid.getDevices()).filter(d => isTargetDevice(d) && isVendorInterface(d) && hasWiredRgbChannel(d));
      if (devices.length) {
        log('Auto-connecting to previously permitted Hydra 10...');
        await openDevice(devices[0]);
        return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }
  async function openDevice(d) {
    await closeDevice(false); device = d;
    if (!isTargetDevice(device)) { log(`Refusing device ${hex4(device.vendorId)}:${hex4(device.productId)} (not Hydra 10 wired target).`, 'error'); status('error', 'Not a Hydra 10 USB device'); device = null; return; }
    log(`Opening ${device.productName || 'HID device'} (${hex4(device.vendorId)}:${hex4(device.productId)})`);
    if (!device.opened) await device.open();
    if (!isVendorInterface(device)) {
      log('Selected interface is not a vendor RGB interface; trying to find a vendor interface...', 'warn');
      const all = (await navigator.hid.getDevices()).filter(x => isTargetDevice(x) && isVendorInterface(x) && hasWiredRgbChannel(x));
      if (all.length) { try { await device.close(); } catch(e){} device = all[0]; if (!device.opened) await device.open(); log('Switched to vendor RGB interface.'); }
      else { log('No vendor RGB interface available. The RGB channel lives on the vendor (0xFF00) interface.', 'error'); status('error', 'No vendor RGB interface found'); await closeDevice(false); return; }
    }
    if (!hasWiredRgbChannel(device)) { log('Device does not advertise the verified wired RGB channel. Refusing to send blind writes.', 'error'); status('error', 'RGB channel not found on this interface'); await closeDevice(false); return; }
    strategy = await detectStrategy(); if (!strategy) { status('error', 'No working report strategy'); await closeDevice(false); return; }
    connected = true; consecutiveFailures = 0; status('connected', `Connected (${strategy.kind} #${strategy.reportId})`); log(`Connected. Strategy: ${strategy.kind} report #${strategy.reportId}, ${strategy.size} bytes.`); startLoop();
  }
  async function closeDevice(userInitiated=true) { stopLoop(); if (device) { try { if (device.opened) await device.close(); } catch(e) { /* ignore */ } } const was = connected; device = null; strategy = null; connected = false; sending = false; if (was || userInitiated) status('disconnected', userInitiated ? 'Disconnected' : 'Connection closed'); }
  async function disconnect() { clearTimeout(reconnectTimer); reconnectTimer = null; await sendAllOff(true); await closeDevice(true); log('Disconnected by user.'); }
  function startLoop() {
    stopLoop();
    const tick = async () => {
      const ts = performance.now();
      if (ts - lastSend < 25) return;
      lastSend = ts;
      const frame = computeFrame(ts);
      emit('frame', frame);
      await sendFrame(frame);
    };
    // Use setInterval (not rAF) so effects keep running when window is unfocused/minimized.
    loopTimer = setInterval(tick, 33);
    // Also run one immediate tick.
    tick().catch(() => {});
  }
  function stopLoop() { if (loopTimer) { clearInterval(loopTimer); loopTimer = null; } if (raf) { cancelAnimationFrame(raf); raf = null; } }
  async function sendFrame(perLed) {
    if (!device || !device.opened || !strategy || sending) return; sending = true; const buf = buildPacket(perLed); const ok = await tryWrite(strategy, buf); sending = false;
    if (ok) { consecutiveFailures = 0; return; } consecutiveFailures++; if (consecutiveFailures >= 5) { log('Repeated write failures. Re-detecting strategy...', 'warn'); const s = await detectStrategy(); if (s) { strategy = s; consecutiveFailures = 0; } else { log('Device stopped accepting frames. Disconnecting.', 'error'); consecutiveFailures = 0; await closeDevice(false); scheduleReconnect(); } }
  }
  async function sendAllOff(force=false) { if (!device || !device.opened || !strategy) return; const frame = Array.from({length: PROTOCOL.ledCount}, () => [0,0,0]); const buf = buildPacket(frame); try { await tryWrite(strategy, buf); if (force) log('Sent all-off frame.'); } catch(e) {} }
  async function restoreDefaults() { state.effect = 'off'; state.brightness = 100; await sendAllOff(true); log('Restored to safe default (lighting off).'); emit('status', { status: connected ? 'connected' : 'disconnected', detail: 'Restored defaults (off)', connected, device: device?{productName:device.productName,vendorId:device.vendorId,productId:device.productId}:null, strategy }); }
  function scheduleReconnect() { clearTimeout(reconnectTimer); reconnectTimer = setTimeout(async () => { try { const devices = (await navigator.hid.getDevices()).filter(d => isTargetDevice(d) && isVendorInterface(d) && hasWiredRgbChannel(d)); if (devices.length) { log('Auto-reconnecting to Hydra 10...'); await openDevice(devices[0]); } else scheduleReconnect(); } catch(e) { scheduleReconnect(); } }, 2000); }
  if ('hid' in navigator) {
    navigator.hid.addEventListener('disconnect', (e) => { if (device && e.device === device) { log('Device disconnected.', 'warn'); closeDevice(false).then(scheduleReconnect); } });
    navigator.hid.addEventListener('connect', (e) => { if (!connected && isTargetDevice(e.device)) { log('Hydra 10 detected. Auto-connecting...', 'info'); openDevice(e.device).catch(()=>{}); } });
  }

  // Keep effects running when the app is unfocused/minimized.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && connected) startLoop(); });
  window.addEventListener('focus', () => { if (connected) startLoop(); });
  window.addEventListener('blur', () => { /* intentionally no-op: do NOT stop effects on unfocus */ });
  function getDiagnostics() { return { supported: ('hid' in navigator), connected, device: device ? { productName: device.productName, vendorId: device.vendorId, productId: device.productId, opened: device.opened, collections: (device.collections||[]).map(c => ({ usagePage: '0x'+c.usagePage.toString(16), usage: '0x'+c.usage.toString(16), featureReports: (c.featureReports||[]).map(r=>({reportId:r.reportId, bytes: reportBytes(r)})), outputReports: (c.outputReports||[]).map(r=>({reportId:r.reportId, bytes: reportBytes(r)})), inputReports: (c.inputReports||[]).map(r=>({reportId:r.reportId, bytes: reportBytes(r)})), })) } : null, strategy, config: { ...state, perKeyCount: Object.keys(state.perKey).length } }; }
  async function testPattern() { if (!connected) { log('Connect first.', 'warn'); return; } const colors = [[255,0,0],[0,255,0],[0,0,255],[255,255,255],[0,0,0]]; const prev = state.effect; state.effect = 'off'; for (const c of colors) { const frame = Array.from({length: PROTOCOL.ledCount}, () => c); await sendFrame(frame); await new Promise(r=>setTimeout(r, 350)); } state.effect = prev; log('Test pattern complete.'); }
  function hex4(v){ return '0x'+(v>>>0).toString(16).toUpperCase().padStart(4,'0'); }

  window.HydraEngine = {
    PROTOCOL, KEY_LAYOUT, state,
    on(name, fn){ (listeners[name]||(listeners[name]=[])).push(fn); },
    connect: requestAndConnect, autoConnectSilent, disconnect, restoreDefaults, sendAllOff, testPattern, getDiagnostics,
    setEffect(name){ state.effect = name; log(`Effect: ${name}`); },
    setColor(hex){ state.color = hex; },
    setSecondary(hex){ state.secondary = hex; },
    setBrightness(v){ state.brightness = clamp(+v,0,100); },
    setSpeed(v){ state.speed = clamp(+v,0,100); },
    setDirection(v){ state.direction = v; },
    setDensity(v){ state.density = clamp(+v,0,100); },
    setPerKeyOverlay(v){ state.perKeyOverlay = !!v; },
    setPerKey(ledIndex, hex){ setPerKeyValue(ledIndex, hex); },
    clearPerKey(ledIndex){ delete state.perKey[ledIndex]; },
    setPerKeyOff(ledIndex){ state.perKey[ledIndex] = OFF_SENTINEL; },
    isPerKeyOff,
    clearAllPerKey(){ state.perKey = {}; },
    fillPerKey(hex){ for (const k of KEY_LAYOUT) state.perKey[k.ledIndex] = hex; },
    allKeysOff(){ for (const k of KEY_LAYOUT) state.perKey[k.ledIndex] = OFF_SENTINEL; },
    addPerKeyColor(ledIndex, hex){ if (isPerKeyOff(ledIndex)) delete state.perKey[ledIndex]; const cur=getPerKeyColors(ledIndex); const h=String(hex).toUpperCase(); if(!cur.includes(h)) cur.push(h); setPerKeyValue(ledIndex, cur.length===1?cur[0]:cur); },
    removePerKeyColor(ledIndex, hex){ const cur=getPerKeyColors(ledIndex).filter(c=>c!==String(hex).toUpperCase()); setPerKeyValue(ledIndex, cur.length===0?null:(cur.length===1?cur[0]:cur)); },
    getPerKeyColors,
    triggerReactive(ledIndex, color){ state.reactive.push({t: now(), ledIndex, color: color || state.color}); state.ripples.push({t: now(), x:(keyByLed.get(ledIndex)?.colFrac ?? 0.5), y:((keyByLed.get(ledIndex)?.row ?? 2)/4), color: color || state.secondary}); if (state.reactive.length>60) state.reactive=state.reactive.slice(-60); if (state.ripples.length>30) state.ripples=state.ripples.slice(-30); },
    getCustom(){ return { ...state.custom, colors: [...(state.custom.colors||[])] }; },
    setCustom(patch){ state.custom = { ...state.custom, ...patch }; if (patch.colors) state.custom.colors = [...patch.colors]; saveCustom(); },
    saveCustom(){ saveCustom(); log('Custom effect saved.'); },
    applyConfig(cfg){
      if (!cfg || typeof cfg !== 'object') return;
      if (cfg.effect) state.effect = cfg.effect;
      if (cfg.color) state.color = cfg.color;
      if (cfg.secondary) state.secondary = cfg.secondary;
      if (typeof cfg.brightness === 'number') state.brightness = clamp(cfg.brightness,0,100);
      if (typeof cfg.speed === 'number') state.speed = clamp(cfg.speed,0,100);
      if (cfg.direction) state.direction = cfg.direction;
      if (typeof cfg.density === 'number') state.density = clamp(cfg.density,0,100);
      if (typeof cfg.perKeyOverlay === 'boolean') state.perKeyOverlay = cfg.perKeyOverlay;
      if (cfg.perKey && typeof cfg.perKey === 'object') state.perKey = { ...cfg.perKey };
      if (cfg.custom && typeof cfg.custom === 'object') { state.custom = { ...DEFAULT_CUSTOM(), ...cfg.custom }; saveCustom(); }
    },
    exportConfig(){ return { format:'hydra10-rgb-profile', version:3, exportedAt:new Date().toISOString(), device:{ name: PROTOCOL.name, vendorId: PROTOCOL.vendorId, productId: PROTOCOL.wiredProductId }, config:{ effect:state.effect, color:state.color, secondary:state.secondary, brightness:state.brightness, speed:state.speed, direction:state.direction, density:state.density, perKeyOverlay:state.perKeyOverlay, perKey:{...state.perKey}, custom:{...state.custom, colors:[...(state.custom.colors||[])]} } }; },
    isConnected(){ return connected; },
    getState(){ return { ...state, perKey:{...state.perKey}, custom:{...state.custom, colors:[...(state.custom.colors||[])]} }; },
  };
})();
