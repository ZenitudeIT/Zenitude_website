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
  function localize(o) {
    if (lang === 'en' || !o || typeof o !== 'object') return o;
    if (Array.isArray(o)) return o.map(localize);
    const out = {};
    for (const [k, v] of Object.entries(o)) {
      if (k.endsWith('_fr')) continue;
      const tr = o[k + '_fr'];
      out[k] = filled(tr) ? tr : localize(v);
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
