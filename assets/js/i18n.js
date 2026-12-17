/* =========================================================
   ZENITUDE CONCIERGE — languages (English / Français)
   • Language = ?lang=fr|en in the link, else the visitor's last choice,
     else their browser language (French browsers get French).
   • Interface text: L('English', 'Français').
   • Content: any field "x_fr" replaces "x" in French when it is filled in;
     otherwise the English text is shown.
   ========================================================= */
(function () {
  'use strict';
  const SUPPORTED = ['en', 'fr'];
  let lang = 'en';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (SUPPORTED.includes(q)) { lang = q; localStorage.setItem('zen-lang', q); }
    else {
      const saved = localStorage.getItem('zen-lang');
      if (SUPPORTED.includes(saved)) lang = saved;
      else if (/^fr\b/i.test(navigator.language || '')) lang = 'fr';
    }
  } catch (e) {
    if (/^fr\b/i.test(navigator.language || '')) lang = 'fr';
  }
  document.documentElement.lang = lang;

  const L = (en, fr) => (lang === 'fr' && fr != null ? fr : en);

  const filled = (v) => (Array.isArray(v) ? v.some((x) => String(x || '').trim()) : typeof v === 'string' ? v.trim() !== '' : v != null);

  /* French "memory": when a text has no French version yet, look it up here.
     It is built from (1) the texts below — wording changed in the admin — and
     (2) every English/French pair in data/content.js. Matching ignores capitals,
     punctuation, italics stars and line breaks. */
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[*’'"“”]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const KNOWN = [
    ['Each service is tailored to your individual preferences with meticulous attention to detail. From a seamless airport welcome to private dinner prepared by a chef on a secluded beach or a bespoke itinerary across the islands, we take care of every arrangement - so you can simply enjoy your time here.\n\nDiscretion, precision and unwavering reliability are at the heart of how we look after every client.',
     "Chaque service est adapté à vos préférences, avec une attention méticuleuse portée au moindre détail. D'un accueil fluide à l'aéroport à un dîner privé préparé par un chef sur une plage isolée, en passant par un itinéraire sur mesure à travers les îles, nous nous occupons de tout — pour que vous profitiez simplement de votre séjour.\n\nDiscrétion, précision et fiabilité sans faille sont au cœur de notre façon de prendre soin de chaque client."],
    ['Each service is tailored to your individual preferences with meticulous attention to detail. From a seamless airport welcome to private dinner prepared by a chef on a secluded beach or a bespoke itinerary across the islands, we take care of every arrangement - so you can simply enjoy your time here.',
     "Chaque service est adapté à vos préférences, avec une attention méticuleuse portée au moindre détail. D'un accueil fluide à l'aéroport à un dîner privé préparé par un chef sur une plage isolée, en passant par un itinéraire sur mesure à travers les îles, nous nous occupons de tout — pour que vous profitiez simplement de votre séjour."],
    ['Discretion, precision and unwavering reliability are at the heart of how we look after every client.',
     'Discrétion, précision et fiabilité sans faille sont au cœur de notre façon de prendre soin de chaque client.'],
    ["Before you arrive,\nwe're already at your service.", 'Avant votre arrivée,\nnous sommes déjà à votre service.'],
    ['Premier Concierge & Butler Services', 'Conciergerie & majordome haut de gamme'],
    ['Crafting exceptional *experiences,* one detail at a time.', "Nous créons des *expériences* d'exception, un détail à la fois."],
  ];
  let MEMORY = null;
  function memory() {
    if (MEMORY) return MEMORY;
    MEMORY = new Map();
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      for (const [k, v] of Object.entries(o)) {
        const fr = o[k + '_fr'];
        if (typeof v === 'string' && typeof fr === 'string' && v.trim() && fr.trim()) MEMORY.set(norm(v), fr);
        else if (Array.isArray(v) && Array.isArray(fr)) v.forEach((x, i) => { if (typeof x === 'string' && typeof fr[i] === 'string' && x.trim() && fr[i].trim()) MEMORY.set(norm(x), fr[i]); });
        if (typeof v === 'object') walk(v);
      }
    };
    walk(window.ZEN_DEFAULT_CONTENT);
    KNOWN.forEach(([en, fr]) => MEMORY.set(norm(en), fr));
    MEMORY.delete('');
    return MEMORY;
  }
  // Paragraph by paragraph, so a text where only one paragraph was edited still gets the others in French.
  function recall(text) {
    const m = memory();
    const whole = m.get(norm(text));
    if (whole) return whole;
    if (!/\n\s*\n/.test(text)) return text;
    return text.split(/(\n\s*\n)/).map((part) => (/^\n\s*\n$/.test(part) ? part : (m.get(norm(part)) || part))).join('');
  }

  // Technical values (page addresses, keys, links, photos…) must never be translated.
  const TECH = new Set(['slug', 'key', 'region', 'theme', 'type', 'id', 'image', 'photo', 'heroImage', 'aboutImage', 'heroVideo', 'video', 'poster', 'website', 'url', 'href', 'link', 'email', 'salesEmail', 'phone', 'whatsapp', 'mapQuery', 'budget', 'name', 'author', 'siteName', 'gallery', 'published', '_migrations']);
  function localize(o) {
    if (lang === 'en' || !o || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o.map((x) => (typeof x === 'string' ? (/^[\w-]+$/.test(x) ? x : recall(x)) : localize(x)));
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (k.endsWith('_fr')) continue;
      const tr = o[k + '_fr'];
      out[k] = filled(tr) ? tr : typeof v === 'string' ? (TECH.has(k) || /^[\w-]+$/.test(v) ? v : recall(v)) : localize(v);
    }
    return out;
  }

  // Link to the current page in another language.
  function urlFor(target) {
    const u = new URL(location.href);
    u.searchParams.set('lang', target);
    return u.pathname.split('/').pop() + u.search + u.hash;
  }

  window.ZenLang = { lang, L, localize, urlFor, SUPPORTED };
})();
