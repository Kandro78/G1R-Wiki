window.WikiComments = (() => {
  'use strict';
  let turnstilePromise = null;

  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (turnstilePromise) return turnstilePromise;
    turnstilePromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.defer = true;
      s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('Turnstile missing')));
      s.onerror = () => {
        turnstilePromise = null;
        reject(new Error('Turnstile failed to load'));
      };
      document.head.appendChild(s);
    });
    return turnstilePromise;
  }

  function getApi() {
    const meta = document.querySelector('meta[name="wiki-comments"]');
    return (meta?.content || '').replace(/\/+$/, '');
  }

  function resolveRef() {
    const raw = document.referrer || '';
    if (!raw) return 'direct';
    try {
      const host = new URL(raw).hostname.toLowerCase().replace(/^www\./, '');
      if (!host) return 'direct';
      if (host === location.hostname.toLowerCase().replace(/^www\./, '')) return 'internal';
      return /^[a-z0-9.-]{1,80}$/.test(host) ? host : 'other';
    } catch {
      return 'direct';
    }
  }

  function recordHit(api, lang, slug) {
    if (!api || !slug) return;
    // One device setting across playthroughs and languages. Never send a staff identifier.
    try {
      if (localStorage.getItem('g1r.wiki.excludeViews.v1') === '1') return;
    } catch {}
    const isLocalDevApi = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(api);
    const isLiveProd = location.origin === 'https://kandro78.github.io' && !navigator.webdriver;
    if (!isLocalDevApi && !isLiveProd) return;
    const key = 'g1r.hit.' + lang + ':' + slug;
    try {
      if (sessionStorage.getItem(key) === '1') return;
      sessionStorage.setItem(key, '1');
    } catch {}
    fetch(api + '/api/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang, slug, ref: resolveRef() }),
      keepalive: true,
    }).catch(() => {});
  }

  function mount(p, art, chapter, de) {
    const api = getApi();
    if (!api || !p) return;
    const t = (en, ger) => (de ? ger : en);
    const lang = de ? 'de' : 'en';
    const slug = p.route ? p.route.replace(/\/$/, '') : p.slug;
    recordHit(api, lang, slug);
    if (p.slug === 'main' || p.slug === 'search') return;
    if (art.querySelector('#comments')) return;
    const safe = (() => {
      try { return JSON.parse(localStorage.getItem('g1r.safe')) === true; } catch { return false; }
    })();
    const spoilerGuarded = Boolean(chapter > 0 || safe);

    const el = (tag, text, cls) => {
      const n = document.createElement(tag);
      if (text != null) n.textContent = text;
      if (cls) n.className = cls;
      return n;
    };

    const section = el('section', null, 'wiki-comments');
    section.id = 'comments';
    section.setAttribute('data-original', '');

    const head = el('div', null, 'comments-head');
    const heading = el('h2', t('Comments & tips', 'Kommentare und Tipps'));
    const sortBar = el('div', null, 'comments-sort');
    const topBtn = el('button', t('Top', 'Beste'));
    topBtn.type = 'button';
    topBtn.setAttribute('aria-pressed', 'true');
    const newBtn = el('button', t('Newest', 'Neueste'));
    newBtn.type = 'button';
    newBtn.setAttribute('aria-pressed', 'false');
    const patch = el('select', null, 'comment-patch');
    patch.setAttribute('aria-label', t('Filter by game version', 'Nach Spielversion filtern'));
    patch.hidden = true;
    patch.onchange = render;
    sortBar.append(topBtn, newBtn, patch);
    head.append(heading, sortBar);

    const listHost = el('div', null, 'comment-list');
    const status = el('output', '', 'comment-status');

    // Compose box (Turnstile loads only when opened)
    const compose = el('details', null, 'comment-compose');
    compose.append(el('summary', t('Add a tip', 'Tipp schreiben')));
    const form = el('form', null, 'comment-form');

    const nameLabel = el('label', t('Name (optional)', 'Name (optional)'));
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.maxLength = 32;
    nameInput.placeholder = t('Nameless', 'Namenloser');
    nameInput.autocomplete = 'nickname';
    nameLabel.append(nameInput);

    // Honeypot hidden field for basic bots
    const hpWrap = el('label', 'Website', 'hp-field');
    hpWrap.setAttribute('aria-hidden', 'true');
    const hpInput = document.createElement('input');
    hpInput.type = 'text';
    hpInput.name = 'website';
    hpInput.tabIndex = -1;
    hpInput.autocomplete = 'off';
    hpWrap.append(hpInput);

    const bodyLabel = el('label', t('Tip or comment', 'Tipp oder Kommentar'));
    const bodyInput = document.createElement('textarea');
    bodyInput.maxLength = 1500;
    bodyInput.required = true;
    bodyInput.placeholder = t(
      'Share a helpful tip, missing detail or bug note for this page.',
      'Teile einen hilfreichen Tipp, ein fehlendes Detail oder einen Hinweis zu dieser Seite.'
    );
    bodyLabel.append(bodyInput);

    const row = el('div', null, 'comment-row');
    const spoilerLabel = el('label', null, 'comment-check');
    const spoilerInput = document.createElement('input');
    spoilerInput.type = 'checkbox';
    spoilerLabel.append(spoilerInput, document.createTextNode(t('Contains spoilers', 'Enthält Spoiler')));
    const charCount = el('span', '0 / 1500', 'comment-count');
    row.append(spoilerLabel, charCount);

    const tsSlot = el('div', null, 'comment-turnstile');
    const submitRow = el('div', null, 'comment-row');
    const submitBtn = el('button', t('Post tip', 'Tipp absenden'), 'comment-submit');
    submitBtn.type = 'submit';
    const formMsg = el('output', '', 'comment-status');
    submitRow.append(submitBtn, formMsg);

    const privacy = el(
      'p',
      t(
        'Comments are sent to and stored on the wiki comment server. Unlike savegame scanning, they are public and not local-only.',
        'Kommentare werden an den Kommentarserver des Wikis gesendet und dort öffentlich gespeichert. Anders als das Einlesen von Spielständen bleiben sie nicht lokal.'
      ),
      'comment-note'
    );

    const versionLabel = el('label',t('Game version (optional)','Spielversion (optional)'));
    const versionInput = el('input');
    versionInput.type = 'text';
    versionInput.maxLength = 15;
    versionInput.pattern = '[0-9]{1,3}([.][0-9]{1,3}){1,3}';
    versionInput.title = t('Use numbers and dots, for example 1.1','Verwende Zahlen und Punkte, z. B. 1.1');
    versionLabel.append(versionInput);
    form.append(nameLabel, hpWrap, bodyLabel, versionLabel, row, tsSlot, submitRow, privacy);
    compose.append(form);

    const innerHost = el('div');
    innerHost.append(compose, status, listHost);

    section.append(head);
    if (spoilerGuarded) {
      const guard = el('details', null, 'comments-guard');
      guard.append(
        el(
          'summary',
          t(
            'Comments hidden by spoiler limit. Reveal comments.',
            'Kommentare durch Spoilergrenze verborgen. Kommentare anzeigen.'
          )
        ),
        innerHost
      );
      section.append(guard);
    } else {
      section.append(innerHost);
    }
    art.append(section);

    let state = {
      loaded: false,
      loading: false,
      comments: [],
      voted: new Set(),
      sort: 'top',
      siteKey: '',
      token: '',
      widgetId: null,
      tsRendering: false,
    };

    function fmtDate(sec) {
      try {
        return new Date(sec * 1000).toLocaleDateString(de ? 'de-DE' : 'en-GB', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        });
      } catch {
        return String(sec);
      }
    }

    function sortedComments() {
      const arr = state.comments.filter(c => !patch.value || c.version === patch.value);
      if (state.sort === 'new') arr.sort((a, b) => b.created_at - a.created_at);
      else arr.sort((a, b) => b.votes - a.votes || b.created_at - a.created_at);
      return arr;
    }

    function render() {
      heading.textContent =
        t('Comments & tips', 'Kommentare und Tipps') +
        (state.loaded ? ' (' + state.comments.length + ')' : '');
      listHost.replaceChildren();
      if (!state.loaded) return;
      const versions = [...new Set(state.comments.map(c=>c.version).filter(Boolean))].sort((a,b)=>b.localeCompare(a,'en',{numeric:true}));
      const old = patch.value;
      patch.replaceChildren(new Option(t('All versions','Alle Versionen'),''), ...versions.map(v=>new Option('v'+v,v)));
      patch.hidden = versions.length < 2;
      if (!patch.hidden && versions.includes(old)) patch.value = old;
      const rows = sortedComments();
      if (patch.value) heading.textContent = t('Comments & tips','Kommentare und Tipps')+' ('+rows.length+' / '+state.comments.length+')';
      if (!rows.length) {
        listHost.append(
          el(
            'p',
            t(
              'No tips yet. Share the first one for this page.',
              'Noch keine Tipps. Schreib den ersten für diese Seite.'
            ),
            'comment-empty'
          )
        );
        return;
      }
      for (const c of rows) {
        const card = el('article', null, 'comment-card');
        card.setAttribute('data-comment-id', String(c.id));
        const main = el('div', null, 'comment-main');
        const metaRow = el('div', null, 'comment-meta');
        metaRow.append(el('span', c.author, 'comment-author'));
        if (c.version) {
          const badge = el('span', 'v' + c.version, 'comment-badge');
          badge.title = t('Game version supplied by the author or the wiki default when posted.','Spielversion laut Verfasser oder Wiki-Standard zum Zeitpunkt des Kommentars.');
          metaRow.append(badge);
          if(state.version && c.version.localeCompare(state.version,'en',{numeric:true}) < 0)
            metaRow.append(el('span', t('Earlier patch','Älterer Patch'), 'comment-earlier'));
        }
        metaRow.append(el('span', fmtDate(c.created_at)));
        if (c.spoiler) metaRow.append(el('span', t('Spoiler', 'Spoiler'), 'comment-badge spoiler-tag'));

        const body = el('p', null, 'comment-body');
        if (c.spoiler) {
          const sp = el('span', null, 'spoiler');
          sp.tabIndex = 0;
          sp.setAttribute('role', 'button');
          sp.setAttribute('aria-expanded', 'false');
          sp.append(el('span', c.body));
          body.append(sp);
        } else {
          body.textContent = c.body;
        }
        main.append(metaRow, body);

        const isVoted = state.voted.has(c.id);
        const voteBtn = el('button', '+ ' + c.votes, 'comment-vote' + (isVoted ? ' voted' : ''));
        voteBtn.type = 'button';
        voteBtn.setAttribute('aria-pressed', String(isVoted));
        voteBtn.setAttribute(
          'aria-label',
          t('Mark tip helpful', 'Tipp als hilfreich markieren') + ' (' + c.votes + ')'
        );
        voteBtn.onclick = async () => {
          voteBtn.disabled = true;
          try {
            const resp = await fetch(api + '/api/comments/' + c.id + '/vote', { method: 'POST' });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) throw new Error(data.error || t('Vote failed.', 'Bewertung fehlgeschlagen.'));
            c.votes = data.votes;
            if (data.voted) state.voted.add(c.id);
            else state.voted.delete(c.id);
            render();
          } catch (err) {
            status.className = 'comment-status err';
            status.textContent = err.message || t('Vote failed.', 'Bewertung fehlgeschlagen.');
            voteBtn.disabled = false;
          }
        };

        card.append(main, voteBtn);
        listHost.append(card);
      }
    }

    async function ensureTurnstile() {
      if (!compose.open || !state.siteKey || state.widgetId != null || state.tsRendering) return;
      state.tsRendering = true;
      try {
        const ts = await loadTurnstile();
        if (state.widgetId != null) return;
        state.widgetId = ts.render(tsSlot, {
          sitekey: state.siteKey,
          theme: 'dark',
          callback: tok => {
            state.token = tok;
            if (formMsg.classList.contains('err')) {
              formMsg.textContent = '';
              formMsg.className = 'comment-status';
            }
          },
          'expired-callback': () => {
            state.token = '';
          },
          'error-callback': () => {
            state.token = '';
            formMsg.className = 'comment-status err';
            formMsg.textContent = t('Bot check failed to load.', 'Spamschutz konnte nicht geladen werden.');
          },
        });
      } catch {
        formMsg.className = 'comment-status err';
        formMsg.textContent = t('Bot check failed to load.', 'Spamschutz konnte nicht geladen werden.');
      } finally {
        state.tsRendering = false;
      }
    }

    async function load() {
      if (state.loaded || state.loading) return;
      state.loading = true;
      status.className = 'comment-status';
      status.textContent = t('Loading comments...', 'Lade Kommentare...');
      try {
        const q = api + '/api/comments?lang=' + encodeURIComponent(lang) + '&slug=' + encodeURIComponent(slug);
        const resp = await fetch(q);
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(data.error || t('Could not load comments.', 'Kommentare konnten nicht geladen werden.'));
        state.comments = Array.isArray(data.comments) ? data.comments : [];
        state.voted = new Set(Array.isArray(data.voted) ? data.voted : []);
        state.siteKey = data.siteKey || '';
        state.version = data.version || '';
        versionInput.placeholder = state.version ? t('Wiki default ','Wiki-Standard ') + state.version : '1.1';
        state.loaded = true;
        status.textContent = '';
        render();
        if (compose.open) ensureTurnstile();
      } catch (err) {
        status.className = 'comment-status err';
        status.textContent = err.message || t('Could not load comments.', 'Kommentare konnten nicht geladen werden.');
      } finally {
        state.loading = false;
      }
    }

    topBtn.onclick = () => {
      state.sort = 'top';
      topBtn.setAttribute('aria-pressed', 'true');
      newBtn.setAttribute('aria-pressed', 'false');
      render();
    };
    newBtn.onclick = () => {
      state.sort = 'new';
      newBtn.setAttribute('aria-pressed', 'true');
      topBtn.setAttribute('aria-pressed', 'false');
      render();
    };

    bodyInput.addEventListener('input', () => {
      charCount.textContent = bodyInput.value.length + ' / 1500';
    });

    compose.addEventListener('toggle', () => {
      if (compose.open) {
        load();
        ensureTurnstile();
      }
    });

    form.addEventListener('submit', async ev => {
      ev.preventDefault();
      formMsg.className = 'comment-status';
      const body = bodyInput.value.trim();
      if (body.length < 3) {
        formMsg.className = 'comment-status err';
        formMsg.textContent = t('Write at least 3 characters.', 'Schreib mindestens 3 Zeichen.');
        return;
      }
      if (!state.token) {
        formMsg.className = 'comment-status err';
        formMsg.textContent = t(
          'Complete the bot check first.',
          'Bitte warte kurz, bis die Spamschutz-Prüfung fertig ist.'
        );
        return;
      }
      submitBtn.disabled = true;
      formMsg.textContent = t('Posting...', 'Wird gesendet...');
      try {
        const resp = await fetch(api + '/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            lang,
            slug,
            author: nameInput.value.trim(),
            version: versionInput.value.trim(),
            body,
            spoiler: spoilerInput.checked,
            token: state.token,
            website: hpInput.value,
          }),
        });
        const data = await resp.json().catch(() => ({}));
        if (!resp.ok) throw new Error(data.error || t('Could not post comment.', 'Kommentar konnte nicht gespeichert werden.'));
        if (data.comment) state.comments.unshift(data.comment);
        patch.value='';
        state.loaded = true;
        bodyInput.value = '';
        spoilerInput.checked = false;
        charCount.textContent = '0 / 1500';
        state.token = '';
        if (window.turnstile && state.widgetId != null) {
          try { window.turnstile.reset(state.widgetId); } catch {}
        }
        formMsg.className = 'comment-status ok';
        formMsg.textContent = t('Posted.', 'Veröffentlicht.');
        render();
      } catch (err) {
        formMsg.className = 'comment-status err';
        formMsg.textContent = err.message || t('Could not post comment.', 'Kommentar konnte nicht gespeichert werden.');
        state.token = '';
        if (window.turnstile && state.widgetId != null) {
          try { window.turnstile.reset(state.widgetId); } catch {}
        }
      } finally {
        submitBtn.disabled = false;
      }
    });

    if (location.hash === '#comments' || !('IntersectionObserver' in window)) {
      load();
    } else {
      const io = new IntersectionObserver(
        entries => {
          if (entries.some(e => e.isIntersecting)) {
            io.disconnect();
            load();
          }
        },
        { rootMargin: '300px' }
      );
      io.observe(section);
    }
  }

  if (/\/map\.html$/i.test(location.pathname)) {
    const api = getApi();
    const de = new URLSearchParams(location.search).get('lang') === 'de';
    recordHit(api, de ? 'de' : 'en', 'map');
  }

  return { mount };
})();
