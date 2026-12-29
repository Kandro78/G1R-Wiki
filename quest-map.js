// The same image, Simple CRS and normalized positions as map_template.html.
window.QuestMap = (() => {
  const width = 3840, height = 2160
  const bounds = [[-height, 0], [0, width]]

  function mount(p, art, chapter, de) {
    if (p.parent !== 'quests' || (chapter && +p.info.Chapter > chapter)) return
    const quick = art.querySelector('.quest-page .qbody .qquick')
    const full = quick?.querySelector('a.qpin')
    const coords = window.WIKI?.questCoords
    if (!full || !coords || !window.L || art.querySelector('.quest-map')) return

    const t = (en, ger) => de ? ger : en
    const pages = new Map(WIKI.pages.map(page => [page.slug, page]))
    const points = []
    const stops = window.WikiQuestStops?.[p.slug]?.points
    const story = Object.entries(stops || {}).filter(([,v])=>v[3]==='story'&&(!chapter||v[4]<=chapter))
    const overview = new URL(full.href)
    if(story.length){
      for (const [k] of story) {
        if(!overview.searchParams.getAll('pin').includes(k))overview.searchParams.append('pin',k)
      }
      if(p.slug==='quest-point-of-no-return')overview.searchParams.delete('pin','cor-kalom')
      full.href=overview.href
    }
    // Use the public quest selection only, never the player's save or map history.
    for (const key of new URL(full.href).searchParams.getAll('pin')) {
      const meeting = story.find(([id])=>id===key)?.[1]
      if(meeting){
        const [[x,y],en,ger]=meeting
        const target=new URL(full.href)
        target.searchParams.set('pin',key)
        target.searchParams.delete('guide')
        target.hash='spot='+[x,y].join(',')
        points.push({name:t(en,ger),ll:L.latLng(-y*height,x*width),target,story:true})
        continue
      }
      const page = pages.get(key)
      if (!page || (chapter && +page.info?.Chapter > chapter)) continue
      const name = de ? page.npcTitleDe || page.de || window.DE?.[page.title] || page.title : page.title
      for (const [x, y] of coords[key] || []) {
        if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) continue
        const ll = L.latLng(-y * height, x * width)
        if (!points.some(v => v.key === key && v.ll.equals(ll))) {
          points.push({key, name, ll, person: page.parent === 'characters', place: page.parent === 'locations'})
        }
      }
    }
    for (const {xy:[x,y],title,step,item,container} of WIKI.questLandmarks || []) {
      const target = new URL(full.href)
      target.searchParams.delete('pin')
      target.searchParams.set('step', step)
      if (container) target.searchParams.set('container', [x,y].join(','))
      else {
        target.searchParams.set('pin', item || 'item-hellcap')
        target.searchParams.set('near', 'south-gate')
      }
      points.push({name:title[Number(de)], ll:L.latLng(-y*height,x*width), target})
    }
    if (!points.length) return

    const heading = t('Quest locations', 'Orte der Quest')
    const box = document.createElement('details')
    box.className = 'quest-map'
    box.open = !matchMedia('(max-width: 700px)').matches
    box.innerHTML = '<summary></summary><div class="qm-body"><div class="qm-view"></div>' +
      '<div class="qm-tools"><select></select><a></a></div></div>'
    box.querySelector('summary').textContent = heading
    const canvas = box.querySelector('.qm-view')
    canvas.setAttribute('role', 'region')
    canvas.setAttribute('aria-label', heading)
    const select = box.querySelector('select')
    select.setAttribute('aria-label', t('Focus on a location', 'Ort auf der Karte auswählen'))
    if (points.length > 1) select.add(new Option(t('All locations', 'Alle Orte'), ''))
    points.forEach(({name}, i) => select.add(new Option(name, String(i))))
    if (points.length === 1) select.hidden = true
    const link = box.querySelector('a')
    link.textContent = t('Open full map', 'Große Karte öffnen')
    if (points.some(v => v.person || v.place || v.story)) {
      const note = document.createElement('small')
      const hints = []
      if (points.some(v => v.place)) hints.push(t('Place markers show the area or entrance.', 'Ortsmarken zeigen das Gebiet oder den Eingang.'))
      if (story.length) hints.push(t('Quest meeting points','Treffpunkte der Quest')+' · '+points.filter(v=>v.story).map(v=>v.name).join(', ')+'.')
      if (points.some(v => v.person)) hints.push(story.length?t('Other people are shown at noon on day one.','Andere Personen sind mittags am ersten Tag eingezeichnet.'):t('People are shown at midday on day one. Later meetings can differ.',
        'Personen sind mittags am ersten Tag eingezeichnet. Spätere Treffpunkte können abweichen.'))
      note.textContent = hints.join(' ')
      link.after(note)
    }
    quick.after(box)

    // A chapter filter, spoiler shield or narrow screen may start with the map
    // folded. Wait for a measurable viewport before loading the image.
    let map
    const all = L.latLngBounds(points.map(pt => pt.ll))
    const fit = {paddingTopLeft: [54, 41], paddingBottomRight: [31, 25], maxZoom: 0, animate: false}
    function frame() {
      const chosen = points[select.value]
      const target = chosen?.target || new URL(full.href)
      if (chosen?.key) {
        target.searchParams.set('pin', chosen.key)
        target.searchParams.delete('guide')
      }
      link.href = target.href
      if (chosen) map.setView(chosen.ll, chosen.target ? 2 : -.5, {animate: false})
      else map.fitBounds(all, fit)
    }

    // Keep an exact pin position when several targets share a few pixels.
    // Zooming separates them. The location selector works at every zoom level.
    function arrange() {
      const active = points[select.value]
      const groups = []
      for (const pt of active ? [active, ...points.filter(v => v !== active)] : points) {
        const xy = map.latLngToContainerPoint(pt.ll)
        const group = groups.find(g => g.xy.distanceTo(xy) < 27)
        const icon = pt.marker.getElement()
        icon.hidden = !!group
        if (group) group.members.push(pt)
        else groups.push({xy, members: [pt]})
      }
      const labels = []
      for (const {xy, members} of groups) {
        const pt = members[0], icon = pt.marker.getElement()
        const multiple = members.length > 1
        const title = members.map(v => v.name).join(', ')
        icon.title = title
        icon.setAttribute('aria-label', title)
        icon.classList.toggle('is-current', pt === active)
        icon.querySelector('b').textContent = multiple ? members.length : ''
        const label = icon.querySelector('span')
        label.textContent = pt.name
        icon.classList.remove('show-name', 'label-below')
        // Avoid overlapping place names, including on narrow screens.
        const {x, y} = xy
        const half = label.offsetWidth / 2
        if (y > 8 && y < canvas.clientHeight - 8 && (!multiple || pt === active)) {
          for (const below of [false, true]) {
            const cy = y + (below ? 26 : -26)
            if (cy < 13 || cy > canvas.clientHeight - 13 || x - half < 3 || x + half > canvas.clientWidth - 3) continue
            if (x - half < 44 && cy < 87) continue
            if (groups.some(g => g.xy !== xy && Math.abs(g.xy.y - cy) < 24 && Math.abs(g.xy.x - x) < half + 13)) continue
            if (labels.some(v => Math.abs(v.y - cy) < 26 && Math.abs(v.x - x) < v.half + half + 4)) continue
            labels.push({x, y: cy, half})
            icon.classList.add('show-name')
            icon.classList.toggle('label-below', below)
            break
          }
        }
        pt.group = members
      }
    }

    function draw() {
      if (!canvas.clientWidth || !canvas.clientHeight) return
      if (map) {
        map.invalidateSize({animate: false})
        frame()
        return
      }
      map = L.map(canvas, {
        crs: L.CRS.Simple, minZoom: -6, maxZoom: 2, zoomSnap: .25,
        attributionControl: false, zoomControl: false, scrollWheelZoom: false,
        dragging: !L.Browser.mobile, touchZoom: false, zoomAnimation: false,
        maxBounds: L.latLngBounds(bounds).pad(.1)
      })
      L.imageOverlay('img/worldmap.webp', bounds).addTo(map)
      L.control.zoom({
        zoomInTitle: t('Zoom in', 'Vergrößern'), zoomOutTitle: t('Zoom out', 'Verkleinern')
      }).addTo(map)
      // When the targets span the valley a fit would shrink the entire world
      // to a tiny strip. Start at the first quest pin and offer the overview.
      if (width * 2 ** map.getBoundsZoom(all, false, [85, 66]) < canvas.clientWidth * .85) {
        select.value = '0'
      }
      frame()
      const icon = L.divIcon({className: 'qm-pin', html: '<b></b><span></span>', iconSize: [28, 28]})
      points.forEach((pt, i) => {
        pt.marker = L.marker(pt.ll, {icon, riseOnHover: true, title: pt.name}).addTo(map)
        pt.marker.on('click', () => {
          if (pt.group.length > 1 && map.getZoom() < map.getMaxZoom()) {
            map.setView(pt.ll, Math.min(map.getZoom() + 2, map.getMaxZoom()), {animate: false})
          } else {
            select.value = String(i)
            frame()
            arrange()
          }
        })
      })
      map.on('moveend', arrange)
      select.onchange = () => {
        frame()
        arrange()
      }
      arrange()
    }
    new ResizeObserver(draw).observe(canvas)
  }
  return {mount}
})()
