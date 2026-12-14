function createViceBeachRoute(route, stops, options = {}) {
  const markers = route.querySelector('.vb-markers');
  const map = route.querySelector('.vb-map');
  const canvas = route.querySelector('.vb-route-line');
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
  const bounds = {left:559,top:475,width:35,height:30};
  let index = -1;
  let drawnIndex = 0;
  let routeFrame = 0;
  let photoAnimation;
  let frameWidth = 0;
  let frameHeight = 0;
  let renderToken = 0;
  const photos = new Map();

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
    const x = (stop.u - bounds.left) / bounds.width;
    const y = (stop.v - bounds.top) / bounds.height;
    const [dx,dy] = offsets[i];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vb-pin';
    button.title = stop.name;
    button.setAttribute('aria-label', 'Parada ' + (i + 1) + ': ' + stop.name);
    button.style.setProperty('--pin-x', (x * 100) + '%');
    button.style.setProperty('--pin-y', (y * 100) + '%');
    button.style.setProperty('--pin-shift-x', dx + 'px');
    button.style.setProperty('--pin-shift-y', dy + 'px');
    const digit = document.createElement('span');
    digit.textContent = i + 1;
    button.append(digit);
    button.onclick = () => select(i);
    markers.append(button);
    return {x,y,dx,dy,button};
  });

  function paint(progress) {
    if (!context || !frameWidth || !frameHeight) return;
    context.clearRect(0,0,frameWidth,frameHeight);
    const path = points.map(point => ({x:point.x * frameWidth,y:point.y * frameHeight}));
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
    trace(path.length-1,'#14121f',6);
    trace(path.length-1,'#e1a1c8',2);
    if (progress > .001) trace(progress,'#e8f977',2.8);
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
    if (!motionEnabled()) {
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
    if (token !== renderToken) return;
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
    count.textContent = 'Parada ' + (index+1) + ' de ' + stops.length;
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
  });
  previous.onclick = () => select(index-1);
  next.onclick = () => select(index+1);
  const observer = new ResizeObserver(() => {
    const {width,height} = map.getBoundingClientRect();
    const dpr = Math.min(2,window.devicePixelRatio || 1);
    frameWidth = width;
    frameHeight = height;
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    context?.setTransform(dpr,0,0,dpr,0,0);
    paint(drawnIndex);
  });
  observer.observe(map);
  reduce.addEventListener('change',() => {
    if (motionEnabled()) return;
    cancelAnimationFrame(routeFrame);
    photoAnimation?.cancel();
    drawnIndex = index;
    paint(drawnIndex);
  });
  route.hidden = false;
  select(options.initial ?? 0);
}
