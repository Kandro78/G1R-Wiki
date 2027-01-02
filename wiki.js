
(() => {
  const W = window.WIKI, $ = s => document.querySelector(s);
  const bySlug = Object.fromEntries(W.pages.map(p => [p.slug, p]));
  const fileSlug = Object.fromEntries(W.pages.map(p => [p.file, p.slug]));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const slugify = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  // the last word of a title is set in gold
  const hlTitle = t => { const i = t.lastIndexOf(' '); return i < 0 ? `<span class="hl">${esc(t)}</span>` : `${esc(t.slice(0, i))} <span class="hl">${esc(t.slice(i + 1))}</span>`; };
  let view = 'art';

  const renderer = new marked.Renderer();
  // The document base points to the wiki root. Include the current route in section links.
  const sectionURL=id=>location.pathname+location.search+'#'+encodeURIComponent(id);
  const sectionAttrs=id=>'href="'+esc(sectionURL(id))+'" data-go="'+esc(id)+'"';
  const sectionItem=h=>'<li><a '+sectionAttrs(h.id)+'>'+esc(h.textContent)+'</a></li>';
  renderer.link = (href, title, text) => {
    const f = href.split('#')[0];
    if (!f && href.length > 1) return `<a ${sectionAttrs(href.slice(1))}>${text}</a>`;
    if (fileSlug[f]) return `<a href="#${fileSlug[f]}">${text}</a>`;
    if (/^https?:/.test(href)) return `<a href="${esc(href)}" target="_blank" rel="noopener">${text}</a>`;
    if (/^[\w-]+\.html$/.test(f)) return `<a href="${esc(href)}">${text}</a>`;  // a page of its own next to index.html (map.html)
    return `<span class="path" title="${esc(href)} (file in the repo, not part of the site)">${text}</span>`;
  };
  renderer.table = (header, body) => `<div class="table-wrap"><table class="wikitable"><thead>${header}</thead><tbody>${body}</tbody></table></div>`;
  marked.use({ renderer, gfm: true });

  const thumb = (im, cls = '') => `<li><figure class="thumb ${cls}"><img loading="lazy" tabindex="0" src="${im.src}" alt="${esc(im.cap)}" data-cap="${esc(im.cap)}"><figcaption>${esc(im.cap)}</figcaption></figure></li>`;
  const fig = (im, label) => `<figure><img loading="lazy" tabindex="0" src="${im.src}" alt="${esc(im.cap)}" data-cap="${esc(im.cap)}"><figcaption>${label}</figcaption></figure>`;

  function galleryHTML(g) {
    const de = document.documentElement.lang === 'de';
    const gTitle = de ? ({'Before and after the repair (test driver)':'Vorher und nachher (Testtreiber)','With the Unofficial Patch 1.0.21':'Mit Unofficial Patch 1.0.21','All 46 books, first run (unpatched)':'Alle 46 Bücher, erster Lauf (ohne Patch)'}[g.title] || g.title) : g.title;
    const gNote = de ? ({
      'Side by side from the repair run. Open a picture to see it larger.': 'Vorher und nachher nebeneinander. Zum Vergrößern anklicken.'
    }[g.note] || g.note) : g.note;
    let h = `<section class="gallery-block" data-gallery><h3 id="${g.id}">${esc(gTitle)}</h3><p class="note">${esc(gNote)}</p>`;
    if (g.lead) h += `<ul class="gallery wide">${g.lead.map(i => thumb(i)).join('')}</ul>`;
    for (const b of g.groups) {
      const n = g.kind === 'pairs' ? b.pairs.length : b.imgs.length;
      const unit = de ? (n === 1 ? 'Doppelseite' : 'Doppelseiten') : (n === 1 ? 'spread' : 'spreads');
      h += `<details class="book"${b.title === 'Slave' ? ' open' : ''}><summary>${esc(b.title)}${b.sub ? `<small>${esc(b.sub)}</small>` : ''}<span class="n">${n} ${unit}</span></summary>`;
      if (g.kind === 'pairs') {
        h += `<ul class="gallery pairs">${b.pairs.map(p => `<li class="pair"><div class="two">${fig(p.before, de ? 'Vorher' : 'Before')}${fig(p.after, de ? 'Nachher' : 'After')}</div><div class="cap">${esc(p.before.cap.replace(/, before the repair$/, ''))}</div></li>`).join('')}</ul>`;
      } else {
        h += `<ul class="gallery">${b.imgs.map(i => thumb(i)).join('')}</ul>`;
      }
      h += `</details>`;
    }
    return h + `</section>`;
  }

  function insertGalleries(root, slug) {
    const deAfter = { 'Bug: blank pictures': 'Fehler: leere Bilder', 'Screenshots': 'Bildschirmfotos' };
    for (const g of (W.galleries[slug] || [])) {
      const h2 = [...root.querySelectorAll('h2')].find(h => h.textContent.startsWith(g.after) || (deAfter[g.after] && h.textContent.startsWith(deAfter[g.after])));
      if (!h2) continue;
      let end = h2.nextElementSibling;
      while (end && end.tagName !== 'H2') end = end.nextElementSibling;
      const tpl = document.createElement('template'); tpl.innerHTML = galleryHTML(g);
      root.insertBefore(tpl.content, end);
    }
  }

  function countImgs(slug) {
    let n = 0;
    for (const g of (W.galleries[slug] || [])) { n += (g.lead || []).length; for (const b of g.groups) n += g.kind === 'pairs' ? b.pairs.length * 2 : b.imgs.length; }
    return n;
  }

  function infobox(p) {
    const de = document.documentElement.lang === 'de';
    const lead = W.lead[p.slug], rows = Object.entries(p.info);
    if (!lead && !rows.length) return '';
    const n = countImgs(p.slug);
    if (n) rows.push([de ? 'Bilder' : 'Screenshots', String(n)]);
    rows.push(p.source === 'generated from the game files' ? [de ? 'Spielversion' : 'Game version', '1.1'] : [de ? 'Quelle' : 'Source', `<code>${esc(p.file)}</code>`]);

    return `<aside class="infobox"><div class="ib-title">${esc(p.title)}</div>${lead ? `<figure><img src="${lead.src}" alt="${esc(lead.cap)}" data-cap="${esc(lead.cap)}" tabindex="0"><figcaption>${esc(lead.cap)}</figcaption></figure>` : ''}<table>${rows.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v.startsWith('<') ? v : esc(v)}</td></tr>`).join('')}</table></aside>`;
  }

  // full text search: texts/keys.js and texts/<code>.js are loaded once, when this page first needs them
  const TX = {};
  function loadTexts(code, v) {
    if (!TX[code]) TX[code] = new Promise((ok, no) => {
      const s = document.createElement('script'); s.src = `texts/${code}.js?v=${v}`;
      s.onload = () => ok(window['TX_' + code]); s.onerror = () => { delete TX[code]; no(); }; document.head.appendChild(s);
    });
    return TX[code];
  }
  function mountTexts(el) {
    const langs = JSON.parse(el.dataset.langs), v = el.dataset.v;
    el.innerHTML = `<div class="tx-bar"><select aria-label="Language">${langs.map(([c, n, k]) => `<option value="${c}">${esc(n)} (${k.toLocaleString('en-GB')})</option>`).join('')}</select>`
      + `<input type="search" placeholder="Words to find, or part of a key" aria-label="Text to find" autocomplete="off"></div><p class="tx-note" aria-live="polite"></p><ol class="tx-hits"></ol>`;
    const [sel, inp] = el.querySelectorAll('select, input'), note = el.querySelector('.tx-note'), list = el.querySelector('.tx-hits');
    const mark = (t, q) => { const lo = t.toLowerCase(); let out = '', i = 0, j; while (q && (j = lo.indexOf(q, i)) >= 0) { out += esc(t.slice(i, j)) + '<mark>' + esc(t.slice(j, j + q.length)) + '</mark>'; i = j + q.length; } return out + esc(t.slice(i)); };
    let timer, run = 0;
    async function go() {
      const q = inp.value.trim().toLowerCase(), code = sel.value, me = ++run;
      if (q.length < (/[^\x00-\x7f]/.test(q) ? 1 : 2)) { note.textContent = ''; list.innerHTML = ''; return; }
      note.textContent = 'Loading the texts ...';
      let keys, texts, en;
      try { [keys, texts, en] = await Promise.all([loadTexts('keys', v), loadTexts(code, v), code === 'en' ? null : loadTexts('en', v)]); }
      catch { note.textContent = 'The texts could not be loaded.'; return; }
      if (me !== run) return;
      const hits = [];
      for (let i = 0; i < keys.length; i++) if (texts[i] && (texts[i].toLowerCase().includes(q) || keys[i].toLowerCase().includes(q))) hits.push(i);
      note.textContent = hits.length ? `${hits.length.toLocaleString('en-GB')} texts${hits.length > 300 ? ', the first 300 shown' : ''}` : 'No text found.';
      list.innerHTML = hits.slice(0, 300).map(i => `<li><span class="tx-t">${mark(texts[i], q)}</span><code>${mark(keys[i], q)}</code>${en && en[i] ? `<span class="tx-en">${esc(en[i])}</span>` : ''}</li>`).join('');
    }
    inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 250); });
    sel.addEventListener('change', go);
  }
  function featured() {
    const de = document.documentElement.lang === 'de';
    const g = W.galleries['book-reader-bug'] || [], rep = g.find(x => x.kind === 'pairs');
    const pair = rep && rep.groups.find(b => b.title === 'Slave')?.pairs[2];
    const over = g.find(x => x.id === 'gallery-books')?.lead?.[0];
    let h = '<div class="featured">';
    if (pair) h += `<section data-gallery><h3>${de ? 'Aus den Artikeln: der Buchfehler' : 'Featured: the book bug'}</h3><div class="pair"><div class="two">${fig(pair.before, de ? 'Vorher' : 'Before')}${fig(pair.after, de ? 'Nachher' : 'After')}</div></div><p>${de ? 'Sklave, Doppelseite 3: leere Seiten ohne Patch, wiederhergestellte Bilder nach der Reparatur. <a href="#book-reader-bug">Artikel lesen</a>.' : 'Slave, spread 3: blank pages in the unpatched game, pictures back after the repair. <a href="#book-reader-bug">Read the article</a>.'}</p></section>`;
    if (over) h += `<section data-gallery><h3>${de ? 'Aus den Galerien' : 'From the galleries'}</h3><img loading="lazy" tabindex="0" src="${over.src}" alt="${esc(over.cap)}" data-cap="${esc(over.cap)}"><p>${de ? 'Alle 46 Bücher wurden mit dem Testtreiber geöffnet und Doppelseite für Doppelseite aufgenommen. <a href="#book-reader-bug">Alle Bücher ansehen</a>.' : 'All 46 books were opened by the test driver and shot spread by spread. <a href="#book-reader-bug">See every book</a>.'}</p></section>`;
    return h + '</div>';
  }

  // pages renamed on 2026-11-25; old links (the public site was shared before) still land on them
  const ALIAS = { notebook: 'testing-and-modding', books: 'book-reader-bug' };
  const GEN = 'generated from the game files';

  // names of other pages in the text become links (first mention only); quests and items with plain one-word names stay out
  const linkable = W.pages.filter(p => ['characters', 'locations', 'bestiary', 'quests', 'items'].includes(p.parent)
    && !/[()]/.test(p.title) && p.title.trim().length > 3 && (p.parent !== 'items' || p.title.trim().includes(' ')));
  const order = ['characters', 'locations', 'bestiary', 'quests', 'items'];
  const nameSlug = {};
  for (const p of linkable.sort((a, b) => order.indexOf(a.parent) - order.indexOf(b.parent))) if (!(p.title.trim() in nameSlug)) nameSlug[p.title.trim()] = p.slug;
  const nameRe = new RegExp('(?<![\\w\'])(' + Object.keys(nameSlug).sort((a, b) => b.length - a.length).map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\w\'])', 'g');
  function autoLink(root, self) {
    const used = new Set([self]);
    root.querySelectorAll('a[href^="#"]').forEach(a => used.add(a.getAttribute('href').slice(1)));
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n =>
      n.parentElement.closest('a, code, pre, h1, h2, h3, h4, .infobox, .toc, summary, button, .tx-hits, .tx-bar, .ib-title, .camps, ul.cards, .dir, .gallery-block') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const t = n.nodeValue; let last = 0, frag = null;
      for (const m of t.matchAll(nameRe)) {
        const s = nameSlug[m[1]];
        // a one-word name inside a longer capitalised name ("Stone" in "Stone Circle", "Troll" in "Juvenile Troll") is a different thing
        if (used.has(s) || (!m[1].includes(' ') && (/^ [A-Z]/.test(t.slice(m.index + m[1].length)) || /[A-Z][\w']* $/.test(t.slice(0, m.index))))) continue;
        used.add(s); frag = frag || document.createDocumentFragment();
        frag.append(t.slice(last, m.index));
        const a = document.createElement('a'); a.href = '#' + s; a.className = 'auto'; a.textContent = m[1]; frag.append(a);
        last = m.index + m[1].length;
      }
      if (frag) { frag.append(t.slice(last)); n.replaceWith(frag); }
    }
  }

  const wide = matchMedia('(min-width: 761px)');
  const compact = matchMedia(document.documentElement.lang === 'de' ? '(max-width: 1300px)' : '(max-width: 1240px)');
  const syncNav = () => {
    const menu = $('#navmenu'), page = $('#navpage');
    const inHeader = !wide.matches || (compact.matches && document.body.classList.contains('home'));
    if (inHeader) $('.top-in').prepend(menu);
    else page.after(menu);
    menu.open = !inHeader;
    page.open = wide.matches;
    menu.querySelector('summary').title = document.documentElement.lang === 'de' ? 'Wiki-Menü' : 'Wiki menu';
    page.querySelector('summary').textContent = document.documentElement.lang === 'de' ? 'Auf dieser Seite' : 'On this page';
  };
  wide.addEventListener('change', syncNav);
  compact.addEventListener('change', syncNav);
  const staticArt = $('#art').innerHTML;

  function render() {
    if (ALIAS[location.hash.slice(1)]) { history.replaceState(null, '', '#' + ALIAS[location.hash.slice(1)]); }
    const slug = !window.Player && bySlug[location.hash.slice(1)] ? location.hash.slice(1) : (document.querySelector('[name=wiki-page]')?.content || 'main'), p = bySlug[slug];
    qres.hidden = true;
    const home = slug === 'main' && view === 'art';
    const german = document.documentElement.lang === 'de';
    const trTitle = q => german ? q.npcTitleDe || window.DE?.[q.title] || q.title : q.title;
    document.body.classList.toggle('home', home);
    syncNav();
    document.title = slug === 'main' ? 'G1R Wiki' : `${trTitle(p)} | G1R Wiki`;
    $('#ptitle').innerHTML = hlTitle(slug === 'main' ? (german ? 'Willkommen im G1R Wiki' : 'Welcome to the G1R Wiki') : trTitle(p));
    const par = p.parent && bySlug[p.parent];
    $('#pfrom').innerHTML = view === 'src' ? (german ? `Markdown-Quelle von ${esc(p.file)}` : `Markdown source of ${esc(p.file)}`) : (german ? `Aus dem G1R Wiki, dem inoffiziellen Wiki zu Gothic 1 Remake${par ? ` · <a href="#${par.slug}">${esc(trTitle(par))}</a>` : ''}` : `From G1R Wiki, the unofficial Gothic 1 Remake wiki${par ? ` · <a href="#${par.slug}">${esc(par.title)}</a>` : ''}`);
    const cur = par ? par.slug : slug, groups = [...new Set(W.pages.filter(q => q.nav).map(q => q.nav))];
    $('#nav').innerHTML = groups.map(g => `<h2>${esc(g)}</h2><ul>${W.pages.filter(q => q.nav === g).map(q => `<li><a href="#${q.slug}" class="${q.slug === (p.nav ? slug : cur) ? 'cur' : ''}">${esc(q.title)}</a></li>`).join('')}</ul>`).join('');
    // the header holds the main hubs only; the other game pages stay in the side column, or the search box gets squeezed
    $('#topnav').innerHTML = W.pages.filter(q => ['story', 'quests', 'items', 'characters', 'bestiary', 'locations', 'crafting', 'spells'].includes(q.slug)).map(q => `<a href="#${q.slug}" class="${q.slug === cur ? 'cur' : ''}">${esc(q.title.replace('Main story line', 'Story'))}</a>`).join('');
    $('#tab-art').setAttribute('aria-selected', view === 'art'); $('#tab-src').setAttribute('aria-selected', view === 'src');
    $('.tabs').style.display = p.source === GEN ? 'none' : '';  // a generated page's markdown means nothing to a reader
    const art = $('#art');
    $('#foot').textContent=german?'Inoffizielles Fanwiki für Gothic 1 Remake 1.1. Texte und Bilder des Spiels gehören THQ Nordic. Teile der Website wurden automatisch übersetzt.':'Unofficial fan wiki for Gothic 1 Remake 1.1. Game text and artwork belong to THQ Nordic.';
    const seal = document.createElement('a');
    seal.className = 'manuscript-seal';
    seal.href = 'https://g1r-wiki-comments.g1r-wiki-comments.workers.dev/magnum-opus/';
    seal.target = '_blank';
    seal.rel = 'noopener noreferrer';
    seal.title = german ? 'Versiegeltes Manuskript öffnen (neuer Tab)' : 'Open sealed manuscript (new tab)';
    seal.setAttribute('aria-label', seal.title);
    seal.innerHTML = `<svg aria-hidden="true" width="72" height="40" viewBox="-36 -20 72 40" fill="none">
      <path fill="currentColor" opacity=".75" d="M-35 0l6-1 3-2 3 2 4 1-4 1-3 2-3-2ZM35 0l-6-1-3-2-3 2-4 1 4 1 3 2 3-2Z"/>
      <path fill="#72291f" stroke="#a65436" d="M-3-17Q0-19 4-17L10-15Q14-14 15-10L17-4Q19 0 17 4L15 10Q14 14 9 15L4 17Q0 19-4 17L-10 15Q-14 14-15 9L-17 4Q-19 0-17-4L-15-10Q-14-14-10-15Z"/>
      <circle r="14.8" fill="#541c16" stroke="#36120d" stroke-width="1.5"/>
      <g stroke="currentColor" stroke-linejoin="round">
        <circle r="13.8" stroke-width=".8"/>
        <circle r="11.6" stroke-dasharray="1 2.035" opacity=".75"/>
        <path d="M0-10 9 6H-9ZM-4-2H4V6H-4Z" stroke-width="1.3"/>
        <circle cy="2" r="3.6"/>
      </g>
    </svg>`;
    $('#foot').append(seal);
    if (art.querySelector('.item-sheet,.npc-page,.quest-page,.place-page,.beast-page,.handbook,.magic-page,.atlas-page')) {
      const heads=[...art.querySelectorAll('h2')];
      heads.forEach((h,i)=>{if(!h.id)h.id='topic'+i});
      $('#navsec').innerHTML=heads.map(sectionItem).join('');
      $('#navpage').hidden=!heads.length;
      Player.mount(p,art);
      const limit=document.querySelector('#chapter')?.selectedIndex||0;
      if(art.querySelector('.magic-page'))magicView(W,german,window.DE||{}).mount(p,art,limit);
      if(art.querySelector('.atlas-page'))atlasView(W,german,window.DE||{}).mount(p,art,limit);
      if(art.querySelector('.place-page'))placeView(W,german,window.DE||{}).mount(p,art,limit);
      if(art.querySelector('.beast-page'))beastView(W,german,window.DE||{}).mount(p,art,limit);
      enhanceWiki(p,art,limit,german);
      if(art.querySelector('.npc-page'))npcView(W,document.documentElement.lang==='de',window.DE||{}).mount(p,art);
      else if(art.querySelector('.item-sheet')) ItemPage.mount(p,art);
      window.QuestMap?.mount(p,art,limit,german);
      window.ArticleTabs?.mount(p,art,limit,german);
      window.RunStore?.mount(p,art);
      window.WikiCollect?.mount(p,art,limit,german);
      window.WalkHelp?.mount(p,art,limit,german);
      window.Outfit?.mount(p,art,limit,german);
      if(!document.documentElement.classList.contains('limited'))document.title=document.querySelector('[property="og:title"]').content;
      return;
    }
    if (view === 'src') { art.innerHTML = `<pre class="source">${esc(p.md)}</pre>`; $('#navsec').innerHTML = ''; return; }
    let md = p.md.replace(/^# .*\n+/, '');
    if(!['main','game-books','bug-tracker','writings-art','book-reader-bug','modding','testing-and-modding'].includes(slug))art.innerHTML = infobox(p) + marked.parse(md);
    else { if (staticArt && (art.querySelector(':scope > pre.source') || slug === 'main' && art.querySelector('.welcome'))) art.innerHTML = staticArt; art.querySelectorAll('.book-text').forEach(el=>el.setAttribute('data-original','')); }
    art.querySelectorAll('strong').forEach(s => { const t = s.textContent.trim().toLowerCase(); const map = { tested: 'tested', read: 'read', guess: 'guess', getestet: 'tested', gelesen: 'read', vermutung: 'guess' }; if (map[t]) { s.className = 'badge ' + map[t]; } });
    if (slug === 'testing-and-modding') { const first = art.querySelector('h2'); const tpl = document.createElement('template'); tpl.innerHTML = featured(); art.insertBefore(tpl.content, first); }
    insertGalleries(art, slug);
    const ts = art.querySelector('#textsearch'); if (ts) mountTexts(ts);
    const heads = [...art.querySelectorAll('h2, h3')].filter(h => !h.closest('.featured, .camps'));
    heads.forEach((h,i)=>{
      if(h.id)return;
      const name=slugify(h.textContent)||'topic'+i;
      // Older wiki links use page slugs as fragments. Keep heading links unambiguous.
      const key=bySlug[name]||ALIAS[name]?'section-'+name:name;
      let id=key,n=2;
      while(document.getElementById(id))id=key+'-'+n++;
      h.id=id;
    });
    $('#navsec').innerHTML = heads.filter(h=>h.tagName==='H2').map(sectionItem).join('');
    $('#navpage').hidden = !$('#navsec').children.length;
    if (!home && document.documentElement.lang!=='de') autoLink(art, slug);
    const sps = art.querySelectorAll('.spoiler');
    if (sps.length >= 3) {
      const showLbl = german ? 'Alle Spoiler anzeigen' : 'Show all spoilers', hideLbl = german ? 'Spoiler ausblenden' : 'Hide spoilers';
      const b = document.createElement('button'); b.className = 'spall'; b.type = 'button'; b.textContent = showLbl;
      b.onclick = () => { const on = b.textContent === showLbl; sps.forEach(sp => { sp.classList.toggle('shown', on); sp.setAttribute('aria-expanded', on); }); b.textContent = on ? hideLbl : showLbl; };
      art.insertBefore(b, art.querySelector(':scope > :not(.infobox)'));
    }
    if (heads.filter(h => h.tagName === 'H2').length >= 4 && !home) {  // a contents box only where there is something to jump between
      let n2 = 0, n3 = 0, ol = '<ol>', open = false;
      for (const h of heads) {
        if (h.tagName === 'H2') { if (open) { ol += '</ol>'; open = false; } ol += (n2 ? '</li>' : '') + `<li><a ${sectionAttrs(h.id)}><span class="num">${++n2}</span>${esc(h.textContent)}</a>`; n3 = 0; }
        else { if (!open) { ol += '<ol>'; open = true; } ol += `<li><a ${sectionAttrs(h.id)}><span class="num">${n2}.${++n3}</span>${esc(h.textContent)}</a></li>`; }
      }
      ol += (open ? '</ol>' : '') + '</li></ol>';
      const toc = document.createElement('div'); toc.className = 'toc'; toc.innerHTML = `<div class="toc-head">${german ? 'Inhalt' : 'Contents'}</div>${ol}`;
      const first = art.querySelector(':scope > h2, :scope > .featured');
      art.insertBefore(toc, first);
    }
    if(window.Player) Player.mount(p,art);
    const limit=document.querySelector('#chapter')?.selectedIndex||0;
    enhanceWiki(p,art,limit,german);
    window.RunStore?.mount(p,art);
    window.WikiCollect?.mount(p,art,limit,german);
    window.WalkHelp?.mount(p,art,limit,german);
    window.Outfit?.mount(p,art,limit,german);
    if(window.Player && document.title.indexOf("Later quest")!==0)document.title=document.querySelector('[property="og:title"]').content;

  }

  function visitSection(dest,clicked=false) {
    const guard=dest.closest('.quest-full,.camp-full,.reader-guard');
    if(guard&&document.documentElement.classList.contains('limited')&&!(clicked&&guard.open)){
      guard.open=false;
      const current=document.getElementById('quest-current');
      history.replaceState(history.state,'',location.pathname+location.search+(current?'#quest-current':''));
      (current||guard.querySelector('summary'))?.scrollIntoView();
      return;
    }
    window.ArticleTabs?.reveal(dest);
    if(!wide.matches)$('#navpage').open=false;
    for(let d=dest.closest('details');d;d=d.parentElement.closest('details'))d.open=true;
    const target=window.ArticleTabs?.scrollTarget(dest)||dest;
    const focus=dest.matches('details')?dest.querySelector(':scope > summary'):
      dest.matches('.tab-heading')?dest.closest('.article-panel'):dest.closest('summary')||dest;
    if(!focus?.getClientRects().length)return;
    if(clicked&&window.Player&&location.hash!=='#'+encodeURIComponent(dest.id)){
      history.pushState(null,'',sectionURL(dest.id));
    }
    if(focus.tabIndex<0&&!focus.hasAttribute('tabindex'))focus.tabIndex=-1;
    focus.focus({preventScroll:true});
    const smooth=clicked&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({behavior:smooth?'smooth':'instant',block:'start'});
  }
  const reveal = sp => { const on = sp.classList.toggle('shown'); sp.setAttribute('aria-expanded', on); };
  document.addEventListener('click', e => {
    const sp = e.target.closest('.spoiler');
    // a hidden spoiler only opens (its links don't fire yet); in a shown one, links and card pictures work and the rest hides it again
    if (sp && (!sp.classList.contains('shown') || !e.target.closest('a, img[data-cap]'))) { e.preventDefault(); reveal(sp); return; }
    const go = e.target.closest('[data-go]');
    if (go) {
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;
      const dest=document.getElementById(go.dataset.go);
      if(!dest)return;
      e.preventDefault();
      visitSection(dest,true);
      return;
    }
    const img = e.target.closest('#art img[data-cap]');
    if (img) openLb(img);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches?.('#art img[data-cap]')) {
      e.preventDefault();
      openLb(e.target);
    }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.spoiler')) { e.preventDefault(); reveal(e.target); }
  });

  let lbList = [], lbI = 0;
  const lb = $('#lb');
  function openLb(img) {
    const scope = img.closest('[data-gallery]') || img.closest('.infobox') || $('#art');
    lbList = [...scope.querySelectorAll('img[data-cap]')].filter(n=>n===img||(!n.closest('[hidden]')&&n.getClientRects().length)); lbI = lbList.indexOf(img); showLb(); lb.showModal();
  }
  function showLb() { const im = lbList[lbI]; $('#lbimg').src = im.src; $('#lbimg').alt = im.dataset.cap; $('#lbcap').textContent = `${im.dataset.cap} (${lbI + 1} of ${lbList.length})`; $('#lbprev').disabled = lbI === 0; $('#lbnext').disabled = lbI === lbList.length - 1; }
  const step = d => { const j = lbI + d; if (j >= 0 && j < lbList.length) { lbI = j; showLb(); } };
  $('#lbprev').onclick = () => step(-1); $('#lbnext').onclick = () => step(1); $('#lbclose').onclick = () => lb.close();
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-in')) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });

  $('#tab-art').onclick = () => { view = 'art'; render(); };
  $('#tab-src').onclick = () => { view = 'src'; render(); };
  addEventListener('hashchange', () => {
    if(window.Player){
      const id=location.hash.slice(1), el=document.getElementById(id);
      if(el)visitSection(el);
      else if(bySlug[id]) location.replace(bySlug[id].route||'./');
      return;
    }
    view = 'art'; render(); scrollTo(0, 0); });

  // search: every word must match (filler words dropped); titles first, then headings, then pages that mention all the words
  const KIND = { quests: 'Quest', characters: 'Character', bestiary: 'Creature', locations: 'Place', items: 'Item', story: 'Story', 'testing-and-modding': 'Testing and modding' };
  const kindOf = p => p.parent && KIND[p.parent] ? KIND[p.parent] + (p.info.Camp ? ' · ' + p.info.Camp : p.parent === 'items' && p.info.Category ? ' · ' + p.info.Category : '')
    : p.nav === 'Guides' ? 'Guide' : p.nav === 'Testing and modding' ? 'Testing and modding' : 'Overview page';
  const index = W.pages.flatMap(p => [{ slug: p.slug, label: p.title, sub: kindOf(p), go: '', w: 3 }, ...[...(p.md||"").matchAll(/^#{2,3} (.+)$/gm)].map(m => ({ slug: p.slug, label: m[1], sub: 'Section of ' + p.title, go: slugify(m[1]), w: 1 })), ...((W.galleries[p.slug] || []).map(g => ({ slug: p.slug, label: g.title, sub: 'Gallery on ' + p.title, go: g.id, w: 1 })))]);
  const plain = Object.fromEntries(W.pages.map(p => [p.slug, (p.title + ' ' + (p.md||'').replace(/<[^>]+>|\]\([^)]*\)/g, ' ')).toLowerCase()]));
  const STOP = new Set('a an the of to in on at for and or how do does i is it my what where who whom can with you your get find me about which when why are be there'.split(' '));
  const terms = t => { const w = t.toLowerCase().split(/[^\p{L}\p{N}']+/u).filter(Boolean), keep = w.filter(x => !STOP.has(x)); return (keep.length ? keep : w).map(x => x.length > 4 ? x.replace(/(?<!s)s$/, '') : x); };
  const q = $('#q'), qres = $('#qres');
  let hits = [];
  q.addEventListener('input', () => {
    const raw = q.value.trim(), ts = terms(window.Player ? Player.translate(raw) : raw);
    hits = [];
    if (ts.length) {
      const all = s => ts.every(x => s.includes(x)), seen = new Set(), scored = [];
      for (const x of index) { const l = x.label.toLowerCase(); if (all(l)) scored.push({ ...x, s: x.w * 100 + (l === ts.join(' ') ? 80 : l.startsWith(ts[0]) ? 30 : 0) - l.length / 10 }); }
      for (const p of W.pages) {
        const txt = window.fullSearch?.[p.slug] || plain[p.slug]; if (!all(txt)) continue;
        const n = ts.reduce((a, x) => a + Math.min(txt.split(x).length - 1, 20), 0), inTitle = ts.filter(x => p.title.toLowerCase().includes(x)).length;
        scored.push({ slug: p.slug, label: p.title, sub: kindOf(p) + ' · mentions it', go: '', s: inTitle * 40 + n });
      }
      for (const h of scored.sort((a, b) => b.s - a.s)) { const k = h.slug + '#' + h.go; if (!seen.has(k) && !(h.go === '' && seen.has(h.slug + '#'))) { seen.add(k); hits.push(h); } if(!window.Player && hits.length===15) break; }
    }
    if(window.Player) {
      hits=Player.results(raw,hits,qres);
      return;
    }
    qres.innerHTML = hits.map((h, i) => `<li><a href="#${h.slug}" data-hit="${i}"${i === 0 ? ' class="on"' : ''}>${esc(h.label)}<small>${esc(h.sub)}</small></a></li>`).join('') || (raw ? '<li><a>No match. Try fewer or shorter words.</a></li>' : '');
    qres.hidden = !raw;
  });
  const pick = h => { if(window.Player){Player.pick(h,q.value);return;} qres.hidden = true; q.value = ''; if (location.hash.slice(1) !== h.slug) { location.hash = h.slug; } view = 'art'; render(); if (h.go) setTimeout(() => { const el = document.getElementById(h.go); if (el) { el.closest('details')?.setAttribute('open', ''); el.scrollIntoView({ block: 'start' }); } }, 30); };
  q.addEventListener('keydown', e => { if(e.defaultPrevented)return; if (e.key === 'Enter' && hits[0]) { e.preventDefault(); pick(hits[0]); } if (e.key === 'Escape') { qres.hidden = true; } });
  qres.addEventListener('click', e => { const a = e.target.closest('[data-hit]'); if (a) { e.preventDefault(); pick(hits[+a.dataset.hit]); } });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) qres.hidden = true; });
  // the main page's big search box feeds the header search
  document.addEventListener('submit', e => {
    if (!e.target.matches('form.hsearch')) return;
    e.preventDefault();
    q.value = e.target.querySelector('input').value; q.dispatchEvent(new Event('input'));
    if (hits[0] && hits[0].slug && !window.Player) pick(hits[0]); else { q.focus(); scrollTo(0, 0); }
  });

  if(window.Player) {
    Player.init(q);
    const target=bySlug[ALIAS[location.hash.slice(1)] || location.hash.slice(1)];
    if(target){ location.replace((document.documentElement.lang==='de'?'de/':'')+(target.route||'./')); return; }
  }
  render();
  if(window.Player&&location.hash){
    const dest=document.getElementById(location.hash.slice(1));
    if(dest?.matches('h2,h3,.article-panel,#quest-checklist,#diego-plan'))visitSection(dest);
  }
})();
