/* =========================================================
   ZENITUDE CONCIERGE — page templates
   Renders every page from the content returned by ZenStore.
   All content is escaped before it touches the page.
   Interface text is bilingual through L('English', 'Français').
   ========================================================= */
(function () {
  'use strict';

  const { L, lang } = window.ZenLang;
  const FR = lang === 'fr';

  /* ---------- safe helpers ---------- */
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = (s) => esc(s).replace(/\*(.+?)\*/gs, '<em>$1</em>').replace(/\n/g, '<br>');
  const paras = (s, cls = '') => String(s || '').trim().split(/\n\s*\n/).filter((p) => p.trim())
    .map((p) => `<p${cls ? ` class="${cls}"` : ''}>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
  // Library images stored in Firestore are written "media:<id>". They render first as a
  // transparent pixel tagged with the id, then resolveMedia() swaps in the real image.
  const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  const MEDIA_TOKEN = /data:image\/gif;base64,R0lGODlhAQABAAAAACw=#media=([A-Za-z0-9]{1,64})/g;
  const img = (src) => {
    src = String(src || '').trim();
    if (!src) return '';
    const m = /^media:([A-Za-z0-9]{1,64})$/.exec(src);
    if (m) return PIXEL + '#media=' + m[1];
    if (/^https?:\/\//i.test(src) || /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(src)) return src;
    if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return ''; // block javascript:, etc.
    return src.replace(/^\/+/, '');
  };
  const vidSrc = (src) => {
    src = String(src || '').trim().replace(/^https?:\/\/(?:github\.com\/ZenitudeIT\/Zenitude_website\/(?:blob|raw)\/main|raw\.githubusercontent\.com\/ZenitudeIT\/Zenitude_website\/main)\//i, '').replace(/\?raw=true$/, '');
    if (!src) return '';
    if (/^https?:\/\//i.test(src)) return src;
    if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return '';
    return src.replace(/^\/+/, '');
  };
  const cssUrl = (u) => `url('${String(u).replace(/['"()\\\s]/g, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))}')`;
  const safeUrl = (u) => (/^(https?:\/\/|mailto:|tel:)/i.test(String(u || '').trim()) ? String(u).trim() : '');
  const pub = (arr) => (arr || []).filter((x) => x && x.published !== false);
  const pad = (n) => String(n).padStart(2, '0');
  const telHref = (p) => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
  const lowerFirst = (s) => String(s || '').charAt(0).toLowerCase() + String(s || '').slice(1);
  const A = 'assets/img/';

  const PAGE = document.body.dataset.page || 'home';
  const home = (hash) => (PAGE === 'home' ? '#' + hash : 'index.html#' + hash);
  const destUrl = (slug) => 'destination.html?slug=' + encodeURIComponent(slug);
  const expUrl = (slug) => 'experience.html?slug=' + encodeURIComponent(slug);
  const itinUrl = (slug) => 'itinerary.html?slug=' + encodeURIComponent(slug);
  const enquireUrl = (topic) => 'index.html?enquire=' + encodeURIComponent(topic) + '#contact';
  const staysUrl = (key) => 'stays.html?region=' + encodeURIComponent(key);
  const ACCOMMODATION = L('Accommodation', 'Hébergement');
  const stayEnquireUrl = (stay, region) => 'index.html?enquire=' + encodeURIComponent(ACCOMMODATION) + '&stay=' + encodeURIComponent(stay) + (region ? '&region=' + encodeURIComponent(region) : '') + '#contact';
  const REGION_ORDER = ['north', 'east', 'south', 'west', 'centre'];
  const DIR = { north: L('North', 'Nord'), east: L('East', 'Est'), south: L('South', 'Sud'), west: L('West', 'Ouest'), centre: L('Centre', 'Centre') };
  const BUDGET_FR = { Comfort: 'Confort', Premium: 'Premium', Luxury: 'Luxe', 'Ultra-luxury': 'Ultra-luxe' };
  const TYPE_FR = { Resort: 'Hôtel-resort', Hotel: 'Hôtel', 'Boutique hotel': 'Hôtel de charme', Villas: 'Villas', 'Private villa': 'Villa privée', Guesthouse: "Maison d'hôtes", Residences: 'Résidences' };
  // "in the West" / "dans l'Ouest"
  const regionIn = (r) => FR ? 'dans ' + lowerFirst(r.title || DIR[r.key]) : String(r.title || DIR[r.key]).replace(/^the\s+/i, 'the ');

  const ICONS = {
    air: '<path d="M8 36h34l10-8M20 36l-6 10M30 36v8M22 28h22a6 6 0 0 1 6 6M12 22h30M27 22v6"/>',
    land: '<path d="M4 50 22 22l10 14 8-10 20 24zM18 28l4 4 4-4"/><circle cx="48" cy="14" r="5"/>',
    sea: '<path d="M30 8v30M30 10l16 26H30M30 16 18 36h12M10 40h44l-6 8H16zM4 54c5 0 5-2 10-2s5 2 10 2 5-2 10-2 5 2 10 2 5-2 10-2 5 2 10 2"/>',
    butler: '<path d="M14 46h36M18 46c0-8 6-15 14-15s14 7 14 15M32 31v-4M29 27h6M10 50h44"/>',
    yacht: '<path d="M32 10v30M32 12l14 24H32M32 18 22 36h10M12 42h40l-6 8H18zM8 54c4 0 4-2 8-2s4 2 8 2 4-2 8-2 4 2 8 2 4-2 8-2 4 2 8 2"/>',
    compass: '<circle cx="32" cy="32" r="20"/><path d="m40 24-5 11-11 5 5-11zM32 8v4M32 52v4M8 32h4M52 32h4"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 64 64" aria-hidden="true">${ICONS[n] || ICONS.compass}</svg>`;

  /* ---------- header & footer ---------- */
  function langSwitch() {
    return `<div class="lang-switch" role="group" aria-label="${L('Language', 'Langue')}">${window.ZenLang.SUPPORTED.map((l) =>
      `<a href="${esc(window.ZenLang.urlFor(l))}" hreflang="${l}" lang="${l}"${l === lang ? ' class="is-active" aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('<span aria-hidden="true">|</span>')}</div>`;
  }

  function header(c, active) {
    const S = c.settings || {};
    const drop = (items, url) => items.map((x) => `<a href="${esc(url(x.slug))}">${esc(x.name)}</a>`).join('');
    const itins = pub(c.itineraries);
    return `
  <header class="header" id="header">
    <div class="header__inner container">
      <a href="index.html" class="header__brand" aria-label="${esc(S.siteName)} — ${L('home', 'accueil')}">
        <img src="${A}emblem-white.png" alt="" class="brand__emblem brand--light" />
        <img src="${A}emblem-green.png" alt="" class="brand__emblem brand--dark" />
        <img src="${A}wordmark-white.png" alt="${esc(S.siteName)}" class="brand__word brand--light" />
        <img src="${A}wordmark-green.png" alt="" class="brand__word brand--dark" />
      </a>
      <nav class="nav" id="nav" aria-label="${L('Main', 'Principal')}">
        <a href="${home('about')}">${L('About', 'À propos')}</a>
        <a href="${home('services')}">${L('Services', 'Services')}</a>
        ${pub(c.experiences).length ? `<div class="nav__group${active === 'experiences' ? ' is-active' : ''}">
          <a href="${home('experiences')}" class="nav__parent">${L('Experiences', 'Expériences')}</a>
          <div class="nav__drop">${drop(pub(c.experiences), expUrl)}</div>
        </div>` : ''}
        <div class="nav__group${active === 'destinations' ? ' is-active' : ''}">
          <a href="${home('destinations')}" class="nav__parent">${L('Destinations', 'Destinations')}</a>
          <div class="nav__drop">${drop(pub(c.destinations), destUrl)}</div>
        </div>
        ${itins.length ? `<div class="nav__group${active === 'itineraries' ? ' is-active' : ''}">
          <a href="${home('journeys')}" class="nav__parent">${L('Journeys', 'Voyages')}</a>
          <div class="nav__drop">${drop(itins, itinUrl)}</div>
        </div>` : ''}
        <div class="nav__group${active === 'stays' ? ' is-active' : ''}">
          <a href="${staysUrl((c.regions && c.regions[0] && c.regions[0].key) || 'north')}" class="nav__parent">${L('Stays', 'Séjours')}</a>
          <div class="nav__drop">${(c.regions || []).filter((r) => REGION_ORDER.includes(r.key)).map((r) => `<a href="${esc(staysUrl(r.key))}">${esc(r.title || DIR[r.key])}</a>`).join('')}</div>
        </div>
        <a href="team.html"${active === 'team' ? ' class="is-current"' : ''}>${L('Team', 'Équipe')}</a>
        <a href="${home('b2b')}">B2B</a>
        <a href="${home('contact')}" class="nav__cta">${L('Enquire', 'Contact')}</a>
        ${langSwitch()}
      </nav>
      <button class="burger" id="burger" aria-label="${L('Open menu', 'Ouvrir le menu')}" aria-expanded="false" aria-controls="nav"><span></span><span></span></button>
    </div>
  </header>`;
  }

  function whatsappHref(S, extra) {
    const num = String(S.whatsapp || '').replace(/\D+/g, '');
    if (!num) return '';
    const msg = (String(S.whatsappMessage || '').trim() + (extra ? ' ' + extra : '')).trim();
    return 'https://wa.me/' + num + (msg ? '?text=' + encodeURIComponent(msg + ' ') : '');
  }

  function footer(c) {
    const S = c.settings || {};
    const wa = whatsappHref(S);
    const social = [['Facebook', safeUrl(S.facebook)], ['Instagram', safeUrl(S.instagram)], ['LinkedIn', safeUrl(S.linkedin)], ['WhatsApp', wa]].filter(([, u]) => u);
    return `
  <footer class="footer">
    <div class="container">
      <div class="footer__top">
        <div>
          <img src="${A}logo-white.png" alt="${esc(S.siteName)}" class="footer__logo" />
          <p class="footer__contact"><a href="${esc(telHref(S.phone))}">${esc(S.phone)}</a><br /><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></p>
        </div>
        <div class="footer__cols">
          <div><h4>${L('Explore', 'Explorer')}</h4>
            <a href="${home('about')}">${L('About us', 'À propos')}</a><a href="team.html">${L('Our team', 'Notre équipe')}</a><a href="${home('services')}">${L('Services', 'Services')}</a><a href="${staysUrl('north')}">${L('Hotels &amp; villas', 'Hôtels &amp; villas')}</a>
            ${pub(c.itineraries).length ? `<a href="${home('journeys')}">${L('Sample journeys', 'Exemples de voyages')}</a>` : ''}
            ${pub(c.experiences).map((x) => `<a href="${esc(expUrl(x.slug))}">${esc(L(x.name + ' experiences', 'Expériences ' + x.name))}</a>`).join('')}
          </div>
          <div><h4>${L('Destinations', 'Destinations')}</h4>${pub(c.destinations).map((d) => `<a href="${esc(destUrl(d.slug))}">${esc(d.name)}</a>`).join('')}</div>
          <div><h4>${L('Follow', 'Suivez-nous')}</h4>${social.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${l}</a>`).join('')}</div>
        </div>
      </div>
      <div class="footer__bottom">
        <p>© ${new Date().getFullYear()} ${esc(S.siteName)}. ${L('All rights reserved.', 'Tous droits réservés.')}</p>
        <p><a href="privacy.html">${L('Privacy Policy', 'Confidentialité')}</a> · <a href="terms.html">${L('Terms', 'Conditions')}</a></p>
      </div>
    </div>
  </footer>
  ${wa ? `<a href="${esc(wa)}" class="wa-btn" target="_blank" rel="noopener" aria-label="${L('Chat with us on WhatsApp', 'Discuter avec nous sur WhatsApp')}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1.2-3.6A8 8 0 1 1 8.6 18.7z"/><path d="M9.2 8.6c.2-.5.6-.5.9-.5h.4c.2 0 .4.1.5.4l.6 1.4c.1.2 0 .4-.1.6l-.4.5c-.1.1-.1.3 0 .5.6 1 1.4 1.8 2.4 2.3.2.1.4.1.5-.1l.5-.6c.1-.2.4-.2.6-.1l1.4.7c.2.1.3.3.3.5 0 .5-.2 1.1-.7 1.4-.6.4-1.5.5-2.6.1-2-.8-3.5-2.4-4.3-4.3-.4-1.2-.3-2.1 0-2.8z"/></svg>
    <span class="wa-btn__label">WhatsApp</span>
  </a>` : ''}
  <a href="#top" class="to-top${wa ? ' to-top--raised' : ''}" id="toTop" aria-label="${L('Back to top', 'Retour en haut')}"><img src="${A}emblem-white.png" alt="" /></a>`;
  }

  /* ---------- contact (home) ---------- */
  function contact(c) {
    const S = c.settings || {};
    const interests = [L('Private Butler / Concierge', 'Majordome privé / Conciergerie'), L('Yacht Charter & Fishing', 'Yacht & pêche au gros'),
      ...pub(c.experiences).map((x) => L(x.name + ' experiences', 'Expériences ' + x.name)),
      ...pub(c.destinations).map((d) => d.name),
      ...pub(c.itineraries).map((t) => t.name),
      L('Transfers', 'Transferts'), ACCOMMODATION, L('B2B Partnership', 'Partenariat B2B'), L('Other', 'Autre')];
    return `
    <section class="contact section" id="contact">
      <div class="container contact__grid">
        <div class="contact__info">
          <p class="eyebrow reveal">${L('Contact', 'Contact')}</p>
          <h2 class="section__title reveal">${L('Let us craft <em>your experience</em>', 'Créons ensemble <em>votre expérience</em>')}</h2>
          <p class="reveal">${L("Tell us what you have in mind — we'll respond with a tailored proposal.", 'Dites-nous ce que vous avez en tête — nous vous répondrons avec une proposition sur mesure.')}</p>
          <dl class="details reveal">
            <div><dt>${L('Telephone', 'Téléphone')}</dt><dd><a href="${esc(telHref(S.phone))}">${esc(S.phone)}</a></dd></div>
            <div><dt>${L('Email', 'E-mail')}</dt><dd><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></dd></div>
            ${whatsappHref(S) ? `<div><dt>WhatsApp</dt><dd><a href="${esc(whatsappHref(S))}" target="_blank" rel="noopener">${esc(S.whatsapp)}</a></dd></div>` : ''}
            <div><dt>${L('Office', 'Bureau')}</dt><dd>${esc(S.address).replace(/\n/g, '<br>')}</dd></div>
            <div><dt>${L('Hours', 'Horaires')}</dt><dd>${esc(S.hours).replace(/\n/g, '<br>')}</dd></div>
          </dl>
        </div>
        <form class="form reveal" id="contactForm" novalidate data-email="${esc(S.email)}">
          <div class="form__row">
            <label class="field"><input type="text" name="name" placeholder=" " required maxlength="120" /><span>${L('Full name', 'Nom complet')}</span></label>
            <label class="field"><input type="email" name="email" placeholder=" " required maxlength="160" /><span>${L('Email address', 'Adresse e-mail')}</span></label>
          </div>
          <div class="form__row">
            <label class="field"><input type="tel" name="phone" placeholder=" " maxlength="40" /><span>${L('Phone (optional)', 'Téléphone (facultatif)')}</span></label>
            <label class="field field--select">
              <select name="interest" required><option value="" disabled selected hidden></option>${interests.map((o) => `<option>${esc(o)}</option>`).join('')}</select>
              <span>${L("I'm interested in", 'Je suis intéressé(e) par')}</span>
            </label>
          </div>
          <div class="form__row">
            <label class="field"><input type="date" name="date" placeholder=" " /><span>${L('Arrival date', "Date d'arrivée")}</span></label>
            <label class="field"><input type="number" name="guests" min="1" max="500" placeholder=" " /><span>${L('Guests', 'Voyageurs')}</span></label>
          </div>
          <label class="field"><textarea name="message" rows="4" placeholder=" " required maxlength="4000"></textarea><span>${L('Tell us about your plans', 'Parlez-nous de votre projet')}</span></label>
          <label class="hp" aria-hidden="true">Website <input type="text" name="website" tabindex="-1" autocomplete="off" /></label>
          <button type="submit" class="btn btn--green btn--full">${L('Send enquiry', 'Envoyer la demande')}</button>
          <p class="form__note" id="formNote" role="status"></p>
        </form>
      </div>
      ${S.mapQuery ? `<div class="map container reveal"><iframe title="${L('Office location', 'Emplacement du bureau')}" src="https://maps.google.com/maps?q=${esc(encodeURIComponent(S.mapQuery))}&amp;z=15&amp;hl=${lang}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>` : ''}
    </section>`;
  }

  const frame = (src, alt, cls = '') => `
          <div class="frame ${cls}${img(src) ? '' : ' frame--fallback'}">
            ${img(src) ? `<img src="${esc(img(src))}" alt="${esc(alt)}" loading="lazy" data-fallback />` : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />'}
            <img src="${A}emblem-white.png" alt="" class="frame__fallback-emblem" />
          </div>`;

  /* ---------- four-coasts compass (Mauritius page) ---------- */
  function compassSection(c, id) {
    const regions = c.regions || [];
    if (!regions.length) return '';
    const pos = { north: 'n', east: 'e', south: 's', west: 'w', centre: 'c' }, rot = { north: 0, east: 90, south: 180, west: 270, centre: 0 };
    const r0 = regions[0] || {};
    return `
    <section class="stays section" id="${id}">
      <div class="container">
        <div class="section__head">
          <p class="eyebrow reveal">${ACCOMMODATION}</p>
          <h2 class="section__title reveal">${L('Every coast, <em>one compass</em>', 'Chaque côte, <em>une boussole</em>')}</h2>
          <p class="section__intro reveal">${L('We help you select the perfect hotel or villa within your budget. Choose a coast of Mauritius to explore.', "Nous vous aidons à choisir l'hôtel ou la villa idéale selon votre budget. Choisissez une côte de Maurice à explorer.")}</p>
        </div>
        <div class="compass reveal">
          <div class="compass__wheel">
            <img src="${A}emblem-green.png" alt="" class="compass__emblem" id="compassEmblem" />
            ${regions.filter((r) => pos[r.key]).map((r, i) => `<button class="compass__pt compass__pt--${pos[r.key]}${i === 0 ? ' is-active' : ''}" data-key="${esc(r.key)}" data-title="${esc(r.title)}" data-kicker="${esc(r.kicker)}" data-desc="${esc(r.desc)}" data-rot="${rot[r.key]}">${esc(DIR[r.key])}</button>`).join('')}
          </div>
          <div class="compass__panel" aria-live="polite">
            <p class="compass__kicker" id="regionKicker">${esc(r0.kicker)}</p>
            <h3 class="compass__title" id="regionTitle">${esc(r0.title)}</h3>
            <p class="compass__desc" id="regionDesc">${esc(r0.desc)}</p>
            <a href="${esc(staysUrl(r0.key || 'north'))}" class="btn btn--green" id="stayLink">${L('Find my stay', 'Trouver mon séjour')}</a>
          </div>
        </div>
      </div>
    </section>`;
  }

  /* ---------- sample journeys (home) ---------- */
  function journeysSection(c) {
    const items = pub(c.itineraries);
    if (!items.length) return '';
    return `
    <section class="journeys section" id="journeys">
      <div class="container">
        <div class="section__head section__head--split">
          <div><p class="eyebrow reveal">${L('Sample journeys', 'Exemples de voyages')}</p><h2 class="section__title reveal">${L('Itineraries to <em>inspire you</em>', 'Des itinéraires pour <em>vous inspirer</em>')}</h2></div>
          <p class="section__intro reveal">${L('Ideas to start from — every journey is then tailored to your dates, budget and pace.', 'Des idées pour commencer — chaque voyage est ensuite adapté à vos dates, votre budget et votre rythme.')}</p>
        </div>
        <div class="journey-cards">${items.map((t) => { const pic = img(t.heroImage); return `
          <a class="journey-card journey-card--${esc(t.theme || 'mu')} reveal" href="${esc(itinUrl(t.slug))}">
            <div class="journey-card__art${pic ? ' has-photo' : ''}"${pic ? ` style="${esc('background-image:' + cssUrl(pic))}"` : ''}>
              <span class="journey-card__duration">${esc(t.duration)}</span>
            </div>
            <div class="journey-card__body">
              <p class="journey-card__for">${esc(t.idealFor)}</p>
              <h3>${esc(t.name)}</h3>
              <p>${esc(t.summary)}</p>
              <span class="dest__more">${L('View the journey →', 'Voir le voyage →')}</span>
            </div>
          </a>`; }).join('')}
        </div>
      </div>
    </section>`;
  }

  /* ---------- HOME ---------- */
  function pageHome(c) {
    const H = c.home || {};
    const exps = pub(c.experiences), dests = pub(c.destinations), tests = pub(c.testimonials);
    const regions = c.regions || [];
    const marquee = H.marquee || [];
    const titleLines = String(H.heroTitle || '').split('\n').map((l) => l.trim()).filter(Boolean);
    // Background videos: played one after another (admin → Home page → Hero video). Older single-video setting still works.
    const videos = (Array.isArray(H.heroVideos) ? H.heroVideos.map((v) => vidSrc(v && v.src)) : []).filter(Boolean);
    if (!videos.length && vidSrc(H.heroVideo)) videos.push(vidSrc(H.heroVideo));
    const video = videos[0] || '';
    const videoMobile = vidSrc(H.heroVideoMobile);
    // absolute address, so it also works inside the stylesheet variable (--poster)
    const poster = (() => { const p0 = img(H.heroPoster); try { return p0 && !/^(data:|blob:)/.test(p0) ? new URL(p0, location.href).href : p0; } catch (e) { return p0; } })();
    return `
    <section class="hero${video ? ' hero--video' : ''}"${video && poster ? ` style="${esc('--poster:' + cssUrl(poster))}"` : ''}>
      ${video ? `
      <div class="hero__video" aria-hidden="true">
        <video class="hero__media" muted loop playsinline preload="metadata"${poster ? ` poster="${esc(poster)}"` : ''} data-src="${esc(video)}" data-playlist="${esc(JSON.stringify(videos))}"${videoMobile ? ` data-src-mobile="${esc(videoMobile)}"` : ''}></video>
      </div>` : ''}
      <div class="hero__bg" aria-hidden="true">
        <img src="${A}emblem-white.png" alt="" class="hero__watermark" />
        <svg class="hero__waves" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0,192 C240,128 480,256 720,192 C960,128 1200,256 1440,192" />
          <path d="M0,224 C240,160 480,288 720,224 C960,160 1200,288 1440,224" />
          <path d="M0,256 C240,192 480,320 720,256 C960,192 1200,320 1440,256" />
        </svg>
      </div>
      <div class="hero__content container">
        <p class="eyebrow eyebrow--light reveal hero__eyebrow">${esc(H.heroEyebrow)}</p>
        <div class="hero__middle">${titleLines.length ? `
          <h1 class="hero__title">${titleLines.map((l) => `<span class="line"><span>${esc(l).replace(/\*(.+?)\*/g, '<em>$1</em>')}</span></span>`).join('')}</h1>` : ''}
        </div>
        <div class="hero__bottom">
        ${H.heroLead ? `<p class="hero__lead reveal${titleLines.length ? '' : ' hero__lead--big'}">${rich(H.heroLead)}</p>` : ''}
        <div class="hero__actions reveal">
          <a href="#contact" class="btn btn--gold">${L('Plan your experience', 'Planifier votre expérience')}</a>
          <a href="#services" class="btn btn--ghost">${L('Discover our services', 'Découvrir nos services')}</a>
        </div>
        </div>
      </div>
      <a href="#about" class="hero__scroll" aria-label="${L('Scroll to content', 'Faire défiler')}"><span>${L('Scroll', 'Défiler')}</span><i></i></a>
      ${video ? `
      <div class="hero__vctrl">
        <button type="button" class="hero__vbtn" data-video="toggle" aria-label="${L('Pause background video', 'Mettre la vidéo en pause')}" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-pause" d="M8 5v14M16 5v14"/><path class="i-play" d="M8 5l11 7-11 7z"/></svg>
        </button>
        ${H.heroVideoSound === 'yes' ? `
        <button type="button" class="hero__vbtn" data-video="sound" aria-label="${L('Turn sound on', 'Activer le son')}" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="i-on" d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/><path class="i-off" d="M17 9l5 6M22 9l-5 6"/></svg>
        </button>` : ''}
      </div>` : ''}
    </section>

    ${marquee.length ? `<div class="marquee" aria-hidden="true"><div class="marquee__track">${[...marquee, ...marquee].map((m) => `<span>${esc(m)}</span><b>✦</b>`).join('')}</div></div>` : ''}

    <section class="about section" id="about">
      <div class="container about__grid">
        <div class="about__media reveal">
          ${frame(H.aboutImage, L('A Zenitude Concierge representative welcoming guests', 'Une représentante de Zenitude Concierge accueille des clients'))}
          <div class="about__badge"><img src="${A}emblem-gold.png" alt="" /><span>${esc(H.aboutBadge).replace(/\n/g, '<br>')}</span></div>
        </div>
        <div class="about__text">
          <p class="eyebrow reveal">${esc(H.aboutEyebrow)}</p>
          <h2 class="section__title reveal">${rich(H.aboutTitle)}</h2>
          ${paras(H.aboutText, 'reveal')}
          <ul class="stats reveal">
            <li><strong data-count="${dests.length}">${dests.length}</strong><span>${L('Island<br />destinations', 'Destinations<br />insulaires')}</span></li>
            <li><strong>24/7</strong><span>${L('Tailored<br />assistance', 'Assistance<br />sur mesure')}</span></li>
            ${exps.length ? `<li><strong data-count="${exps.length}">${exps.length}</strong><span>${L('Realms —<br />air, land &amp; sea', 'Univers —<br />air, terre &amp; mer')}</span></li>`
              : `<li><strong data-count="${regions.length}">${regions.length}</strong><span>${L('Regions of<br />Mauritius', 'Régions de<br />Maurice')}</span></li>`}
          </ul>
        </div>
      </div>
    </section>

    <section class="services section section--cream" id="services">
      <div class="container">
        <div class="section__head">
          <p class="eyebrow reveal">${L('Signature Luxury Services', 'Services de luxe signature')}</p>
          <h2 class="section__title reveal">${rich(H.servicesTitle)}</h2>
          <p class="section__intro reveal">${esc(H.servicesIntro)}</p>
        </div>
        <div class="cards">${(c.services || []).map((s, i) => `
          <article class="card${i === 1 ? ' card--feature' : ''} reveal">
            <span class="card__num">${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][i] || i + 1}</span>
            <span class="card__icon">${icon(['butler', 'yacht', 'compass'][i % 3])}</span>
            <h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
            ${(s.items || []).length ? `<ul>${s.items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul>` : ''}
          </article>`).join('')}
        </div>
      </div>
    </section>

    ${exps.length || (c.transfers || []).length ? `
    <section class="experiences section section--dark" id="experiences">
      <div class="container">
        ${exps.length ? `
        <div class="section__head section__head--split">
          <div><p class="eyebrow eyebrow--light reveal">${L('Experiences', 'Expériences')}</p><h2 class="section__title reveal">${L('By air, by land, <em>by sea</em>', 'Par les airs, sur terre, <em>en mer</em>')}</h2></div>
          <p class="section__intro reveal">${L('Choose your element. We orchestrate the rest — the timing, the people, the small details that turn an outing into a memory.', 'Choisissez votre élément. Nous orchestrons le reste — le bon moment, les bonnes personnes, ces petits détails qui transforment une sortie en souvenir.')}</p>
        </div>
        <div class="realms">${exps.map((x, i) => `
          <article class="realm realm--${esc(x.slug)} reveal" tabindex="0">
            <div class="realm__bg"${img(x.heroImage) ? ` style="${esc(`background-image:linear-gradient(180deg,rgba(15,34,17,.15),rgba(15,34,17,.55)),${cssUrl(img(x.heroImage))};background-size:cover;background-position:center`)}"` : ''}></div>
            <span class="realm__idx">${pad(i + 1)}</span>
            <span class="realm__icon">${icon(x.slug)}</span>
            <div class="realm__body"><h3>${esc(x.name)}</h3><p>${esc(x.summary)}</p><a href="${esc(expUrl(x.slug))}" class="link">${L('Explore', 'Découvrir')}</a></div>
          </article>`).join('')}
        </div>` : `
        <div class="section__head"><p class="eyebrow eyebrow--light reveal">${L('Transfers', 'Transferts')}</p><h2 class="section__title reveal">${L('Arrive and travel <em>in style</em>', 'Arrivez et voyagez <em>avec style</em>')}</h2></div>`}
        ${(c.transfers || []).length ? `<div class="transfers">${c.transfers.map((t, i) => `
          <div class="transfer${i % 2 ? ' transfer--gold' : ''} reveal"><p class="eyebrow eyebrow--light">${L('Transfers', 'Transferts')}</p><h3>${esc(t.name)}</h3><p>${esc(t.text)}</p></div>`).join('')}</div>` : ''}
      </div>
    </section>` : ''}

    <section class="destinations section section--cream" id="destinations">
      <div class="container">
        <div class="section__head section__head--split">
          <div><p class="eyebrow reveal">${L('Destinations', 'Destinations')}</p><h2 class="section__title reveal">${L('Islands of the <em>Indian Ocean</em>', "Les îles de <em>l'océan Indien</em>")}</h2></div>
          <p class="section__intro reveal">${L(`${dests.length} extraordinary destinations, one trusted partner on the ground.`, `${dests.length} destinations extraordinaires, un seul partenaire de confiance sur place.`)}</p>
        </div>
        <div class="dests">${dests.map((d, i) => `
          <a class="dest dest--${esc(d.theme || 'mu')} reveal" href="${esc(destUrl(d.slug))}">
            <span class="dest__no">${pad(i + 1)}</span>
            <div class="dest__art${img(d.heroImage) ? ' has-photo' : ''}"${img(d.heroImage) ? ` style="${esc('background-image:' + cssUrl(img(d.heroImage)))}"` : ''}></div>
            <div class="dest__body"><h3>${esc(d.name)}</h3><p>${esc(d.summary)}</p><span class="dest__more">${L('Discover →', 'Découvrir →')}</span></div>
          </a>`).join('')}
        </div>
      </div>
    </section>

    ${journeysSection(c)}

    ${tests.length ? `
    <section class="testimonials section section--dark" id="testimonials">
      <img src="${A}emblem-white.png" alt="" class="testimonials__mark" aria-hidden="true" />
      <div class="container">
        <p class="eyebrow eyebrow--light reveal center">${L('Testimonials', 'Témoignages')}</p>
        <h2 class="section__title reveal center">${L('Kind words from <em>our guests</em>', 'Les mots de <em>nos clients</em>')}</h2>
        <div class="slider reveal" id="slider">
          <div class="slider__track">${tests.map((t, i) => { const n = Math.max(0, Math.min(5, +t.rating || 5)); return `
            <figure class="quote${i === 0 ? ' is-active' : ''}">
              <div class="stars" aria-label="${n} ${L('stars', 'étoiles')}">${'★'.repeat(n)}</div>
              <blockquote>“${esc(t.quote)}”</blockquote>
              <figcaption><strong>${esc(t.author)}</strong><span>${esc(t.context)}</span></figcaption>
            </figure>`; }).join('')}
          </div>
          <div class="slider__nav"><button class="slider__arrow" data-dir="-1" aria-label="${L('Previous testimonial', 'Témoignage précédent')}">←</button><div class="slider__dots" role="tablist"></div><button class="slider__arrow" data-dir="1" aria-label="${L('Next testimonial', 'Témoignage suivant')}">→</button></div>
        </div>
      </div>
    </section>` : ''}

    <section class="b2b" id="b2b">
      <div class="container b2b__inner">
        <div class="b2b__text">
          <p class="eyebrow eyebrow--light reveal">${L('For Travel Professionals', 'Pour les professionnels du voyage')}</p>
          <h2 class="section__title reveal">${rich(H.b2bTitle)}</h2>
          <p class="reveal">${esc(H.b2bText)}</p>
          <ul class="b2b__list reveal">${(H.b2bPoints || []).map((p, i) => `<li><span>${pad(i + 1)}</span>${esc(p)}</li>`).join('')}</ul>
          <a href="mailto:${esc(c.settings.salesEmail || c.settings.email)}?subject=${encodeURIComponent(L('B2B Portal Access', 'Accès au portail B2B'))}" class="btn btn--gold reveal">${L('Request portal access', "Demander un accès au portail")}</a>
        </div>
        <div class="b2b__art reveal" aria-hidden="true">
          ${img(H.b2bImage) ? `<img src="${esc(img(H.b2bImage))}" alt="" class="b2b__flute" loading="lazy" data-remove-on-error />` : ''}
          <img src="${A}emblem-gold.png" alt="" class="b2b__emblem" />
        </div>
      </div>
    </section>

    ${contact(c)}`;
  }

  /* ---------- TEAM ---------- */
  function pageTeam(c) {
    const H = c.home || {};
    const team = pub(c.team);
    const W = c.teamWider;
    document.title = L('Our Team', 'Notre équipe') + ' — ' + (c.settings.siteName || 'Zenitude Concierge');
    return `
    <section class="page-hero page-hero--plain">
      <img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />
      <div class="container page-hero__content">
        <nav class="crumbs reveal" aria-label="${L('Breadcrumb', "Fil d'Ariane")}"><a href="index.html">${L('Home', 'Accueil')}</a><span>/</span>${L('Team', 'Équipe')}</nav>
        <p class="eyebrow eyebrow--light reveal">${L('The Team', "L'équipe")}</p>
        <h1 class="page-hero__title reveal">${rich(H.teamTitle || L('The people behind *every detail*', 'Les personnes derrière *chaque détail*'))}</h1>
        <p class="page-hero__lead reveal">${esc(H.teamText)}</p>
      </div>
    </section>
    <section class="section section--cream">
      <div class="container">
        <div class="section__head"><p class="eyebrow reveal">${L('Our leadership', 'Notre direction')}</p><h2 class="section__title reveal">${L('Experience you can <em>rely on</em>', 'Une expérience <em>sur laquelle compter</em>')}</h2></div>
        <div class="members members--${Math.min(team.length, 3)}">${team.map((m) => `
          <article class="member reveal" tabindex="0">
            <div class="member__photo${img(m.photo) ? '' : ' frame--fallback'}">
              ${img(m.photo) ? `<img src="${esc(img(m.photo))}" alt="${esc(m.name)}" loading="lazy" data-fallback />` : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />'}
              <img src="${A}emblem-white.png" alt="" class="frame__fallback-emblem" />
              <div class="member__bio"><p>${esc(m.bio)}</p></div>
            </div>
            <h3>${esc(m.name)}</h3><p class="member__role">${esc(m.role)}</p>
          </article>`).join('')}
        </div>
      </div>
    </section>
    ${W && W.show !== false ? `
    <section class="section section--dark wider-team">
      <img src="${A}emblem-white.png" alt="" class="wider-team__mark" aria-hidden="true" />
      <div class="container">
        <div class="section__head section__head--split">
          <div>
            <p class="eyebrow eyebrow--light reveal">${esc(W.eyebrow)}</p>
            <h2 class="section__title reveal">${rich(W.title)}</h2>
          </div>
          <p class="section__intro reveal">${esc(W.intro)}</p>
        </div>
        ${(W.roles || []).length ? `<ol class="roles">${W.roles.map((r, i) => `
          <li class="role reveal"><span class="role__num">${pad(i + 1)}</span><h3>${esc(r.title)}</h3><p>${esc(r.text)}</p></li>`).join('')}
        </ol>` : ''}
        ${W.buttonLabel ? `<div class="wider-team__cta reveal"><a href="index.html#contact" class="btn btn--gold">${esc(W.buttonLabel)}</a></div>` : ''}
      </div>
    </section>` : `
    <section class="cta-band"><div class="container cta-band__inner">
      <h2 class="section__title reveal">${L('Let our team craft <em>your experience</em>', 'Laissez notre équipe créer <em>votre expérience</em>')}</h2>
      <a href="index.html#contact" class="btn btn--gold reveal">${L('Get in touch', 'Nous contacter')}</a>
    </div></section>`}`;
  }

  /* ---------- DESTINATION / EXPERIENCE ---------- */
  function pageDetail(c, kind) {
    const isDest = kind === 'destinations';
    const list = pub(c[kind]);
    const slug = (new URLSearchParams(location.search).get('slug') || location.pathname.split('/').filter(Boolean).pop() || '').toLowerCase();
    const item = list.find((x) => x.slug === slug);
    if (!item) return null;
    const theme = isDest ? (item.theme || 'mu') : 'x-' + item.slug;
    const hero = img(item.heroImage);
    const label = isDest ? L('Destinations', 'Destinations') : L('Experiences', 'Expériences');
    const topic = isDest ? item.name : L(item.name + ' experiences', 'Expériences ' + item.name);
    const toUrl = isDest ? destUrl : expUrl;
    document.title = (isDest ? item.name : topic) + ' — ' + (c.settings.siteName || 'Zenitude Concierge');
    const meta = document.querySelector('meta[name="description"]'); if (meta) meta.content = item.summary || '';
    const others = list.filter((o) => o.slug !== item.slug);
    const gallery = (item.gallery || []).map(img).filter(Boolean);
    return `
    <section class="page-hero page-hero--${esc(theme)}${hero ? ' has-photo' : ''}">
      ${hero ? `<div class="page-hero__photo" style="${esc('background-image:' + cssUrl(hero))}"></div>` : `<img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />`}
      <div class="container page-hero__content">
        <nav class="crumbs reveal" aria-label="${L('Breadcrumb', "Fil d'Ariane")}"><a href="index.html">${L('Home', 'Accueil')}</a><span>/</span><a href="${home(kind)}">${label}</a><span>/</span>${esc(item.name)}</nav>
        ${isDest ? '' : `<span class="page-hero__icon reveal">${icon(item.slug)}</span>`}
        <h1 class="page-hero__title page-hero__title--xl reveal">${esc(item.name)}</h1>
        <p class="page-hero__tagline reveal">${esc(item.tagline)}</p>
      </div>
      <a href="#intro" class="hero__scroll" aria-label="${L('Scroll to content', 'Faire défiler')}"><span>${L('Discover', 'Découvrir')}</span><i></i></a>
    </section>

    <section class="section detail-intro" id="intro">
      <div class="container detail-intro__grid">
        <div class="detail-intro__text">
          <p class="eyebrow reveal">${isDest ? L('The destination', 'La destination') : L('The experience', "L'expérience")}</p>
          ${paras(item.intro, 'detail-intro__p reveal')}
          <a href="${esc(enquireUrl(topic))}" class="btn btn--green reveal">${isDest ? L('Plan your journey', 'Planifier votre voyage') : L('Plan this experience', 'Planifier cette expérience')}</a>
        </div>
        ${(item.facts || []).length ? `
        <aside class="facts reveal">
          <img src="${A}emblem-gold.png" alt="" class="facts__mark" />
          <h2>${L('At a glance', 'En bref')}</h2>
          <dl>${item.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl>
        </aside>` : `
        <aside class="facts facts--quote reveal"><img src="${A}emblem-gold.png" alt="" class="facts__mark" /><p>${esc(item.summary)}</p></aside>`}
      </div>
    </section>

    ${isDest && item.slug === 'mauritius' ? compassSection(c, 'coasts') : ''}

    ${(item.highlights || []).length ? `
    <section class="section section--cream highlights">
      <div class="container">
        <div class="section__head"><p class="eyebrow reveal">${L('Highlights', 'Temps forts')}</p>
          <h2 class="section__title reveal">${isDest ? L(`What awaits you in <em>${esc(item.name)}</em>`, `Ce qui vous attend à <em>${esc(item.name)}</em>`) : L('Ways to <em>experience it</em>', 'Comment <em>la vivre</em>')}</h2></div>
        ${item.highlights.map((h, i) => `
        <article class="hl${i % 2 ? ' hl--flip' : ''}">
          <div class="hl__media reveal">${frame(h.image, h.title, `frame--wide hl__frame hl__frame--${esc(theme)}`)}</div>
          <div class="hl__text reveal"><span class="hl__num">${pad(i + 1)}</span><h3>${esc(h.title)}</h3><p>${esc(h.text)}</p></div>
        </article>`).join('')}
      </div>
    </section>` : ''}

    ${gallery.length ? `
    <section class="section gallery-section"><div class="container">
      <p class="eyebrow reveal">${L('Gallery', 'Galerie')}</p>
      <div class="gallery">${gallery.map((g) => `<a href="${esc(g)}" class="gallery__item reveal" data-lightbox><img src="${esc(g)}" alt="${esc(item.name)}" loading="lazy" data-remove-on-error="a" /></a>`).join('')}</div>
    </div></section>` : ''}

    <section class="cta-band"><div class="container cta-band__inner">
      <div><p class="eyebrow eyebrow--light reveal">${L('Bespoke from start to finish', 'Sur mesure du début à la fin')}</p>
      <h2 class="section__title reveal">${isDest ? L(`Your journey to <em>${esc(item.name)}</em>, crafted by us`, `Votre voyage à <em>${esc(item.name)}</em>, conçu par nos soins`) : L(`Your ${esc(String(item.name).toLowerCase())} <em>experience</em>, crafted by us`, `Votre expérience <em>${esc(item.name)}</em>, conçue par nos soins`)}</h2></div>
      <a href="${esc(enquireUrl(topic))}" class="btn btn--gold reveal">${L('Start planning', 'Commencer à planifier')}</a>
    </div></section>

    ${others.length ? `
    <section class="section more"><div class="container">
      <div class="section__head"><p class="eyebrow reveal">${L('Continue exploring', "Continuer l'exploration")}</p><h2 class="section__title reveal">${L(`More <em>${label.toLowerCase()}</em>`, `Autres <em>${label.toLowerCase()}</em>`)}</h2></div>
      <div class="more__grid">${others.map((o) => { const oi = img(o.heroImage); return `
        <a class="more__card more__card--${esc(isDest ? (o.theme || 'mu') : 'x-' + o.slug)} reveal" href="${esc(toUrl(o.slug))}"${oi ? ` style="${esc('--photo:' + cssUrl(oi))}"` : ''}>
          <span class="more__name">${esc(o.name)}</span><span class="more__tag">${esc(o.tagline)}</span><span class="more__go">→</span>
        </a>`; }).join('')}
      </div>
    </div></section>` : ''}
    <div class="lightbox" id="lightbox" hidden><button class="lightbox__close" aria-label="${L('Close', 'Fermer')}">×</button><img alt="" /></div>`;
  }

  /* ---------- HOTEL (one hotel or villa) ---------- */
  function pageHotel(c) {
    const S = c.settings || {};
    const want = (new URLSearchParams(location.search).get('h') || '').toLowerCase();
    const all = pub(c.stays);
    const s = all.find((x) => hotelSlug(x) === want);
    if (!s) return null;
    const r = (c.regions || []).find((x) => x.key === s.region) || { key: s.region, title: DIR[s.region] || '' };
    const where = r.title || DIR[r.key] || '';
    const pic = img(s.image);
    const gallery = (s.gallery || []).map(img).filter(Boolean);
    const site = safeUrl(s.website);
    const typeLabel = FR ? (TYPE_FR[s.type] || s.type) : s.type;
    const wa = whatsappHref(S, s.name + '.');
    const enquire = stayEnquireUrl(s.name, where);
    const highlights = (s.highlights || []).filter((x) => String(x || '').trim());
    const photos = [pic, ...gallery].filter((x, i, a) => x && a.indexOf(x) === i);
    const facts = [
      [L('Budget', 'Budget'), s.budget ? (FR ? (BUDGET_FR[s.budget] || s.budget) : s.budget) : ''],
      [L('Rooms / units', 'Chambres / unités'), s.rooms],
      [L('From the airport', "Depuis l'aéroport"), s.airport],
      [L('Ideal for', 'Idéal pour'), s.idealFor],
    ].filter(([, v]) => String(v || '').trim());
    const others = all.filter((x) => x !== s && x.region === s.region)
      .sort((a, b) => (!!(b.description || b.image) - !!(a.description || a.image)) || a.name.localeCompare(b.name)).slice(0, 6);
    const mapQ = [s.name, s.area, 'Mauritius'].filter(Boolean).join(', ');
    document.title = s.name + ' — ' + L('Hotels & villas in Mauritius', 'Hôtels & villas à Maurice') + ' — ' + (S.siteName || 'Zenitude Concierge');
    const meta = document.querySelector('meta[name="description"]'); if (meta) meta.content = s.description || '';
    const fallback = L(
      `${s.name} is one of the addresses we work with in ${regionIn(r)} of Mauritius. Tell us your dates and the kind of stay you have in mind: we will come back with availability, our rates and ideas to make your time there special.`,
      `${s.name} fait partie des adresses avec lesquelles nous travaillons ${regionIn(r)} de Maurice. Indiquez-nous vos dates et le séjour que vous imaginez : nous revenons vers vous avec les disponibilités, nos tarifs et des idées pour rendre votre séjour unique.`);
    const services = [
      [L('Private transfers', 'Transferts privés'), L('Met at the airport and driven to the door in a private vehicle.', "Accueil à l'aéroport et trajet jusqu'à l'hôtel en véhicule privé.")],
      [L('Excursions', 'Excursions'), L('Private days out across the island, planned around your stay.', "Des sorties privées dans toute l'île, organisées autour de votre séjour.")],
      [L('A concierge on call', 'Un concierge disponible'), L('One contact for every request, from arrival to departure.', "Un seul interlocuteur pour chaque demande, de l'arrivée au départ.")],
    ];
    return `
    <section class="page-hero page-hero--stay page-hero--stay-${esc(r.key)}${pic ? ' has-photo' : ''}">
      ${pic ? `<div class="page-hero__photo" style="${esc('background-image:' + cssUrl(pic))}"></div>` : `<img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />`}
      <div class="container page-hero__content">
        <h1 class="page-hero__title reveal">${esc(s.name)}</h1>
        ${s.description ? `<p class="page-hero__lead reveal">${esc(s.description)}</p>` : ''}
      </div>
    </section>

    <section class="section detail-intro detail-intro--hotel" id="intro">
      <div class="container detail-intro__grid">
        <div class="detail-intro__text">
          <p class="eyebrow reveal">${L('The address', "L'adresse")}</p>
          ${s.intro ? paras(s.intro, 'detail-intro__p reveal') : `<p class="detail-intro__p reveal">${esc(fallback)}</p>`}
          ${facts.length ? `<dl class="hotel-facts reveal">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
          ${highlights.length ? `<h2 class="hotel-love reveal">${L('What we love', "Ce que nous aimons")}</h2><ul class="includes hotel-highlights reveal">${highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
          <div class="hotel-actions reveal">
            <a href="${esc(enquire)}" class="btn btn--green">${L('Check availability', 'Vérifier les disponibilités')}</a>
            ${wa ? `<a href="${esc(wa)}" class="btn btn--ghost-dark" target="_blank" rel="noopener">WhatsApp</a>` : ''}
            ${site ? `<a class="stay__site" href="${esc(site)}" target="_blank" rel="noopener">${L('Hotel website ↗', "Site de l'hôtel ↗")}</a>` : ''}
          </div>
        </div>
        ${photos.length ? `
        <div class="hslide${photos.length === 1 ? ' hslide--single' : ''} reveal" data-hslide aria-roledescription="carousel" aria-label="${esc(L('Photos of ', 'Photos : ') + s.name)}">
          <div class="hslide__stage">
            ${photos.map((ph, i) => `<a class="hslide__slide" href="${esc(ph)}" data-lightbox data-i="${i}" aria-label="${esc(L('Photo ', 'Photo ') + (i + 1) + ' / ' + photos.length)}"><img src="${esc(ph)}" alt="${esc(s.name)}" ${i > 2 ? 'loading="lazy"' : ''} /></a>`).join('')}
            ${photos.length > 1 ? `<button type="button" class="hslide__arrow hslide__arrow--prev" aria-label="${L('Previous photo', 'Photo précédente')}">‹</button>
            <button type="button" class="hslide__arrow hslide__arrow--next" aria-label="${L('Next photo', 'Photo suivante')}">›</button>` : ''}
          </div>
          ${photos.length > 1 ? `<div class="hslide__dots">${photos.map((_, i) => `<button type="button" class="hslide__dot" aria-label="${L('Photo ', 'Photo ')}${i + 1}"></button>`).join('')}</div>` : ''}
        </div>` : `
        <div class="hslide hslide--empty reveal">
          <div class="hslide__stage"><div class="hslide__placeholder stay__media--${esc(r.key)}"><img src="${A}emblem-white.png" alt="" /><span>${L('Photos coming soon', 'Photos bientôt disponibles')}</span></div></div>
        </div>`}
      </div>
    </section>

    <section class="section section--cream hotel-services">
      <div class="container">
        <div class="section__head"><p class="eyebrow reveal">${L('With Zenitude Concierge', 'Avec Zenitude Concierge')}</p>
          <h2 class="section__title reveal">${L('Everything around <em>your stay</em>', 'Tout autour de <em>votre séjour</em>')}</h2></div>
        <div class="hotel-services__grid">${services.map(([t, d], i) => `<div class="hotel-service reveal"><span class="hl__num">${pad(i + 1)}</span><h3>${t}</h3><p>${d}</p></div>`).join('')}</div>
      </div>
    </section>

    <section class="section hotel-map"><div class="container">
      <p class="eyebrow reveal">${L('Location', 'Emplacement')}</p>
      <h2 class="section__title reveal">${esc(s.area || where)}<em>${s.area ? ', ' + esc(where) : ''}</em></h2>
      <div class="map reveal"><iframe title="${esc(L('Map of ', 'Carte : ') + s.name)}" src="https://maps.google.com/maps?q=${esc(encodeURIComponent(mapQ))}&amp;z=13&amp;hl=${lang}&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>
    </div></section>

    <section class="cta-band"><div class="container cta-band__inner">
      <div><p class="eyebrow eyebrow--light reveal">${esc(s.name)}</p>
      <h2 class="section__title reveal">${L('Tell us your dates — <em>we handle the rest</em>', "Donnez-nous vos dates — <em>nous nous occupons du reste</em>")}</h2></div>
      <a href="${esc(enquire)}" class="btn btn--gold reveal">${L('Enquire about this stay', 'Demander ce séjour')}</a>
    </div></section>

    ${others.length ? `
    <section class="section more"><div class="container">
      <div class="section__head"><p class="eyebrow reveal">${L('Also on this coast', 'Sur la même côte')}</p><h2 class="section__title reveal">${L('More stays in', 'Autres séjours')} <em>${esc(regionIn(r))}</em></h2></div>
      <div class="more__grid">${others.map((o) => { const oi = img(o.image); return `
        <a class="more__card more__card--stay stay__media--${esc(r.key)} reveal" href="${esc(hotelUrl(o))}"${oi ? ` style="${esc('--photo:' + cssUrl(oi))}"` : ''}>
          <span class="more__name">${esc(o.name)}</span><span class="more__tag">${esc([o.area, FR ? (TYPE_FR[o.type] || o.type) : o.type].filter(Boolean).join(' · '))}</span><span class="more__go">→</span>
        </a>`; }).join('')}
      </div>
      <p class="hotel-all reveal"><a href="${esc(staysUrl(r.key))}" class="stay__site">${L('See all addresses in', 'Voir toutes les adresses')} ${esc(regionIn(r))} →</a></p>
    </div></section>` : ''}
    <div class="lightbox" id="lightbox" hidden><button class="lightbox__close" aria-label="${L('Close', 'Fermer')}">×</button><img alt="" /></div>`;
  }

  /* ---------- ITINERARY (sample journey) ---------- */
  function pageItinerary(c) {
    const list = pub(c.itineraries);
    const slug = (new URLSearchParams(location.search).get('slug') || '').toLowerCase();
    const t = list.find((x) => x.slug === slug);
    if (!t) return null;
    const hero = img(t.heroImage);
    const theme = t.theme || 'mu';
    const days = t.days || [];
    const includes = (t.includes || []).filter((x) => String(x || '').trim());
    const others = list.filter((o) => o.slug !== t.slug);
    document.title = t.name + ' — ' + (c.settings.siteName || 'Zenitude Concierge');
    const meta = document.querySelector('meta[name="description"]'); if (meta) meta.content = t.summary || '';
    return `
    <section class="page-hero page-hero--${esc(theme)}${hero ? ' has-photo' : ''}">
      ${hero ? `<div class="page-hero__photo" style="${esc('background-image:' + cssUrl(hero))}"></div>` : `<img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />`}
      <div class="container page-hero__content">
        <nav class="crumbs reveal" aria-label="${L('Breadcrumb', "Fil d'Ariane")}"><a href="index.html">${L('Home', 'Accueil')}</a><span>/</span><a href="${home('journeys')}">${L('Journeys', 'Voyages')}</a><span>/</span>${esc(t.name)}</nav>
        <p class="eyebrow eyebrow--light reveal">${esc([t.duration, t.idealFor].filter(Boolean).join(' · '))}</p>
        <h1 class="page-hero__title reveal">${esc(t.name)}</h1>
        <p class="page-hero__tagline reveal">${esc(t.tagline)}</p>
      </div>
      <a href="#intro" class="hero__scroll" aria-label="${L('Scroll to content', 'Faire défiler')}"><span>${L('Discover', 'Découvrir')}</span><i></i></a>
    </section>

    <section class="section detail-intro" id="intro">
      <div class="container detail-intro__grid">
        <div class="detail-intro__text">
          <p class="eyebrow reveal">${L('The journey', 'Le voyage')}</p>
          ${paras(t.summary, 'detail-intro__p reveal')}
          <p class="itin-note reveal">${L('This is a sample itinerary: dates, hotels and pace are tailored to you.', 'Ceci est un exemple d’itinéraire : dates, hôtels et rythme sont adaptés à vos envies.')}</p>
          <a href="${esc(enquireUrl(t.name))}" class="btn btn--green reveal">${L('Make this journey yours', 'Personnaliser ce voyage')}</a>
        </div>
        <aside class="facts reveal">
          <img src="${A}emblem-gold.png" alt="" class="facts__mark" />
          <h2>${L('At a glance', 'En bref')}</h2>
          <dl>
            ${t.duration ? `<div><dt>${L('Duration', 'Durée')}</dt><dd>${esc(t.duration)}</dd></div>` : ''}
            ${t.idealFor ? `<div><dt>${L('Ideal for', 'Idéal pour')}</dt><dd>${esc(t.idealFor)}</dd></div>` : ''}
            <div><dt>${L('Style', 'Style')}</dt><dd>${L('Private & fully tailor-made', 'Privé & entièrement sur mesure')}</dd></div>
          </dl>
        </aside>
      </div>
    </section>

    ${days.length ? `
    <section class="section section--cream itin-days">
      <div class="container">
        <div class="section__head"><p class="eyebrow reveal">${L('Day by day', 'Jour après jour')}</p><h2 class="section__title reveal">${L('Your <em>itinerary</em>', 'Votre <em>itinéraire</em>')}</h2></div>
        <ol class="timeline">${days.map((d, i) => `
          <li class="timeline__item reveal">
            <span class="timeline__day">${esc(d.label || L('Day ' + (i + 1), 'Jour ' + (i + 1)))}</span>
            <div class="timeline__body"><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></div>
          </li>`).join('')}
        </ol>
      </div>
    </section>` : ''}

    ${includes.length ? `
    <section class="section itin-includes">
      <div class="container itin-includes__grid">
        <div><p class="eyebrow reveal">${L('Included', 'Inclus')}</p><h2 class="section__title reveal">${L('Taken care of <em>for you</em>', 'Pris en charge <em>pour vous</em>')}</h2></div>
        <ul class="includes reveal">${includes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </section>` : ''}

    <section class="cta-band"><div class="container cta-band__inner">
      <div><p class="eyebrow eyebrow--light reveal">${L('Bespoke from start to finish', 'Sur mesure du début à la fin')}</p>
      <h2 class="section__title reveal">${L('Make this journey <em>yours</em>', 'Faites de ce voyage <em>le vôtre</em>')}</h2></div>
      <a href="${esc(enquireUrl(t.name))}" class="btn btn--gold reveal">${L('Start planning', 'Commencer à planifier')}</a>
    </div></section>

    ${others.length ? `
    <section class="section more"><div class="container">
      <div class="section__head"><p class="eyebrow reveal">${L('Continue exploring', "Continuer l'exploration")}</p><h2 class="section__title reveal">${L('More <em>journeys</em>', 'Autres <em>voyages</em>')}</h2></div>
      <div class="more__grid">${others.map((o) => { const oi = img(o.heroImage); return `
        <a class="more__card more__card--${esc(o.theme || 'mu')} reveal" href="${esc(itinUrl(o.slug))}"${oi ? ` style="${esc('--photo:' + cssUrl(oi))}"` : ''}>
          <span class="more__name">${esc(o.name)}</span><span class="more__tag">${esc(o.duration)}</span><span class="more__go">→</span>
        </a>`; }).join('')}
      </div>
    </div></section>` : ''}`;
  }

  /* ---------- STAYS (hotels & villas per coast) ---------- */
  const slugify = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const hotelSlug = (s) => slugify(s.slug || s.name);
  const hotelUrl = (s) => 'hotel.html?h=' + encodeURIComponent(hotelSlug(s));
  const VILLA_TYPES = ['Villas', 'Private villa', 'Residences'];
  function directory(list, r, hasFeatured) {
    const villas = list.filter((s) => VILLA_TYPES.includes(s.type)).length;
    const hotels = list.length - villas;
    const where = r.title || DIR[r.key];
    const tab = (k, label, n) => `<button type="button" class="dir-filter${k === 'all' ? ' is-active' : ''}" data-filter="${k}">${label} <span>${n}</span></button>`;
    return `
        <div class="directory reveal" data-directory>
          <div class="directory__head">
            <h3 class="directory__title">${hasFeatured ? L('More hotels &amp; villas', "Plus d'hôtels &amp; villas") : L('Hotels &amp; villas', 'Hôtels &amp; villas')}</h3>
            <div class="directory__tools">
              ${hotels && villas ? `<div class="dir-filters" role="group" aria-label="${L('Filter', 'Filtrer')}">${tab('all', L('All', 'Tout'), list.length)}${tab('hotel', L('Hotels', 'Hôtels'), hotels)}${tab('villa', L('Villas &amp; residences', 'Villas &amp; résidences'), villas)}</div>` : ''}
              ${list.length > 8 ? `<label class="dir-search"><span class="visually-hidden">${L('Search', 'Rechercher')}</span><input type="search" placeholder="${L('Search a hotel or villa…', 'Rechercher un hôtel ou une villa…')}" data-dir-search /></label>` : ''}
            </div>
          </div>
          <ul class="directory__list">
            ${list.map((s) => `<li class="dir-item" data-kind="${VILLA_TYPES.includes(s.type) ? 'villa' : 'hotel'}" data-name="${esc(s.name.toLowerCase())}">
              <a class="dir-item__link" href="${esc(hotelUrl(s))}"><span class="dir-item__name">${esc(s.name)}</span><span class="dir-item__type">${esc([s.area, FR ? (TYPE_FR[s.type] || s.type) : s.type].filter(Boolean).join(' · '))}</span></a>
              <a class="dir-item__cta" href="${esc(stayEnquireUrl(s.name, where))}" aria-label="${esc(L('Enquire about ', 'Demander ') + s.name)}">${L('Enquire', 'Demander')} <span aria-hidden="true">→</span></a>
            </li>`).join('')}
          </ul>
          <p class="directory__empty" hidden>${L('No match on this coast. Tell us the name and we will check it for you.', 'Aucun résultat sur cette côte. Donnez-nous le nom, nous vérifions pour vous.')} <a href="${esc(enquireUrl(ACCOMMODATION))}">${L('Ask our team', 'Demander à notre équipe')}</a></p>
        </div>`;
  }
  function pageStays(c) {
    const regions = (c.regions || []).filter((r) => REGION_ORDER.includes(r.key))
      .sort((a, b) => REGION_ORDER.indexOf(a.key) - REGION_ORDER.indexOf(b.key));
    if (!regions.length) return null;
    const want = (new URLSearchParams(location.search).get('region') || '').toLowerCase();
    const r = regions.find((x) => x.key === want) || regions[0];
    const stays = pub(c.stays).filter((s) => s.region === r.key);
    const featured = stays.filter((s) => s.description || s.image);
    const others = stays.filter((s) => !(s.description || s.image)).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
    document.title = L(`Hotels & villas — ${r.title || DIR[r.key]} of Mauritius`, `Hôtels & villas — ${r.title || DIR[r.key]} de Maurice`) + ' — ' + (c.settings.siteName || 'Zenitude Concierge');
    const meta = document.querySelector('meta[name="description"]'); if (meta) meta.content = r.desc || '';
    return `
    <section class="page-hero page-hero--stay page-hero--stay-${esc(r.key)}">
      <img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />
      <div class="container page-hero__content">
        <nav class="crumbs reveal" aria-label="${L('Breadcrumb', "Fil d'Ariane")}"><a href="index.html">${L('Home', 'Accueil')}</a><span>/</span><a href="${esc(destUrl('mauritius') + '#coasts')}">${ACCOMMODATION}</a><span>/</span>${esc(r.title || DIR[r.key])}</nav>
        <p class="eyebrow eyebrow--light reveal">${esc(r.kicker)}</p>
        <h1 class="page-hero__title reveal">${L('Stays in', 'Séjourner')} <em>${esc(regionIn(r))}</em></h1>
        <p class="page-hero__lead reveal">${esc(r.desc)}</p>
      </div>
    </section>

    <div class="coast-tabs" role="tablist" aria-label="${L('Choose a coast', 'Choisissez une côte')}">
      <div class="container coast-tabs__inner">
        <span class="coast-tabs__label">${L('Choose a coast', 'Choisissez une côte')}</span>
        ${regions.map((x) => `<a role="tab" aria-selected="${x.key === r.key}" class="coast-tab${x.key === r.key ? ' is-active' : ''}" href="${esc(staysUrl(x.key))}"><span class="coast-tab__dir">${esc(DIR[x.key][0])}</span>${esc(x.title || DIR[x.key])}</a>`).join('')}
      </div>
    </div>

    <section class="section stays-list">
      <div class="container">
        <div class="section__head section__head--split">
          <div>
            <p class="eyebrow reveal">${L(`${stays.length} ${stays.length === 1 ? 'address' : 'addresses'} we work with`, `${stays.length} ${stays.length === 1 ? 'adresse partenaire' : 'adresses partenaires'}`)}</p>
            <h2 class="section__title reveal">${L('Where to stay in', 'Où séjourner')} <em>${esc(regionIn(r))}</em></h2>
          </div>
          <p class="section__intro reveal">${L('We help you choose the right hotel or villa for your budget and style of travel, then handle the booking, transfers and every request during your stay.', "Nous vous aidons à choisir l'hôtel ou la villa adaptés à votre budget et à votre façon de voyager, puis nous nous occupons de la réservation, des transferts et de chaque demande pendant votre séjour.")}</p>
        </div>
        ${stays.length ? `${featured.length ? `<div class="stays">${featured.map((s, i) => {
          const pic = img(s.image);
          const site = safeUrl(s.website);
          return `
          <article class="stay reveal">
            <a class="stay__media stay__media--${esc(r.key)}${pic ? '' : ' frame--fallback'}" href="${esc(hotelUrl(s))}" tabindex="-1" aria-hidden="true">
              ${pic ? `<img src="${esc(pic)}" alt="${esc(s.name)}" loading="lazy" data-fallback />` : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" />'}
              <img src="${A}emblem-white.png" alt="" class="frame__fallback-emblem" />
              <span class="stay__no">${pad(i + 1)}</span>
            </a>
            <div class="stay__body">
              <p class="stay__meta">${[s.area, FR ? (TYPE_FR[s.type] || s.type) : s.type].filter(Boolean).map(esc).join(' · ')}</p>
              <h3><a href="${esc(hotelUrl(s))}">${esc(s.name)}</a></h3>
              <p class="stay__desc">${esc(s.description)}</p>
              ${s.budget ? `<p class="stay__budget"><span>${L('Budget', 'Budget')}</span>${esc(FR ? (BUDGET_FR[s.budget] || s.budget) : s.budget)}</p>` : ''}
              <div class="stay__actions">
                <a class="btn btn--green" href="${esc(hotelUrl(s))}">${L('View details', 'Voir les détails')}</a>
                <a class="stay__site" href="${esc(stayEnquireUrl(s.name, r.title || DIR[r.key]))}">${L('Enquire', 'Demander')} →</a>
                ${site ? `<a class="stay__site" href="${esc(site)}" target="_blank" rel="noopener">${L('Hotel website ↗', "Site de l'hôtel ↗")}</a>` : ''}
              </div>
            </div>
          </article>`; }).join('')}</div>` : ''}
        ${others.length ? directory(others, r, featured.length) : ''}`
        : `<div class="stays-empty reveal"><img src="${A}emblem-gold.png" alt="" /><p>${L('We are curating our selection for this coast. Tell us what you are looking for and we will send you tailored suggestions.', 'Nous préparons notre sélection pour cette côte. Dites-nous ce que vous recherchez et nous vous enverrons des suggestions sur mesure.')}</p><a class="btn btn--green" href="${esc(enquireUrl(ACCOMMODATION))}">${L('Ask our team', 'Demander à notre équipe')}</a></div>`}
      </div>
    </section>

    <section class="cta-band"><div class="container cta-band__inner">
      <div><p class="eyebrow eyebrow--light reveal">${L('Not sure where to stay?', 'Vous hésitez ?')}</p>
      <h2 class="section__title reveal">${L("Tell us your budget — we'll find <em>the perfect match</em>", "Indiquez-nous votre budget — nous trouverons <em>l'adresse idéale</em>")}</h2></div>
      <a href="${esc(enquireUrl(ACCOMMODATION))}" class="btn btn--gold reveal">${L('Get tailored suggestions', 'Recevoir des suggestions sur mesure')}</a>
    </div></section>`;
  }

  /* ---------- 404 ---------- */
  function pageNotFound() {
    document.title = L('Page not found', 'Page introuvable') + ' — Zenitude Concierge';
    return `
    <section class="page-hero page-hero--plain page-hero--full">
      <img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />
      <div class="container page-hero__content">
        <p class="eyebrow eyebrow--light reveal">${L('Error 404', 'Erreur 404')}</p>
        <h1 class="page-hero__title reveal">${L('This door is <em>locked.</em>', 'Cette porte est <em>fermée.</em>')}</h1>
        <p class="page-hero__lead reveal">${L("The page you were looking for doesn't exist — but our keys open many others.", "La page que vous cherchez n'existe pas — mais nos clés en ouvrent bien d'autres.")}</p>
        <a href="index.html" class="btn btn--gold reveal">${L('Return home', "Retour à l'accueil")}</a>
      </div>
    </section>`;
  }

  /* ---------- simple text pages (privacy / terms) ---------- */
  function pageText(c) {
    const key = PAGE; // 'privacy' | 'terms'
    const P = (c.pages || {})[key] || {};
    document.title = (P.title || key) + ' — ' + (c.settings.siteName || 'Zenitude Concierge');
    return `
    <section class="page-hero page-hero--plain">
      <img src="${A}emblem-white.png" alt="" class="hero__watermark" aria-hidden="true" />
      <div class="container page-hero__content">
        <nav class="crumbs reveal" aria-label="${L('Breadcrumb', "Fil d'Ariane")}"><a href="index.html">${L('Home', 'Accueil')}</a><span>/</span>${esc(P.title || key)}</nav>
        <h1 class="page-hero__title reveal">${esc(P.title || key)}</h1>
      </div>
    </section>
    <section class="section"><div class="container text-page">${paras(P.body || L('Content coming soon.', 'Contenu à venir.'), 'reveal')}</div></section>`;
  }

  /* ---------- swap media placeholders for the real images ---------- */
  async function resolveMedia() {
    const attrs = ['src', 'href', 'style'];
    const nodes = [];
    const ids = new Set();
    document.querySelectorAll('[src*="#media="],[href*="#media="],[style*="#media="]').forEach((el) => {
      attrs.forEach((a) => {
        const v = el.getAttribute(a);
        if (v && v.includes('#media=')) { nodes.push([el, a]); v.replace(MEDIA_TOKEN, (_, id) => ids.add(id)); }
      });
    });
    if (!ids.size || !window.ZenStore.getMedia) return;
    const map = {};
    await Promise.all([...ids].map(async (id) => { map[id] = await window.ZenStore.getMedia(id).catch(() => ''); }));
    nodes.forEach(([el, a]) => {
      const v = el.getAttribute(a);
      // A missing image becomes an invalid source, so the existing "branded fallback" kicks in.
      el.setAttribute(a, v.replace(MEDIA_TOKEN, (_, id) => map[id] || (a === 'src' ? 'data:,' : '')));
    });
  }

  /* ---------- boot ---------- */
  async function boot() {
    const main = document.getElementById('top');
    let raw;
    try { raw = await window.ZenStore.getContent(); } catch (e) { raw = window.ZenStore.defaults(); }
    const c = window.ZenLang.localize(raw);
    c.itineraries = []; // sample journeys removed from the website (menu, home section, journey pages); the data stays in the admin backups
    if (!c.settings) c.settings = {};
    const kind = PAGE === 'destination' ? 'destinations' : PAGE === 'experience' ? 'experiences' : null;
    let html =
      PAGE === 'home' ? pageHome(c) :
      PAGE === 'team' ? pageTeam(c) :
      PAGE === 'stays' ? pageStays(c) :
      PAGE === 'itinerary' ? pageItinerary(c) :
      PAGE === 'hotel' ? pageHotel(c) :
      kind ? pageDetail(c, kind) :
      PAGE === 'privacy' || PAGE === 'terms' ? pageText(c) : null;
    if (html == null) html = pageNotFound();
    if (PAGE === 'home') {
      document.title = (c.settings.siteName || 'Zenitude Concierge') + ' — ' + (c.settings.tagline || '');
      const m = document.querySelector('meta[name="description"]'); if (m && c.settings.metaDescription) m.content = c.settings.metaDescription;
    }
    document.getElementById('site-header').outerHTML = header(c, kind || (PAGE === 'itinerary' ? 'itineraries' : PAGE === 'hotel' ? 'stays' : PAGE));
    main.innerHTML = html;
    document.getElementById('site-footer').outerHTML = footer(c);
    window.ZenSite.init();
    resolveMedia();
  }

  window.ZenTemplates = { esc, img };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
