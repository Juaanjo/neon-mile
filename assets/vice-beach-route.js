function createGuideRaster(canvas, sources, signal) {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  const images = new Map();
  let activeTiles = [];
  let frame = 0;

  function paint() {
    frame = 0;
    context.clearRect(0,0,canvas.width,canvas.height);
    for (const tile of activeTiles) {
      const image = images.get(tile.src);
      if (image?.complete && image.naturalWidth) {
        context.drawImage(image,0,0,image.naturalWidth * tile.fraction,image.naturalHeight,
          tile.left,tile.top,tile.width,tile.height);
      }
    }
  }

  function schedulePaint() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(paint);
  }

  function findTiles(bounds, maxLevel) {
    for (let level = maxLevel; level >= 0; level--) {
      const size = 256 / 2**level;
      const limit = 2**(level+2) - 1;
      const x0 = Math.max(0,Math.floor(bounds.left/size));
      const y0 = Math.max(0,Math.floor(bounds.top/size));
      const y1 = Math.min(limit,Math.ceil((bounds.top+bounds.height)/size)-1);
      for (const {index,prefix,right = 1024} of sources) {
        const available = index[level];
        if (!available) continue;
        const containsTile = typeof available === 'function' ? available : (x,y) => available.has(x+','+y);
        const x1 = Math.min(limit,Math.ceil(Math.min(right,bounds.left+bounds.width)/size)-1);
        const tiles = [];
        for (let y=y0; y<=y1; y++) {
          for (let x=x0; x<=x1; x++) {
            if (containsTile(x,y)) tiles.push({
              src:'assets/'+prefix+'/'+level+'/'+y+'_'+x+'.jpg',x:x*size,y:y*size,size,
              width:Math.min(size,right-x*size)
            });
          }
        }
        if (tiles.length) return tiles;
      }
    }
    return [];
  }

  signal.addEventListener('abort', () => cancelAnimationFrame(frame), {once:true});
  return (bounds,width,height) => {
    canvas.width = width;
    canvas.height = height;
    const px = width/bounds.width, py = height/bounds.height;
    const level = Math.max(0,Math.min(6,Math.ceil(Math.log2(px))));
    const tiles = [
      ...findTiles(bounds,Math.max(0,level-2)),
      ...findTiles(bounds,level)
    ];
    activeTiles = [...new Map(tiles.map(tile => [tile.src,tile])).values()].map(tile => {
      if (!images.has(tile.src)) {
        const image = new Image();
        image.decoding = 'async';
        image.addEventListener('load',schedulePaint,{once:true,signal});
        image.src = tile.src;
        images.set(tile.src,image);
      }
      const left = Math.round((tile.x-bounds.left)*px);
      const top = Math.round((tile.y-bounds.top)*py);
      return {src:tile.src,left,top,fraction:tile.width/tile.size,
        width:Math.round((tile.x+tile.width-bounds.left)*px)-left,
        height:Math.round((tile.y+tile.size-bounds.top)*py)-top};
    });
    schedulePaint();
  };
}

function fitGuideMap(points,width,height) {
  const xs = points.map(point => point.u);
  const ys = points.map(point => point.v);
  const x0 = Math.min(...xs), x1 = Math.max(...xs);
  const y0 = Math.min(...ys), y1 = Math.max(...ys);
  const unit = Math.min((width-86)/Math.max(x1-x0,1),(height-86)/Math.max(y1-y0,1),20);
  const mapWidth = width/unit, mapHeight = height/unit;
  return {left:(x0+x1-mapWidth)/2,top:(y0+y1-mapHeight)/2,width:mapWidth,height:mapHeight};
}

function placeGuideButtons(points,width,height) {
  const gap = 48;
  const placed = [];
  const space = [{x:width-23,y:24}]; // North arrow.
  const inside = (x,y) => x >= 23 && y >= 23 && x <= width-23 && y <= height-23;
  const overlaps = (x,y) => [...placed,...space].some(p =>
    Math.abs(x-p.x)<gap && Math.abs(y-p.y)<gap);

  for (const point of points) {
    let choice;
    for (const radius of [0,32,49,67,86,109,136]) {
      for (let i=0; i<(radius ? 16 : 1); i++) {
        const theta = i*Math.PI/8;
        const x = point.x+radius*Math.cos(theta), y = point.y+radius*Math.sin(theta);
        if (!inside(x,y) || overlaps(x,y)) continue;
        const coversPoint = points.some(p => p !== point && Math.hypot(x-p.x,y-p.y)<19);
        if (!coversPoint) {choice = {x,y}; break;}
      }
      if (choice) break;
    }
    if (!choice) {
      const cells = [];
      for (let y=24; y<=height-23; y+=gap) {
        for (let x=24; x<=width-23; x+=gap) {
          if (!overlaps(x,y)) cells.push({x,y});
        }
      }
      const distance = p => Math.hypot(point.x-p.x,point.y-p.y);
      choice = cells.sort((a,b) => distance(a)-distance(b))[0] || {x:point.x,y:point.y};
    }
    placed.push(choice);
    point.dx = choice.x-point.x;
    point.dy = choice.y-point.y;
  }
}

function createGuideMinimap(route, stops, options) {
  const controller = new AbortController();
  const {signal} = controller;
  const markers = route.querySelector('.vb-markers');
  markers.replaceChildren();
  const map = route.querySelector('.vb-map');
  const canvas = route.querySelector('.vb-route-line');
  const raster = route.querySelector('.vb-map-tiles');
  raster.hidden = options.fixedMap;
  const paintRaster = options.fixedMap ? null : createGuideRaster(raster,options.sources,signal);
  const photo = route.querySelector('.vb-photo');
  const emptyPhoto = route.querySelector('.vb-photo-empty');
  const title = route.querySelector('.vb-place');
  const cue = route.querySelector('.vb-cue');
  const count = route.querySelector('.vb-count');
  const open = route.querySelector('.vb-open');
  const previous = route.querySelector('.vb-prev');
  const next = route.querySelector('.vb-next');
  const announcement = route.querySelector('.vb-announcement');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const still = new URLSearchParams(location.search).has('still');
  const context = canvas.getContext('2d');
  const offsets = [[5,10],[-33,12],[32,5],[-31,-11],[26,-4],[1,-10]];
  const viceBeach = {left:559,top:475,width:35,height:30};
  let index = -1;
  let drawnIndex = 0;
  let routeFrame = 0;
  let photoAnimation;
  let frameWidth = 0;
  let frameHeight = 0;
  let renderToken = 0;
  const photos = new Map();
  previous.parentElement.hidden = stops.length < 2;

  function motionEnabled() {
    return !still && !reduce.matches;
  }

  function loadPhoto(src) {
    if (!src) return Promise.resolve(null);
    if (!photos.has(src)) {
      const preload = new Image();
      preload.src = src;
      photos.set(src, preload.decode().then(() => preload, () => null));
    }
    return photos.get(src);
  }

  const points = stops.map((stop, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vb-pin';
    button.title = stop.name;
    const label = options.catalog ? 'Punto ' : 'Parada ';
    button.setAttribute('aria-label',label + (i + 1) + ': ' + stop.name);
    const digit = document.createElement('span');
    digit.textContent = i + 1;
    button.append(digit);
    button.onclick = () => select(i);
    markers.append(button);
    return {u:stop.u,v:stop.v,x:0,y:0,dx:0,dy:0,button};
  });

  function paint(progress) {
    if (!context || !frameWidth || !frameHeight) return;
    context.clearRect(0,0,frameWidth,frameHeight);
    const path = points;
    const trace = (limit,color,width) => {
      context.beginPath();
      context.moveTo(path[0].x,path[0].y);
      for (let i=1; i<=Math.ceil(limit); i++) {
        const part = Math.min(1,limit - i + 1);
        const a = path[i-1], b = path[i];
        context.lineTo(a.x + (b.x-a.x)*part,a.y + (b.y-a.y)*part);
      }
      context.strokeStyle = color;
      context.lineWidth = width;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke();
    };
    if (options.itinerary) {
      trace(path.length-1,'#14121f',6);
      trace(path.length-1,'#e1a1c8',2);
      if (progress > .001) trace(progress,'#e8f977',2.8);
    }
    points.forEach((point,i) => {
      const {x,y} = path[i];
      context.beginPath();
      context.moveTo(x,y);
      context.lineTo(x+point.dx,y+point.dy);
      context.strokeStyle = i === index ? '#e8f977' : '#f1a8cfb0';
      context.lineWidth = 1;
      context.stroke();
      context.beginPath();
      context.arc(x,y,i === index ? 3.1 : 2.4,0,Math.PI*2);
      context.fillStyle = i === index ? '#e8f977' : '#f3b3d6';
      context.fill();
    });
  }

  function animateLine(to) {
    cancelAnimationFrame(routeFrame);
    if (!options.itinerary || !motionEnabled()) {
      drawnIndex = to;
      paint(drawnIndex);
      return;
    }
    const from = drawnIndex;
    const started = performance.now();
    const update = now => {
      const t = Math.min(1,(now-started)/340);
      drawnIndex = from+(to-from)*(1-(1-t)**3);
      paint(drawnIndex);
      if (t<1) routeFrame = requestAnimationFrame(update);
    };
    routeFrame = requestAnimationFrame(update);
  }

  async function showPhoto(stop, token) {
    photoAnimation?.cancel();
    photo.hidden = true;
    emptyPhoto.hidden = true;
    const decoded = await loadPhoto(stop.src);
    if (token !== renderToken || signal.aborted) return;
    if (!decoded) {
      emptyPhoto.hidden = false;
      return;
    }
    photo.src = decoded.src;
    photo.alt = stop.alt;
    photo.style.setProperty('--photo-focal',stop.focal || '50% 50%');
    photo.hidden = false;
    if (motionEnabled()) {
      photoAnimation = photo.animate(
        [{opacity:.25,transform:'scale(1.025)'},{opacity:1,transform:'scale(1)'}],
        {duration:255,easing:'cubic-bezier(.2,.72,.26,1)'}
      );
    }
    for (const neighbor of [stops[index-1],stops[index+1]]) {
      if (neighbor) loadPhoto(neighbor.src);
    }
  }

  function select(selection, focus = false) {
    if (!Number.isInteger(selection) || selection < 0 || selection >= stops.length) return;
    if (focus) points[selection].button.focus({preventScroll:true});
    if (selection === index) return;
    const initial = index === -1;
    index = selection;
    const stop = stops[index];
    points.forEach(({button},i) => {
      button.setAttribute('aria-pressed',String(i===index));
      button.tabIndex = i === index ? 0 : -1;
    });
    const label = options.catalog ? 'Punto ' : 'Parada ';
    count.textContent = label + (index+1) + ' de ' + stops.length;
    options.onSelect?.(index);
    title.textContent = stop.name;
    cue.textContent = stop.cue;
    open.href = stop.href;
    open.setAttribute('aria-label','Abrir ' + stop.name + ' en el mapa');
    if (index === 0 && document.activeElement === previous) next.focus({preventScroll:true});
    if (index === stops.length-1 && document.activeElement === next) previous.focus({preventScroll:true});
    previous.disabled = index === 0;
    next.disabled = index === stops.length-1;
    if (!initial) announcement.textContent = count.textContent + '. ' + stop.name + '. ' + stop.cue;
    animateLine(index);
    showPhoto(stop, ++renderToken);
  }

  markers.addEventListener('keydown', event => {
    const key = event.key;
    if (!['ArrowRight','ArrowUp','ArrowLeft','ArrowDown','Home','End'].includes(key)) return;
    event.preventDefault();
    let target = index;
    if (key === 'Home') target = 0;
    else if (key === 'End') target = stops.length-1;
    else target += ['ArrowRight','ArrowUp'].includes(key) ? 1 : -1;
    select(target,true);
  },{signal});
  previous.onclick = () => select(index-1);
  next.onclick = () => select(index+1);
  const observer = new ResizeObserver(() => {
    const {width,height} = map.getBoundingClientRect();
    if (!width || !height || width === frameWidth && height === frameHeight) return;
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    frameWidth = width;
    frameHeight = height;
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    context?.setTransform(dpr,0,0,dpr,0,0);

    const bounds = options.fixedMap ? viceBeach : fitGuideMap(points,width,height);
    points.forEach((point,i) => {
      point.x = (point.u-bounds.left)/bounds.width*width;
      point.y = (point.v-bounds.top)/bounds.height*height;
      if (options.fixedMap) [point.dx,point.dy] = offsets[i];
    });
    if (!options.fixedMap) placeGuideButtons(points,width,height);
    for (const point of points) {
      point.button.style.setProperty('--pin-x',point.x+'px');
      point.button.style.setProperty('--pin-y',point.y+'px');
      point.button.style.setProperty('--pin-shift-x',point.dx+'px');
      point.button.style.setProperty('--pin-shift-y',point.dy+'px');
    }
    paintRaster?.(bounds,canvas.width,canvas.height);
    paint(drawnIndex);
  });
  observer.observe(map);
  reduce.addEventListener('change',() => {
    if (motionEnabled()) return;
    cancelAnimationFrame(routeFrame);
    photoAnimation?.cancel();
    drawnIndex = index;
    paint(drawnIndex);
  },{signal});
  route.hidden = false;
  select(options.initial ?? 0);

  return () => {
    controller.abort();
    observer.disconnect();
    cancelAnimationFrame(routeFrame);
    photoAnimation?.cancel();
    announcement.textContent = '';
  };
}
