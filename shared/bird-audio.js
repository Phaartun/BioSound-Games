(() => {
  const G = (window.BioGames = window.BioGames || {});

  const BIRDS = [
    { id: 'sabia', name: 'Sabiá-laranjeira', sci: 'Turdus rufiventris', minHz: 1000, maxHz: 4000, band: '1.0–4.0 kHz', commonsFile: 'File:Turdus_rufiventris.ogg', hint: 'Canto flautado, melódico e pausado.' },
    { id: 'bemtevi', name: 'Bem-te-vi', sci: 'Pitangus sulphuratus', minHz: 2000, maxHz: 8000, band: '2.0–8.0 kHz', commonsFile: 'File:Pitangus_sulphuratus_call.ogg', hint: 'Chamado trissilábico forte e agudo.' },
    { id: 'ticotico', name: 'Tico-tico', sci: 'Zonotrichia capensis', minHz: 2400, maxHz: 6000, band: '2.4–6.0 kHz', commonsFile: 'File:Canto_de_un_Zonotrichia_capensis.ogg', hint: 'Notas claras seguidas de trinado rápido.' },
    { id: 'coleirinho', name: 'Coleirinho', sci: 'Sporophila caerulescens', minHz: 3500, maxHz: 9000, band: '3.5–9.0 kHz', commonsFile: 'File:Sporophila_caerulescens.ogg', hint: 'Canto metálico e bem agudo ("tui-tui").' },
    { id: 'canario', name: 'Canário-da-terra', sci: 'Sicalis flaveola', minHz: 2200, maxHz: 8200, band: '2.2–8.2 kHz', commonsFile: 'File:Sicalis_flaveola.ogg', hint: 'Frases curtas com vibrato e assobios descendentes.' },
    { id: 'joaodebarro', name: 'João-de-barro', sci: 'Furnarius rufus', minHz: 1500, maxHz: 10000, band: '1.5–10 kHz', commonsFile: 'File:Furnarius_rufus.ogg', hint: 'Dueto polifônico acelerado e estridente.' },
    { id: 'corruira', name: 'Corruíra', sci: 'Troglodytes musculus', minHz: 1580, maxHz: 7800, band: '1.6–7.8 kHz', commonsFile: 'File:Troglodytes_aedon_-_House_Wren_XC142580.ogg', hint: 'Cascata vibrante e rápida de notas variadas.' },
    { id: 'queroquero', name: 'Quero-quero', sci: 'Vanellus chilensis', minHz: 1200, maxHz: 6200, band: '1.2–6.2 kHz', commonsFile: 'File:Vanellus_chilensis.ogg', hint: 'Chamado territorial seco ("té-téu").' },
    { id: 'tiziu', name: 'Tiziu', sci: 'Volatinia jacarina', minHz: 3500, maxHz: 9200, band: '3.5–9.2 kHz', commonsFile: 'File:Volatinia_jacarina.ogg', hint: 'Estalo metálico curtíssimo e ascendente.' },
    { id: 'coruja', name: 'Coruja-buraqueira', sci: 'Athene cunicularia', minHz: 600, maxHz: 2400, band: '0.6–2.4 kHz', commonsFile: 'File:Athene_cunicularia.ogg', hint: 'Piado grave e aveludado em duas sílabas.' },
    { id: 'gaviao', name: 'Gavião-carijó', sci: 'Rupornis magnirostris', minHz: 2000, maxHz: 5500, band: '2.0–5.5 kHz', commonsFile: 'File:Rupornis_magnirostris.ogg', hint: 'Assobio penetrante e descendente.' },
    { id: 'nightingale', name: 'Rouxinol-comum', sci: 'Luscinia megarhynchos', minHz: 1400, maxHz: 7500, band: '1.4–7.5 kHz', commonsFile: 'File:Luscinia_megarhynchos_-_Common_Nightingale_XC135370.ogg', hint: 'Crescendos puros e trinados rápidos.' },
  ];

  function freqToColor(hz) {
    const minF = 300;
    const maxF = 10000;
    const clamped = Math.max(minF, Math.min(maxF, hz || minF));
    const t = (Math.log(clamped) - Math.log(minF)) / (Math.log(maxF) - Math.log(minF));
    const hue = 12 + t * 265;
    return { hue, t, css: `hsl(${hue.toFixed(0)}, 95%, 62%)` };
  }

  const urlCache = new Map();
  async function resolveCommonsUrl(title) {
    if (!title) return null;
    if (urlCache.has(title)) return urlCache.get(title);
    const endpoint =
      'https://commons.wikimedia.org/w/api.php?action=query' +
      `&titles=${encodeURIComponent(title)}&prop=videoinfo&viprop=derivatives|url&format=json&origin=*`;
    const r = await fetch(endpoint);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const d = await r.json();
    const pages = d && d.query && d.query.pages ? Object.values(d.query.pages) : [];
    const vi = pages[0] && pages[0].videoinfo && pages[0].videoinfo[0];
    if (!vi) return null;
    const mp3 = (vi.derivatives || []).find((x) => (x.type && x.type.includes('mpeg')) || (x.src && x.src.endsWith('.mp3')));
    const raw = (mp3 && mp3.src) || vi.url;
    const url = raw && raw.startsWith('//') ? `https:${raw}` : raw;
    if (url) urlCache.set(title, url);
    return url;
  }

  // Fallback bioacoustic synthesis when offline or CORS-blocked
  function playSynthBird(ctx, dest, bird) {
    const base = (bird.minHz + bird.maxHz) * 0.48;
    const count = bird.id === 'coruja' ? 2 : bird.id === 'tiziu' ? 3 : 6;
    for (let i = 0; i < count; i++) {
      const t0 = ctx.currentTime + 0.05 + i * (bird.id === 'coruja' ? 0.36 : 0.17);
      const dur = bird.id === 'coruja' ? 0.28 : 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const f1 = Math.max(400, base * (0.88 + (i % 3) * 0.11));
      const f2 = Math.max(400, base * (1.08 - (i % 2) * 0.15));
      osc.frequency.setValueAtTime(f1, t0);
      osc.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.24, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }
  }

  // Lightweight 3D + 2D Mini Visualizer shared by both games
  function createMiniVisualizer(canvas3d, canvasSpec) {
    const ctx3d = canvas3d.getContext('2d');
    const ctxSpec = canvasSpec ? canvasSpec.getContext('2d') : null;
    const nodes = [];
    let yaw = 0.4;
    let time = 0;

    function draw(freqData, sampleRate, domFreq, amp) {
      time += 0.035;
      yaw += 0.009;
      const W = canvas3d.width;
      const H = canvas3d.height;
      ctx3d.fillStyle = '#04070d';
      ctx3d.fillRect(0, 0, W, H);

      if (amp > 0.05 && domFreq > 300) {
        const col = freqToColor(domFreq);
        const angle = time * 1.6 + col.t * Math.PI * 2;
        const rad = 40 + amp * 130;
        nodes.push({
          x: Math.cos(angle) * rad,
          y: (col.t - 0.5) * 140,
          z: Math.sin(angle) * rad,
          hue: col.hue,
          amp,
          life: 1,
        });
        if (nodes.length > 90) nodes.shift();
      }

      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const pts = [];
      for (let i = nodes.length - 1; i >= 0; i--) {
        const n = nodes[i];
        n.life -= 0.012;
        if (n.life <= 0) {
          nodes.splice(i, 1);
          continue;
        }
        const x1 = n.x * cosY - n.z * sinY;
        const z1 = n.x * sinY + n.z * cosY;
        const scale = 360 / (420 + z1);
        pts.push({ sx: W * 0.5 + x1 * scale, sy: H * 0.5 - n.y * scale, scale, n });
      }

      if (pts.length > 1) {
        ctx3d.lineWidth = 1.2;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          ctx3d.strokeStyle = `hsla(${b.n.hue.toFixed(0)}, 90%, 65%, ${(Math.min(a.n.life, b.n.life) * 0.55).toFixed(2)})`;
          ctx3d.beginPath();
          ctx3d.moveTo(a.sx, a.sy);
          ctx3d.lineTo(b.sx, b.sy);
          ctx3d.stroke();
        }
      }

      pts.forEach(({ sx, sy, scale, n }) => {
        const sz = Math.max(2, (3 + n.amp * 6) * scale);
        ctx3d.fillStyle = `hsla(${n.hue.toFixed(0)}, 95%, 62%, ${(n.life * 0.35).toFixed(2)})`;
        ctx3d.fillRect(sx - sz, sy - sz, sz * 2, sz * 2);
        ctx3d.fillStyle = `rgba(255,255,255,${n.life.toFixed(2)})`;
        ctx3d.fillRect(sx - 1.5, sy - 1.5, 3, 3);
      });

      if (ctxSpec && freqData && freqData.length > 0) {
        const SW = canvasSpec.width;
        const SH = canvasSpec.height;
        ctxSpec.drawImage(canvasSpec, 1, 0, SW - 1, SH, 0, 0, SW - 1, SH);
        ctxSpec.fillStyle = '#04060a';
        ctxSpec.fillRect(SW - 1, 0, 1, SH);
        const nyq = (sampleRate || 48000) / 2;
        const binHz = nyq / freqData.length;
        const logMin = Math.log(300);
        const logSpan = Math.log(10000) - logMin;
        for (let y = 0; y < SH; y++) {
          const hz = Math.exp(logMin + (1 - y / (SH - 1)) * logSpan);
          const bin = Math.min(freqData.length - 1, Math.max(1, Math.round(hz / binHz)));
          const mag = freqData[bin] / 255;
          if (mag < 0.08) continue;
          const c = freqToColor(hz);
          ctxSpec.fillStyle = `hsla(${c.hue.toFixed(0)}, 95%, ${(25 + mag * 50).toFixed(0)}%, ${Math.min(1, mag * 1.3).toFixed(2)})`;
          ctxSpec.fillRect(SW - 1, y, 1, 1);
        }
      }
    }

    return { draw, clear: () => nodes.splice(0, nodes.length) };
  }

  // Fetch global Xeno-canto (XC) real bird recordings from Wikimedia Commons (zero API key, CORS-friendly)
  async function fetchGlobalBirdPool(limit = 30) {
    try {
      const offset = Math.floor(Math.random() * 60);
      const url =
        'https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6' +
        `&srsearch=${encodeURIComponent('XC filetype:audio')}` +
        `&srlimit=${limit}&sroffset=${offset}&format=json&origin=*`;
      const r = await fetch(url);
      if (!r.ok) return [];
      const d = await r.json();
      const hits = (d && d.query && d.query.search) || [];
      const seen = new Set();
      const out = [];
      for (const h of hits) {
        if (!/\bXC\d{3,}\b/i.test(h.title)) continue;
        if (/^File:(En|Nl|De|Fr|Es|Pt|It|Ru|LL-Q\d+)-|spoken|pronunciation/i.test(h.title)) continue;
        const clean = h.title.replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ');
        const noXc = clean.replace(/\bXC\d+\b/gi, '').replace(/\([^)]*\)/g, '').trim();
        const parts = noXc.split(/\s*-\s*/).map((p) => p.trim()).filter(Boolean);
        const sci = parts[0] || noXc;
        const name = parts[1] || parts[0] || clean;
        const key = sci.toLowerCase();
        if (!name || seen.has(key)) continue;
        seen.add(key);
        out.push({
          id: `xc_${out.length}_${Date.now().toString(36)}`,
          name,
          sci,
          minHz: 1500,
          maxHz: 7500,
          band: 'Global · Xeno-canto CC',
          commonsFile: h.title,
          hint: 'Gravação real global do acervo Xeno-canto (Creative Commons).',
        });
      }
      return out;
    } catch (_) {
      return [];
    }
  }

  G.BIRDS = BIRDS;
  G.fetchGlobalBirdPool = fetchGlobalBirdPool;
  G.freqToColor = freqToColor;
  G.resolveCommonsUrl = resolveCommonsUrl;
  G.playSynthBird = playSynthBird;
  G.createMiniVisualizer = createMiniVisualizer;
})();
