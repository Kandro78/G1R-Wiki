// The site loads the local walking graph only when a reader requests directions.
;(() => {
  'use strict'
  const WIDTH = 2214.24, HEIGHT = 1187.28, MAX_GAP = 25
  const files = new Map()
  function load(url = 'map-network.bin') {
    if (!files.has(url)) {
      const job = fetch(url, {credentials: 'same-origin'}).then(response => {
        if (!response.ok) throw Error('Map network unavailable')
        return response.arrayBuffer()
      }).then(decode).catch(err => { files.delete(url); throw err })
      files.set(url, job)
    }
    return files.get(url)
  }

  // G1W1 stores metric path lengths and a separate weight for route selection.
  // References preserve bends in both directions. Reverse travel requires a
  // separate directed arc, even for an apparently symmetric road.
  function decode(buffer) {
    const view = new DataView(buffer)
    const u16 = i => view.getUint16(i, true), u32 = i => view.getUint32(i, true)
    const check = pass => { if (!pass) throw Error('Invalid map network') }
    check(buffer.byteLength >= 16 && u32(0) === 0x31573147)
    const count = u16(4), vertices = u16(6), links = u32(8), refs = u32(12)
    const vertexOffset = 16, nodeOffset = vertexOffset + 6 * vertices
    const arcOffset = nodeOffset + 2 * count, pathOffset = arcOffset + 12 * links
    check(count && vertices && links && links <= 200000 && refs <= 2000000 &&
          pathOffset + 2 * refs === buffer.byteLength)
    const x = new Float64Array(vertices), y = new Float64Array(vertices)
    const z = new Float64Array(vertices)
    for (let i=0, p=vertexOffset; i<vertices; i++, p+=6) {
      x[i] = u16(p) / 65535 * WIDTH
      y[i] = u16(p+2) / 65535 * HEIGHT
      z[i] = view.getInt16(p+4,true) / 100
    }
    const position = new Uint16Array(count), adjacent = Array.from({length:count}, () => [])
    for (let i=0; i<count; i++) {
      position[i] = u16(nodeOffset + i*2)
      check(position[i] < vertices || position[i] === 65535)
    }
    const ids = new Uint16Array(refs), lengths = new Float64Array(refs)
    const arcs = []
    let index = 0
    for (let i=0, p=arcOffset; i<links; i++, p+=12) {
      const a = u16(p), b = u16(p+2), metres = u16(p+4)/100, n = view.getUint8(p+6)
      const flags = view.getUint8(p+7), cost = view.getFloat32(p+8, true)
      check(position[a] < vertices && position[b] < vertices && n >= 2 && index+n <= refs &&
            (!(flags & 128) || (flags & 1)) && metres > 0 && cost > 0 && Number.isFinite(cost))
      const first = index, last = first + n - 1
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity
      for (;index<=last;index++) {
        const v = ids[index] = u16(pathOffset + 2 * index)
        check(v < vertices)
        minX=Math.min(minX,x[v]);maxX=Math.max(maxX,x[v])
        minY=Math.min(minY,y[v]);maxY=Math.max(maxY,y[v])
        if (index>first) {
          const u = ids[index-1]
          lengths[index] = lengths[index-1] + Math.hypot(x[v]-x[u],y[v]-y[u],z[v]-z[u])
        }
      }
      const total = lengths[last]
      check(Math.abs(metres - total) <= .05 * n)
      const arc = {a,b,metres,cost,flags,first,last,total,minX,maxX,minY,maxY}
      arcs.push(arc)
      adjacent[a].push(arc)
    }
    check(index === refs)

    function point(node) {
      if (!Number.isInteger(node) || !(position[node] < vertices)) return null
      const v = position[node]
      return [x[v]/WIDTH,y[v]/HEIGHT,z[v]*100]
    }
    function coordinates(ref) {
      const i = Math.floor(ref), t = ref-i, u = ids[i], v = ids[t ? i+1 : i]
      return [(x[u]+t*(x[v]-x[u]))/WIDTH,(y[u]+t*(y[v]-y[u]))/HEIGHT]
    }
    function offset(ref) {
      const i = Math.floor(ref), t = ref-i
      return t ? lengths[i]+t*(lengths[i+1]-lengths[i]) : lengths[i]
    }

    // Project on the path itself. Never join arbitrary nearby nodes, or allow
    // switching between two paths solely because they overlap on the picture.
    function nearest(input) {
      if (point(input?.node)) return {node:input.node,gap:0}
      if (!Array.isArray(input) || input.length<2 ||
          !input.slice(0,2).every(t => Number.isFinite(t) && t>=0 && t<=1)) return null
      if (typeof input[2]==='number' && !Number.isFinite(input[2])) return null
      const px = input[0]*WIDTH, py = input[1]*HEIGHT
      const altitude = Number.isFinite(input[2]), pz = altitude ? input[2]/100 : 0
      let best = Infinity, chosen
      const nearby = []
      for (const arc of arcs) {
        const dx = Math.max(0,arc.minX-px,px-arc.maxX), dy = Math.max(0,arc.minY-py,py-arc.maxY)
        if (dx*dx + dy*dy > (Math.sqrt(best)+2)**2) continue
        let hit, distance = Infinity
        for (let i=arc.first; i<arc.last; i++) {
          const u=ids[i], v=ids[i+1], vx=x[v]-x[u], vy=y[v]-y[u], vz=z[v]-z[u]
          const xx=px-x[u], yy=py-y[u], zz=altitude ? pz-z[u] : 0
          const denom=vx*vx+vy*vy+(altitude ? vz*vz : 0)
          const t=denom ? Math.max(0,Math.min(1,(xx*vx+yy*vy+zz*vz)/denom)) : 0
          const d=(xx-t*vx)**2+(yy-t*vy)**2+(altitude ? (zz-t*vz)**2 : 0)
          if (d>=distance) continue
          distance=d
          hit={arc,ref:i+t,x:x[u]+t*vx,y:y[u]+t*vy,z:z[u]+t*vz,d}
        }
        if (distance > (Math.sqrt(best)+2)**2) continue
        nearby.push(hit)
        if (distance < best-1e-8 || Math.abs(distance-best)<1e-8 && arc.flags<chosen.arc.flags) {
          best=distance
          chosen=hit
        }
      }
      const gap = Math.sqrt(best)
      if (gap > MAX_GAP) return {gap}
      const level = altitude
        ? Math.abs(pz-chosen.z)>3
        : nearby.some(h => h.d <= (gap+2)**2 && Math.abs(h.z-chosen.z)>3)
      const {arc,ref} = chosen
      if (ref===arc.first || ref===arc.last) return {node:ref===arc.first?arc.a:arc.b,gap,level}
      const reverse = nearby.find(h => h.arc.a===arc.b && h.arc.b===arc.a &&
        Math.hypot(h.x-chosen.x,h.y-chosen.y,h.z-chosen.z) <= .08)
      return {hits:reverse ? [chosen,reverse] : [chosen],gap,level}
    }

    function section(arc, start=arc.first, end=arc.last) {
      const ratio = arc.total ? (offset(end)-offset(start))/arc.total : 1
      return {arc,start,end,metres:arc.metres*ratio,cost:arc.cost*ratio}
    }

    // Virtual endpoints clip the first and last arc. Dijkstra uses the game's
    // inferred path weights. The distance shown in the UI is the 3D length.
    function solve(start, finish, allowedMask) {
      const allowed = arc => !(arc.flags & ~allowedMask)
      const starts = start.hits || [], finishes = finish.hits || []
      const sink = count
      const dist = new Float64Array(count+1).fill(Infinity)
      const back = new Array(count+1), heap = []
      function offer(node,score,prev,part) {
        if (score >= dist[node]) return
        dist[node]=score
        back[node]={prev,part}
        let n=heap.length
        while (n) {
          const i=(n-1)>>1
          if (heap[i].score <= score) break
          heap[n]=heap[i]
          n=i
        }
        heap[n]={node,score}
      }
      function take() {
        const best=heap[0], last=heap.pop()
        if (!heap.length) return best
        let n=0
        while (2*n+1 < heap.length) {
          let i=2*n+1
          if (i+1<heap.length && heap[i+1].score < heap[i].score) ++i
          if (heap[i].score >= last.score) break
          heap[n]=heap[i]
          n=i
        }
        heap[n]=last
        return best
      }
      if (start.node != null) offer(start.node,0,null,null)
      for (const {arc,ref} of starts) {
        if (!allowed(arc)) continue
        const part = section(arc,ref)
        offer(arc.b,part.cost,null,part)
        for (const h of finishes) if (arc===h.arc && ref<=h.ref) {
          const direct=section(arc,ref,h.ref)
          offer(sink,direct.cost,null,direct)
        }
      }
      while (heap.length) {
        const {node,score} = take()
        if (score !== dist[node]) continue
        if (node === finish.node || node===sink) {
          const result=[]
          for (let at=node; at!=null; at=back[at].prev) if (back[at].part) result.push(back[at].part)
          return result.reverse()
        }
        for (const {arc,ref} of finishes) if (arc.a===node && allowed(arc)) {
          const part=section(arc,arc.first,ref)
          offer(sink,score+part.cost,node,part)
        }
        for (const arc of adjacent[node]) {
          if (!allowed(arc) || score+arc.cost>=dist[arc.b]) continue
          offer(arc.b,score+arc.cost,node,section(arc))
        }
      }
      return null
    }

    function route(from,to,options={}) {
      const start=nearest(from), finish=nearest(to)
      if (!start || !finish) return {ok:false,reason:'invalid',endpoint:start?'to':'from'}
      const gaps={fromGap:start.gap,toGap:finish.gap}
      if (start.gap>MAX_GAP || finish.gap>MAX_GAP) {
        return {ok:false,reason:'far',endpoint:start.gap>MAX_GAP?'from':'to',...gaps}
      }
      let path=solve(start,finish,0)
      if (!path) {
        // Bit 7 means the same edge carries conflicting Human directions.
        // Prefer a route without those links even after the reader opts in.
        path=solve(start,finish,127) || solve(start,finish,255)
        if (!path) return {ok:false,reason:'unreachable',...gaps}
        if (options.allowRestricted!==true) return {ok:false,reason:'restricted',...gaps}
      }
      const warnings=new Set(), points=[], restricted=[]
      for (const [prefix,spot] of [['from',start],['to',finish]]) {
        if (spot.gap>2) warnings.add(prefix+'-gap')
        if (spot.level) warnings.add(prefix+'-level')
      }
      let metres=0
      for (const part of path) {
        const {arc,start:s,end:e} = part
        const line=[coordinates(s)]
        for (let ref=Math.floor(s)+1; ref<e; ++ref) line.push(coordinates(ref))
        line.push(coordinates(e))
        if (arc.flags) {
          restricted.push(line)
          warnings.add('restricted')
          if (arc.flags & 2) warnings.add('steep')
          if (arc.flags & 4) warnings.add('long')
          if (arc.flags & 8) warnings.add('jump')
          if (arc.flags & 16) warnings.add('climb')
          if (arc.flags & 32) warnings.add('ladder')
          if (arc.flags & 64) warnings.add('door')
        }
        for (const pt of line) {
          const last=points[points.length-1]
          if (!last || pt[0]!==last[0] || pt[1]!==last[1]) points.push(pt)
        }
        metres+=part.metres
      }
      if (!points.length) points.push(point(start.node).slice(0,2))
      if (points.length===1) points.push(points[0])
      return {ok:true,points,metres,...gaps,fromNode:start.node??path[0].arc.a,
              toNode:finish.node??path[path.length-1].arc.b,restricted,warnings:[...warnings]}
    }
    return Object.freeze({point,route})
  }
  globalThis.WikiRouting=Object.freeze({load,decode})
})()
