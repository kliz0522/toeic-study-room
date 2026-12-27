// 2027 新年主題，資料由本機示範題庫提供。
const svg=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" fill="none">${body}</svg>`;
export function themeModeIcon(theme){
 const drawing=theme==='dark'
  ?'<path class="theme-sun" d="M10 25a10 10 0 0 1 20 0" fill="#edc779" stroke="#bf9346"/><g stroke="#ccaa66" stroke-width="2" stroke-linecap="round"><path d="M20 7v4M7 13l3 3m20 0 3-3M4 24h3m26 0h3"/></g><path d="M5 27h30M9 32h22" stroke="#8ca3cb" stroke-width="2.4" stroke-linecap="round"/><path d="m16 19 4-4 4 4m-4-4v10" stroke="#fff6d5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
  :'<g class="theme-burst" stroke="#aa81ce" stroke-width="2.2" stroke-linecap="round"><path d="M19 5v6m0 13v6M6 18h6m14 0h6M9 8l5 5m10 10 5 5M9 28l5-5m10-10 5-5"/></g><circle cx="19" cy="18" r="4" fill="#e5b85f"/><path d="m19 29-5 8m11-10 4 9" stroke="#84b5c1" stroke-width="1.7" stroke-linecap="round"/><path class="theme-spark" d="m33 3 1.4 3.6L38 8l-3.6 1.4L33 13l-1.4-3.6L28 8l3.6-1.4Z" fill="#d5ad60"/>';
 return `<svg class="theme-mode-icon" viewBox="0 0 40 40" fill="none" aria-hidden="true" focusable="false">${drawing}</svg>`;
}
const rays=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return `<path d="M${80+Math.cos(a)*22} ${80+Math.sin(a)*22}l${Math.cos(a)*39} ${Math.sin(a)*39}"/>`;}).join('');
export const newYearArt={
 firework:svg(`<g stroke="#d5a550" stroke-width="6" stroke-linecap="round">${rays}</g><circle cx="80" cy="80" r="11" fill="#a996e4"/><g fill="#76b8c2"><circle cx="24" cy="23" r="5"/><circle cx="131" cy="33" r="4"/><circle cx="132" cy="134" r="6"/></g>`),
 star:svg('<path d="m80 17 17 38 42 6-31 30 8 43-36-21-37 21 8-43-31-30 43-6Z" fill="#e8c578"/><path d="m79 33 11 30 32 5-26 22 5 29-22-14Z" fill="#f5dda2"/>'),
 clock:svg('<circle cx="80" cy="82" r="57" fill="#c3b3e9"/><circle cx="80" cy="82" r="45" fill="#fff2d7" stroke="#d0aa61" stroke-width="5"/><path d="M80 49v32l23-20" stroke="#62799c" stroke-width="7" stroke-linecap="round"/><path d="m26 21-9 17m118-17 9 17" stroke="#d0aa61" stroke-width="5" stroke-linecap="round"/><circle cx="80" cy="82" r="5" fill="#c99948"/>'),
 confetti:svg('<path d="m32 98 40-46 33 34-48 39Z" fill="#a99ada"/><path d="m37 94 49 8m-33-27 42 8" stroke="#e5bd70" stroke-width="7"/><path d="M90 50c-4-24 24-29 21-48m-4 65c27 4 37-20 42-10M62 35 52 19" stroke="#78b3bd" stroke-width="6" stroke-linecap="round"/><path d="m126 102 8 17m-10 10 17 3M24 48l-9-12" stroke="#d7a862" stroke-width="7" stroke-linecap="round"/>'),
 balloon:svg('<ellipse cx="76" cy="61" rx="42" ry="51" fill="#b7a0df"/><path d="M56 27c-12 5-15 14-15 25" stroke="#e7d9fa" stroke-width="7" stroke-linecap="round"/><path d="m76 111-8 13h17z" fill="#9b85c8"/><path d="M77 125c19 18-17 17 1 32" stroke="#d6ad61" stroke-width="3"/>'),
 sparkler:svg('<path d="m45 145 47-77" stroke="#67929e" stroke-width="7"/><g stroke="#e7b962" stroke-width="5" stroke-linecap="round"><path d="m91 42-5-29m20 37 23-15m-16 30 31 7m-42 10 10 24m-36-43-26-8m28-8L59 29"/></g><path d="m92 43 6 15 16 2-12 11 3 16-14-9-14 7 4-15-11-12 16-1Z" fill="#e5c580"/>'),
 tower:svg('<path d="M76 7h8v24h-8zM67 33h26v17H67zM58 53h44l-5 15H63zm-4 20h52l-5 16H59zm-4 21h60l-6 17H56zm-4 22h68l-6 17H52zm10 22h48v17H56z" fill="#72a5b4"/><path d="M68 58h24M64 79h32M60 101h40M56 123h48" stroke="#e5bf79" stroke-width="4"/>'),
 ticket:svg('<path d="M24 40h112v28a13 13 0 0 0 0 26v27H24V94a13 13 0 0 0 0-26Z" fill="#d9bb78"/><path d="M106 43v75" stroke="#fff2d7" stroke-width="4" stroke-dasharray="5 6"/><path d="m65 54 7 16 18 3-13 12 3 18-15-9-16 9 4-18-14-12 19-3Z" fill="#8298c5"/>')
};
let greeting,openDialog,closeDialog;
export function openNewYearGreeting(origin){
 if(!greeting){
  greeting=document.createElement('dialog');greeting.className='study-dialog newyear-greeting';greeting.dataset.popupStyle='fade';greeting.setAttribute('aria-labelledby','newyear-title');
  greeting.innerHTML=`<div class="dialog-top"><span class="newyear-kicker">A NEW YEAR. A NEW CHAPTER.</span><form method="dialog"><button class="icon-button" aria-label="關閉新年祝福">×</button></form></div><img class="newyear-greeting-art" src="./tower.svg" alt="卡通2027、台北101與金色煙火" width="1536" height="1024"><p class="newyear-kicker">HELLO, 2027</p><h2 id="newyear-title">祝你 2027 新年快樂！</h2><p>願每一次小小進步，<br>都成為照亮新一年的煙火。</p><p class="newyear-wish">把勇氣留給新的挑戰，把期待寫進每一天。<br>新的一年，一起學習、發光，走向更好的自己。</p><form method="dialog"><button class="primary">帶著祝福，迎向 2027</button></form>`;
  document.body.append(greeting);
  const close=()=>closeDialog?void closeDialog(greeting):greeting.close();
  greeting.addEventListener('submit',e=>{e.preventDefault();close();});
  greeting.addEventListener('click',e=>{if(e.target!==greeting)return;const r=greeting.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();});
 }
 if(!greeting.open){if(openDialog)openDialog(greeting,origin);else greeting.showModal();}return greeting;
}
function pattern(seed){
 let value=seed;const random=()=>((value=Math.imul(value,1664525)+1013904223>>>0)/4294967296);
 const art=Object.values(newYearArt),defs=art.map((v,i)=>`<g id="n${i}">${v.replace(/^.*?<svg[^>]*>/,'').replace('</svg>','')}</g>`).join('');
 const motifs=Array.from({length:16},(_,i)=>`<use href="#n${Math.floor(random()*art.length)}" transform="translate(${i%4*176+random()*46} ${Math.floor(i/4)*185+random()*55}) rotate(${random()*40-20} 25 25) scale(.34)"/>`).join('');
 return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="760" height="800"><defs>${defs}</defs><g opacity=".12">${motifs}</g></svg>`)}")`;
}
export function installNewYear(options={}){
 const root=document.documentElement;if(root.dataset.newyearInstalled)return;root.dataset.newyear='2027';root.dataset.newyearInstalled='';
 openDialog=options.openDialog;closeDialog=options.closeDialog;
 for(const [name,art]of Object.entries(newYearArt))root.style.setProperty(`--newyear-${name}`,`url("data:image/svg+xml,${encodeURIComponent(art)}")`);
 for(const [legacy,name]of Object.entries({tree:'tower',bell:'firework',gift:'clock',holly:'confetti'}))root.style.setProperty(`--christmas-${legacy}`,`url("data:image/svg+xml,${encodeURIComponent(newYearArt[name])}")`);
 const prints=Array.from({length:16},(_,i)=>pattern(2027+i*137));root.style.setProperty('--christmas-pattern',prints[0]);
 const scene=document.createElement('div');scene.className='newyear-skyline';scene.setAttribute('aria-hidden','true');scene.inert=true;document.body.prepend(scene);
 const canvas=document.createElement('canvas');canvas.className='newyear-fireworks';canvas.setAttribute('aria-hidden','true');canvas.inert=true;document.body.prepend(canvas);installFireworks(canvas);
 installLiquidGlass();
 document.querySelector('.brand')?.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();openNewYearGreeting(event.currentTarget);},true);
 const decorate=()=>{
  for(const dialog of document.querySelectorAll('dialog:not([data-festive-frame])')){dialog.dataset.festiveFrame='';const content=document.createElement('div');content.className='christmas-dialog-content';content.append(...dialog.childNodes);dialog.append(content);}
  for(const card of document.querySelectorAll('.hero:not([data-seasonal-print]),.mode:not([data-seasonal-print]),.ranking-panel:not([data-seasonal-print]),.reading>.panel:not([data-seasonal-print]),.quiz>.panel:not([data-seasonal-print]),.example-card:not([data-seasonal-print])')){
   const text=card.closest('.quiz')?'quiz-panel':card.querySelector('h1,h2,h3,strong')?.textContent??card.className;
   const hash=[...text].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,17);
   card.dataset.seasonalPrint='';card.style.setProperty('--card-pattern',prints[hash%prints.length]);card.style.backgroundPosition=`${-(hash%160)}px ${-(hash%180)}px`;
  }
 };
 decorate();let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;decorate();});}).observe(document.body,{childList:true,subtree:true});
}
function installFireworks(canvas){
 const context=canvas.getContext('2d',{alpha:true});if(!context)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),android=document.documentElement.hasAttribute('data-android');
 const cap=260,colors=['#ffda80','#c8a4ff','#7ce9ec','#ffb0d5','#fff0bd'];
 let width=0,height=0,particles=[],last=0,next=0,frame=0,running=false;
 function resize(){
  const dpr=Math.min(devicePixelRatio||1,android?1:1.5);
  width=innerWidth;height=innerHeight;
  const w=Math.round(width*dpr),h=Math.round(height*dpr);
  if(canvas.width===w&&canvas.height===h)return;
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  context.setTransform(dpr,0,0,dpr,0,0);
 }
 function burst(now){
  const x=width*(.08+Math.random()*.84),y=height*(.07+Math.random()*.58),color=colors[Math.floor(Math.random()*colors.length)],count=34;
  if(particles.length+count>cap)return;
  particles.push({rocket:true,x:width*(Math.random()<.7?.82:.18),y:height*.95,tx:x,ty:y,start:now,life:480+Math.random()*220,color});
 }
 function explode(rocket,now){const count=34,secondary=colors[Math.floor(Math.random()*colors.length)];for(let i=0;i<count&&particles.length<cap;i++){const angle=i/count*Math.PI*2,speed=(i%3===0?.58:1)*(85+Math.random()*100);particles.push({x:rocket.tx,y:rocket.ty,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,start:now,life:1850+Math.random()*900,color:i%3===0?secondary:rocket.color});}}
 function tick(now){
  if(!running)return;frame=requestAnimationFrame(tick);if(now-last<33)return;last=now;
  context.clearRect(0,0,width,height);
  if(now>next){burst(now);if(Math.random()<.12)burst(now+110);next=now+(560+Math.random()*120)/.7;}
  const active=[];
  for(const p of particles){const age=now-p.start;if(age<0){active.push(p);continue;}if(age>p.life){if(p.rocket)explode(p,now);continue;}const t=age/1000;
   context.strokeStyle=p.color;context.fillStyle=p.color;
   if(p.rocket){const k=age/p.life,x=p.x+(p.tx-p.x)*k,y=p.y+(p.ty-p.y)*k;context.globalAlpha=1;context.lineWidth=2.4;context.beginPath();context.moveTo(x-4,y+38);context.lineTo(x,y);context.stroke();}
   else{context.globalAlpha=Math.pow(1-age/p.life,.65);const drag=(1-Math.exp(-.5*t))/.5,x=p.x+p.vx*drag,y=p.y+p.vy*drag+24*t*t;context.lineWidth=2.1;context.beginPath();context.moveTo(x-p.vx*.1,y-p.vy*.1-3);context.lineTo(x,y);context.stroke();context.fillRect(x-1.2,y-1.2,2.4,2.4);}
   active.push(p);
  }
  particles=active;context.globalAlpha=1;
 }
 function sync(){const on=!document.hidden&&!reduced.matches;if(on&&!running){running=true;last=0;next=performance.now()+350;frame=requestAnimationFrame(tick);}else if(!on&&running){running=false;cancelAnimationFrame(frame);context.clearRect(0,0,width,height);particles=[];}}
 // Android 鍵盤會連續送出尺寸變更，等高度穩定後才重新配置整張畫布。
 let resizeTimer;
 resize();addEventListener('resize',()=>{
  if(!android||width!==innerWidth){clearTimeout(resizeTimer);resize();return;}
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(resize,120);
 },{passive:true});document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);
 sync();
}

// 兩條顯示路徑共用同一片凸透鏡。從圓弧沿法線向內取樣，越靠邊緣放大越多。
// 切向位移使橫向筆畫也隨著曲面彎曲。中央保持平緩，前方的圖示不參與折射。
// 只微調取樣位移，鏡片輪廓及跟手速度維持原樣。
const dockRefraction = 0.97;
const lensScale = 24;
// 將拖曳鏡片的受力軸轉向上下。中央放大，上下緣壓縮，抵達邊界時接回原圖。
// y 的取樣位置隨 y 嚴格遞增，避免同一行字在上下緣重複出現。
const verticalPower = .38 * dockRefraction;
const lateralPower = .143 * dockRefraction;
function traceFullDock(w, h, visit) {
  const radius = h / 2, side = Math.max(0, w / 2 - radius);
  for (let y = 0, i = 0; y < h; y++) {
    const dy = y + .5 - radius;
    for (let x = 0; x < w; x++, i++) {
      const u = x + .5 - w / 2;
      const dx = u - Math.max(-side, Math.min(side, u));
      const r2 = (dx * dx + dy * dy) / (radius * radius);
      const weight = Math.max(0, 1 - r2 * r2);
      const across = dx + (u - dx) * radius / w;
      visit(i, x, y, -across * lateralPower * weight, -dy * verticalPower * weight);
    }
  }
}

function makeDockLens(dock) {
  const svg = document.querySelector('.glass-filters');
  if (!svg || !window.ResizeObserver || !CSS.supports('backdrop-filter', 'url("#ny-lens")')) return;
  const map = document.createElement('canvas');
  const context = map.getContext('2d');
  if (!context) return;

  const create = (name, attributes) => {
    const node = document.createElementNS(svg.namespaceURI, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  };
  const lens = create('filter', {
    id: 'ny-lens', x: 0, y: 0, filterUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB'
  });
  const image = create('feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'normal' });
  lens.append(image, create('feDisplacementMap', {
    in: 'SourceGraphic', in2: 'normal', scale: lensScale, xChannelSelector: 'R', yChannelSelector: 'G'
  }));
  svg.append(lens);
  // 只在尺寸改變時重算。捲動時由瀏覽器合成當下的背景，不截圖、不複製頁面。
  new ResizeObserver(() => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    const width = dock.clientWidth, height = dock.clientHeight;
    const w = Math.round(width * ratio), h = Math.round(height * ratio);
    if (!w || !h || (map.width === w && map.height === h)) return;
    // 明確對齊 Dock 內框。Chrome 使用百分比時可能把位移圖縮到局部，讓下緣重複顯示背景。
    for (const node of [lens, image]) {
      node.setAttribute('width', width);
      node.setAttribute('height', height);
    }
    map.width = w;
    map.height = h;
    const pixels = context.createImageData(w, h);
    traceFullDock(w, h, (i, x, y, dx, dy) => {
      pixels.data[i * 4] = 127.5 + dx * 255 / (ratio * lensScale);
      pixels.data[i * 4 + 1] = 127.5 + dy * 255 / (ratio * lensScale);
      pixels.data[i * 4 + 3] = 255;
    });
    context.putImageData(pixels, 0, 0);
    image.setAttribute('href', map.toDataURL());
    dock.dataset.lens = '';
  }).observe(dock);
  return true;
}

function installLiquidGlass() {
  const dock = document.querySelector('#practice-nav');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const opaque = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more)');
  const core = document.createElement('span');
  core.className = 'ny-dock-core';
  core.setAttribute('aria-hidden', 'true');
  dock.prepend(core);
  // WebKit 即使接受網址語法也可能不套用背景位移，改由畫布呈現同一曲面。
  const webkit = CSS.supports('-webkit-touch-callout', 'none') || /^Apple/.test(navigator.vendor);
  const nativeLens = !webkit && makeDockLens(dock);
  if (!nativeLens) installMobileLens(dock, opaque);
  installDragLens(dock, calm, opaque);

  // 不接管手勢，原有的滑動、選答、鍵盤操作與返回動作照常處理。
  const options = { capture: true, passive: true };
  let press, requested = 0;
  const shine = () => {
    requested = 0;
    if (!press) return;
    const { target, x, y, rect } = press;
    target.style.setProperty('--ny-x', Math.max(0, Math.min(x - rect.left, rect.width)) + 'px');
    target.style.setProperty('--ny-y', Math.max(0, Math.min(y - rect.top, rect.height)) + 'px');
  };
  const release = event => {
    if (!press || (event.pointerId != null && event.pointerId !== press.id)) return;
    press.target.removeAttribute('data-ny-pressed');
    press = null;
    cancelAnimationFrame(requested);
    requested = 0;
  };
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || calm.matches || opaque.matches) return;
    if (dock.contains(event.target)) return;
    const target = event.target.closest('button:enabled, .season-picker a, summary, input, textarea');
    if (!target || target.closest('[inert]')) return;
    release(event);
    press = { target, rect: target.getBoundingClientRect(), id: event.pointerId, x: event.clientX, y: event.clientY };
    shine();
    target.dataset.nyPressed = '';
  }, options);
  document.addEventListener('pointermove', event => {
    if (press?.id !== event.pointerId) return;
    press.x = event.clientX;
    press.y = event.clientY;
    if (!requested) requested = requestAnimationFrame(shine);
  }, options);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'pagehide']) {
    window.addEventListener(type, release, { passive: true });
  }


}

// 兩片小透鏡共用著色器設定。以連續座標混合四個相鄰像素，避免圓角放大後出現階梯。
function glassRenderer(canvas, fragment) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true,
    antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  const attach = (type, code) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  };
  attach(gl.VERTEX_SHADER, `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      uv = vec2(.5) + point * vec2(.5, -.5);
      gl_Position = vec4(point, 0., 1.);
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D tex;
    uniform vec2 size;
    ${fragment}`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const point = gl.getAttribLocation(program, 'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
  const uniform = key => gl.getUniformLocation(program, key);
  const size = uniform('size');
  let w, h;
  return {
    gl, uniform,
    upload(source, width, height) {
      if (source.width !== w || source.height !== h) {
        w = source.width;
        h = source.height;
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
      }
      gl.uniform2f(size, width, height);
    },
    draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
}

// 外框、色散與底下的圖案使用同一個膠囊輪廓。鏡片尺寸以 Dock 放大前的座標傳入。
const capsule = `
  vec2 capsuleDelta(vec2 p, float halfWidth, float radius) {
    float side = max(0., halfWidth - radius);
    return vec2(p.x - clamp(p.x, -side, side), p.y);
  }`;

const movingLens = `
  ${capsule}
  uniform vec4 lens;
  uniform vec3 ink, accent;
  void main() {
    vec2 p = uv * size - vec2(lens.x, size.y * .5);
    float strength = lens.w;
    vec2 radial = capsuleDelta(p, lens.y, lens.z);
    float d = length(radial), depth = lens.z - d;
    float plain = texture2D(tex, uv).a;
    if (depth < -5.) {
      gl_FragColor = vec4(ink * plain, plain);
      return;
    }
    float cover = smoothstep(.6, 1.65, depth);
    float edge = smoothstep(.48, 1., d / lens.z);
    vec2 n = radial / max(.01, d);
    // 橫跨兩個分頁時，兩端各帶入相鄰圖示的筆畫，避免鏡片中間只剩空白。
    vec2 ray = p * .143 + n * edge * edge * 6.;
    ray.x -= n.x * smoothstep(.21, .98, d / lens.z) * 18.;
    vec2 at = uv - ray * strength * ${dockRefraction} / size;
    vec2 spread = n * edge * strength * .86 / size;
    vec3 alpha = vec3(texture2D(tex, at + spread).a, texture2D(tex, at).a, texture2D(tex, at - spread).a);
    vec3 color = mix(ink * plain, accent * alpha, cover);
    float a = mix(plain, max(max(alpha.r, alpha.g), alpha.b), cover);
    // 反光疊在折射像素的最外側，鏡片外的圖示維持原筆畫。
    float shadow = .19 * (1. - smoothstep(.0, 5., abs(depth))) * strength;
    float film = cover * mix(.22, .075 + .13 * edge, strength);
    float base = film + shadow * (1. - film);
    vec3 light = vec3(.94, .97, 1.);
    color += (1. - a) * (light * film + vec3(.08,.10,.18) * shadow * (1. - film));
    a += (1. - a) * base;
    float rim = (1. - smoothstep(.17, .92, abs(depth - .58))) * (.50 + .28 * abs(n.y));
    float bevel = .25 * (1. - smoothstep(.35, 3.3, abs(depth - 1.6))) * strength;
    vec3 glint = mix(vec3(.51,.86,1.), vec3(1.,.78,.92), n.x * .5 + .5);
    glint = mix(glint, light, abs(n.y));
    float shine = rim + bevel * (1. - rim);
    gl_FragColor = vec4(mix(color, glint, shine), a + (1. - a) * shine);
  }`;

function installDragLens(dock, calm, opaque) {
  const highlight = dock.querySelector('.dock-highlight');
  const buttons = [...dock.querySelectorAll('button[data-nav]')];
  if (!highlight || !buttons.length || !window.ResizeObserver || !window.Path2D) return;
  const overlay = document.createElement('canvas');
  overlay.className = 'ny-drag-lens';
  overlay.setAttribute('aria-hidden', 'true');
  const stencil = document.createElement('canvas');
  const pen = stencil.getContext('2d');
  if (!pen) return;
  const paths = buttons.map(button => new Path2D(button.querySelector('path').getAttribute('d')));
  const android = document.documentElement.hasAttribute('data-android');
  const margin = 12;
  let renderer, uniforms, width, height, step, inset, slot, previous, frame = 0;
  let stretch = 0, strength = 0, active = false, ready = false, unsupported = false;
  const selected = () => Number(dock.style.getPropertyValue('--nav-slot')) || 0;
  const pressed = () => dock.classList.contains('is-pressing');
  const disabled = () => dock.hidden || document.hidden || calm.matches || opaque.matches || unsupported;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    active = false;
    stretch = strength = 0;
    dock.removeAttribute('data-drag-glass');
  }
  function prepare() {
    if (disabled() || !dock.clientWidth) return;
    if (!renderer) {
      renderer = glassRenderer(overlay, movingLens);
      if (!renderer) { unsupported = true; return; }
      uniforms = Object.fromEntries(['lens','ink','accent'].map(key => [key, renderer.uniform(key)]));
      dock.append(overlay);
      overlay.addEventListener('webglcontextlost', () => { unsupported = true; stop(); }, {once:true});
    }
    width = dock.clientWidth;
    height = dock.clientHeight;
    const style = getComputedStyle(dock);
    inset = parseFloat(style.paddingLeft);
    step = (width - inset * 2) / buttons.length;
    const scale = Math.min(android ? 2 : 3, Math.max(2, devicePixelRatio || 1));
    const wide = width + margin * 2;
    const padded = height + 32;
    stencil.width = Math.round(wide * scale);
    stencil.height = Math.round(padded * scale);
    pen.setTransform(stencil.width / wide, 0, 0, stencil.height / padded, 0, 0);
    pen.translate(margin, 0);
    pen.strokeStyle = pen.fillStyle = 'white';
    pen.lineJoin = pen.lineCap = 'round';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const icon = buttons[0].querySelector('svg');
    const label = buttons[0].querySelector('span');
    const iconStyle = getComputedStyle(icon), font = getComputedStyle(label);
    const iconSize = parseFloat(iconStyle.width);
    const row = parseFloat(getComputedStyle(buttons[0]).rowGap) || 0;
    const top = (padded - iconSize - row - label.offsetHeight) / 2;
    pen.font = font.fontWeight + ' ' + font.fontSize + ' ' + font.fontFamily;
    pen.lineWidth = parseFloat(iconStyle.strokeWidth) || 1.8;
    for (const [i, button] of buttons.entries()) {
      const cx = inset + (i + .5) * step;
      pen.save();
      pen.translate(cx - iconSize / 2, top);
      pen.scale(iconSize / 24, iconSize / 24);
      pen.stroke(paths[i]);
      pen.restore();
      pen.fillText(button.querySelector('span').textContent, cx, top + iconSize + row + label.offsetHeight / 2);
    }
    renderer.upload(stencil, wide, padded);
    for (const name of ['ink', 'accent']) {
      pen.fillStyle = style.getPropertyValue('--' + name).trim();
      const rgb = parseInt(pen.fillStyle.slice(1), 16);
      renderer.gl.uniform3f(uniforms[name], (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255);
    }
    // 在按下之前就完成第一次繪製，避免 Chrome 在手勢的第一幀編譯繪圖管線。
    if (!active) {
      renderer.gl.uniform4f(uniforms.lens, margin + inset + (selected() + .5) * step, 41, 26.5, 0);
      renderer.draw();
    }
    ready = true;
    follow();
  }
  // 跟手時隨速度橫向拉長，停下後回圓。放開後只對齊實際選中的欄位。
  function tick(now) {
    frame = 0;
    if (disabled()) { stop(); return; }
    const dt = Math.min(40, Math.max(1, now - previous));
    previous = now;
    const down = pressed();
    const target = down ? Number(dock.style.getPropertyValue('--dock-drag-slot')) : selected();
    const delta = target - slot;
    const moving = dock.classList.contains('is-dragging');
    const speed = moving ? Math.min(1, Math.abs(delta) * 3.4) : 0;
    slot += delta * (1 - Math.exp(-dt / (moving ? 12 : 44)));
    stretch += (speed - stretch) * (1 - Math.exp(-dt / 52));
    strength += ((down ? 1 : 0) - strength) * (1 - Math.exp(-dt / (down ? 62 : 53)));
    if (!down && strength < .018 && Math.abs(delta) < .004) { stop(); return; }
    // 影片中按住後整欄放大 3.5%，鏡片約由 82 × 53 變為 103 × 72。
    const rest = Math.min(41, step / 2);
    const halfWidth = rest + strength * (Math.min(49.75, rest * 1.215) - rest + stretch * 1.25);
    const radius = 26.5 + strength * (8.3 - stretch * .7);
    const center = inset + (slot + .5) * step;
    renderer.gl.uniform4f(uniforms.lens, margin + center, halfWidth, radius, strength);
    renderer.draw();
    if (!down || strength < .999 || stretch > .004 || Math.abs(delta) > .001) frame = requestAnimationFrame(tick);
  }
  function follow() {
    if (disabled()) { if (active) stop(); return; }
    if (!active) {
      if (!pressed() || !ready) return;
      active = true;
      slot = selected();
      previous = performance.now() - 12;
      dock.setAttribute('data-drag-glass', '');
    }
    if (!frame) frame = requestAnimationFrame(tick);
  }
  // 手勢辨識和換頁仍沿用原有 Dock；靜止和在背景時完全停止重繪。
  new MutationObserver(follow).observe(dock, {attributes:true, attributeFilter:['class','hidden','style']});
  new ResizeObserver(prepare).observe(dock);
  new MutationObserver(prepare).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  for (const query of [calm, opaque]) query.addEventListener('change', () => { stop(); prepare(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else prepare(); });
}

// 對應 traceFullDock 的曲面。手機直接在顯示晶片上取樣，捲動時不用來回複製像素。
const backgroundLens = `
  ${capsule}
  uniform vec4 buttonBox, pigment;
  void main() {
    float r = size.y * .5;
    float span = size.x * .5 - r;
    vec2 p = (uv - .5) * size;
    vec2 q = vec2(p.x - clamp(p.x, -span, span), p.y);
    float r2 = dot(q,q) / (r*r);
    float weight = max(0., 1. - r2*r2);
    float across = q.x + (p.x - q.x) * r / size.x;
    vec2 at = uv * size - vec2(across * ${lateralPower}, p.y * ${verticalPower}) * weight;
    vec4 pixel = texture2D(tex, at / size);
    // 放大後仍以按鈕的實際圓弧計算輪廓，避免把點陣邊線一併拉成階梯。
    if (pigment.a > 0.) {
      vec2 q = abs(at - buttonBox.xy) - buttonBox.zw + pigment.a;
      float distanceToEdge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - pigment.a;
      float coverage = 1. - smoothstep(-.49, .49, distanceToEdge);
      pixel += vec4(pigment.rgb, 1.) * coverage * (1. - pixel.a);
    }
    gl_FragColor = pixel;
  }`;

// 無法使用 WebGL 時仍保留次像素精度，座標與混色權重只在尺寸改變時計算。
function softwareLens(canvas) {
  const context = canvas.getContext('2d');
  if (!context) return null;
  let indices, weights, pixels;
  return (source, w, h) => {
    if (!indices || w !== canvas.width || h !== canvas.height) {
      canvas.width = w;
      canvas.height = h;
      indices = new Uint32Array(w * h);
      weights = new Uint8Array(w * h * 2);
      pixels = context.createImageData(w, h);
      traceFullDock(w, h, (i, x, y, dx, dy) => {
        const sx = Math.min(w - 1, Math.max(0, x + dx));
        const sy = Math.min(h - 1, Math.max(0, y + dy));
        const ix = Math.min(sx | 0, w - 2), iy = Math.min(sy | 0, h - 2);
        indices[i] = (iy * w + ix) * 4;
        weights[2 * i] = Math.round((sx - ix) * 128);
        weights[2 * i + 1] = Math.round((sy - iy) * 128);
      });
    }
    const src = source.getImageData(0, 0, w, h).data, dst = pixels.data;
    const stride = w * 4;
    for (let i = 0; i < indices.length; i++) {
      const a = indices[i], b = a + stride, x = weights[i * 2], y = weights[i * 2 + 1];
      if (!x && !y) {
        for (let c = 0; c < 4; c++) dst[4 * i + c] = src[a + c];
        continue;
      }
      // 先乘上透明度，避免按鈕外緣混入透明黑。
      const tl = (128 - x) * (128 - y) * src[a + 3], tr = x * (128 - y) * src[a + 7];
      const bl = (128 - x) * y * src[b + 3], br = x * y * src[b + 7];
      const alpha = tl + tr + bl + br;
      dst[4 * i + 3] = alpha / 16384;
      if (!alpha) continue;
      for (let c = 0; c < 3; c++) {
        dst[4 * i + c] = (tl * src[a+c] + tr * src[a+c+4] + bl * src[b+c] + br * src[b+c+4]) / alpha;
      }
    }
    context.putImageData(pixels, 0, 0);
  };
}

// 手機只重建 Dock 正下方的圖文，重用繪圖緩衝區。
function installMobileLens(dock, opaque) {
  if (!document.elementsFromPoint) return;
  const android = document.documentElement.hasAttribute('data-android');
  let edge = document.createElement('canvas');
  const sample = document.createElement('canvas');
  let gpu = glassRenderer(edge, backgroundLens), software;
  const buttonBox = gpu?.uniform('buttonBox'), pigment = gpu?.uniform('pigment');

  const source = sample.getContext('2d', { willReadFrequently: !gpu });
  if (!source) return;
  edge.className = 'ny-edge';
  edge.setAttribute('aria-hidden', 'true');
  dock.prepend(edge);
  const screen = document.querySelector('#screen');
  const sampleColumns = [.1, .3, .5, .7, .9];
  const range = document.createRange(), wraps = new WeakMap(), artwork = new Map(), tiles = new WeakMap();
  let pending = 0, includeImages = true;

  function useSoftware() {
    const replacement = edge.cloneNode(false);
    edge.replaceWith(replacement);
    edge = replacement;
    gpu = null;
    software = softwareLens(edge);
    if (!software) edge.hidden = true;
  }
  if (!gpu) useSoftware();
  else edge.addEventListener('webglcontextlost', () => {
    useSoftware();
    schedule();
  }, { once: true });

  function sizeLens(width, height) {
    const scale = Math.min(Math.max(1.5, devicePixelRatio || 1), android ? (gpu ? 1.5 : 1) : gpu ? 2.5 : 2);
    const w = Math.round(width * scale), h = Math.round(height * scale);
    if (w === sample.width && h === sample.height) return;
    sample.width = w;
    sample.height = h;
    source.setTransform(w / width, 0, 0, h / height, 0, 0);
    source.textBaseline = 'middle';
  }

  function refract(width, height) {
    try {
      if (gpu) {
        gpu.upload(sample, width, height);
        gpu.draw();

      } else {
        software(source, sample.width, sample.height);
      }
    } catch (error) {
      if (error.name !== 'SecurityError') throw error;
      // 若瀏覽器限制影像像素讀取，清空畫布，保留文字折射與原生背景。
      edge.width = 0;
      if (includeImages) {
        includeImages = false;
        sample.width = 0;
        if (gpu) useSoftware();
        schedule();
      } else {
        edge.hidden = true;
      }
    }
  }

  // 用瀏覽器實際換行處切出每一行，避免把兩行中文擠成一行。捲動時沿用同一個斷行結果。
  function visibleLines(text, lines) {
    if (lines.length === 1) return [text.data];
    const signature = Array.from(lines, line => line.width).join('/');
    const cached = wraps.get(text);
    if (cached?.widths === signature && cached.value === text.data) return cached.parts;
    const parts = [];
    let start = 0;
    for (let i = 1; i < lines.length; i++) {
      let lo = start, hi = text.length;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        range.setEnd(text, mid);
        if (range.getClientRects().length > i) hi = mid;
        else lo = mid;
      }
      parts.push(text.data.slice(start, lo));
      start = lo;
    }
    parts.push(text.data.slice(start));
    wraps.set(text, { value: text.data, widths: signature, parts });
    return parts;
  }

  function paintText(node, style, left, top, height) {
    for (const text of node.childNodes) {
      if (text.nodeType !== Node.TEXT_NODE || !text.data.trim()) continue;
      range.selectNodeContents(text);
      const lines = range.getClientRects();
      if (!lines.length) continue;
      const parts = visibleLines(text, lines);
      source.fillStyle = style.color;
      source.font = style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
      if ('letterSpacing' in source) source.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line.width || line.bottom < top || line.top > top + height) continue;
        source.fillText(parts[i].trim(), line.left - left, line.top - top + line.height / 2, line.width);
      }
    }
  }

  function imageFor(url) {
    if (!artwork.has(url)) {
      const image = new Image();
      image.onload = schedule;
      image.src = url;
      artwork.set(url, image);
    }
    return artwork.get(url);
  }

  // 同一張插畫依原始位置與比例重繪。背景煙火沿用原生即時合成，不把靜止的火花留在玻璃上。
  function paintDecoration(node, x, y, w, h) {
    if (!includeImages) return;
    if (node.hasAttribute('data-seasonal-print') && source.roundRect) {
      if (!tiles.has(node)) {
        const print = node.style.getPropertyValue('--card-pattern').trim();
        if (print.startsWith('url("data:image/svg+xml,')) tiles.set(node, imageFor(print.slice(5, -2)));
      }
      const tile = tiles.get(node);
      if (tile?.naturalWidth) {
        // 圖案對齊卡片的背景原點，只畫與 Dock 相交的區塊。
        const bx = x + 1 + (parseFloat(node.style.backgroundPositionX) || 0);
        const by = y + 1 + (parseFloat(node.style.backgroundPositionY) || 0);
        source.save();
        source.beginPath();
        source.roundRect(x, y, w, h, 52);
        source.clip();
        for (let px = bx - Math.ceil(bx / 720) * 720; px < edge.clientWidth; px += 720) {
          for (let py = by - Math.ceil(by / 930) * 930; py < edge.clientHeight; py += 930) {
            source.drawImage(tile, px, py, 720, 930);
          }
        }
        source.restore();
      }
    }
    if (node.matches('.hero-art')) {
      const image = imageFor('./tower.svg');
      if (!image.naturalWidth) return;
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
      source.drawImage(image, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
    } else if (node.matches('.mode,.choice')) {
      const icon = getComputedStyle(node, '::before');
      const url = icon.backgroundImage.match(/^url\(["']?(data:image\/svg\+xml,[^"']+)["']?\)$/)?.[1];
      if (!url || icon.display === 'none') return;
      const image = imageFor(url);
      const size = Math.min(parseFloat(icon.width), parseFloat(icon.height));
      if (!image.complete || !image.naturalWidth || !size) return;
      source.globalAlpha = Math.min(1, Number(icon.opacity) * 1.65);
      source.drawImage(image, x + w - parseFloat(icon.right) - size - 1,
        y + (node.matches('.choice') ? (h - size) / 2 : parseFloat(icon.top) + 1), size, size);
      source.globalAlpha = 1;
    }
  }

  function draw() {
    pending = 0;
    if (dock.hidden || document.hidden || opaque.matches || edge.hidden) return;
    const box = dock.getBoundingClientRect(), width = dock.clientWidth, height = dock.clientHeight;
    if (!width || !height) return;
    sizeLens(width, height);
    source.clearRect(0, 0, width, height);
    // 按住時外層會放大，底圖仍須相對於原始中心取樣，避免放開後偏移。
    const top = box.top + (box.height - height) / 2, left = box.left + (box.width - width) / 2;
    const hits = new Set();
    for (const y of [top + 12, top + height / 2, top + height - 12]) {
      // 上、中、下各取五點，重疊的元素只繪製一次。
      for (const x of sampleColumns) {
        for (const item of document.elementsFromPoint(left + x * width, y)) {
          if (item === screen || !screen.contains(item) || hits.has(item)) continue;
          hits.add(item);
          if (item.childElementCount <= 10) {
            for (const child of item.children) hits.add(child);
          }
        }
      }
    }
    const textNodes = [];
    let buttonPainted = false;
    if (gpu) gpu.gl.uniform4f(pigment, 0, 0, 0, 0);
    for (const node of hits) {
      if (node.closest('[hidden],[inert],dialog') || node.childNodes.length > 64) continue;
      const rect = node.getBoundingClientRect();
      if (!rect.width || rect.bottom < top || rect.top > top + height || rect.right < left || rect.left > left + width) continue;
      const css = getComputedStyle(node);
      if (css.visibility !== 'visible' || css.opacity === '0') continue;
      const x = rect.left - left, y = rect.top - top;
      const w = rect.width, h = rect.height;
      if (gpu && !buttonPainted && node.matches('.primary:enabled')) {
        const rgb = parseInt(css.getPropertyValue('--accent-fill').trim().slice(1), 16);
        const radius = Math.min(w / 2, h / 2, parseFloat(css.borderRadius) || 0);
        gpu.gl.uniform4f(buttonBox, x + w / 2, y + h / 2, w / 2, h / 2);
        gpu.gl.uniform4f(pigment, (rgb >> 16) / 255, ((rgb >> 8) & 255) / 255, (rgb & 255) / 255, radius);
        buttonPainted = true;
      } else if (node.matches('.primary,.letter,.part-badge,.rank-winner,.rank-last,.rank-avatar,.choice.correct,.choice.wrong') && source.roundRect) {
        source.fillStyle = css.backgroundColor;
        source.beginPath();
        source.roundRect(x, y, w, h, parseFloat(css.borderRadius) || 0);
        source.fill();
        if (includeImages && node instanceof HTMLImageElement && node.complete && node.naturalWidth &&
            (node.currentSrc.startsWith(location.origin + '/') || node.currentSrc.startsWith('data:image/'))) {
          source.save();
          source.clip();
          source.drawImage(node, x, y, w, h);
          source.restore();
        }
      }
      paintDecoration(node, x, y, w, h);
      if (!node.matches('.hero-art') && (!android || Array.from(node.childNodes).some(child => child.nodeType === 3 && child.data.trim()))) textNodes.push([node, css]);
    }
    for (const [node, css] of textNodes) paintText(node, css, left, top, height);
    refract(width, height);
  }
  // 軟體折射需逐像素處理，限制重畫頻率並保留最後一次捲動的位置。
  let lastDraw = 0;
  function renderLens(now) {
    if (now - lastDraw < (gpu ? 15 : 32)) {
      pending = requestAnimationFrame(renderLens);
      return;
    }
    lastDraw = now;
    draw();
  }
  const schedule = () => { if (!pending && !dock.hidden) pending = requestAnimationFrame(renderLens); };
  document.addEventListener('scroll', event => { if (event.target.id === 'page-scroll') schedule(); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', schedule);
  screen.addEventListener('transitionend', event => {
    // 忽略陰影、顏色和 Dock 上方按鈕的回彈，避免重新測量所有文字並上傳紋理。
    if (pending || dock.hidden || event.pseudoElement || /color|shadow|filter/.test(event.propertyName)) return;
    if (event.propertyName === 'transform' && event.target.matches('button,input,textarea')) {
      const rect = event.target.getBoundingClientRect(), bar = dock.getBoundingClientRect();
      if (rect.bottom < bar.top || rect.top > bar.bottom) return;
    }
    schedule();
  });
  opaque.addEventListener('change', schedule);
  // 換頁動畫可能在停止捲動後才完成，結束時再對齊一次。
  new MutationObserver(changes => {
    schedule();
    if (changes.some(change => change.target === screen)) {
      for (const motion of screen.getAnimations?.() ?? []) motion.finished.then(schedule, schedule);
    }
  }).observe(screen, { childList: true, subtree: true });
  new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (window.ResizeObserver) {
    const sizing = new ResizeObserver(schedule);
    sizing.observe(dock);
    sizing.observe(screen);
  }
  schedule();

}

// 尺寸和位置只在開關時各量一次。玻璃、字與按鈕分開變形，字不會跟著壓成一條線。
export function animateNewYearPopup(panel, trigger, rect, opening, initial) {
  const sheet = panel.id === 'history-modal';
  let content = panel.firstElementChild;
  if (panel.id === 'profile-menu' && !content.classList.contains('ny-menu-items')) {
    content = document.createElement('div');
    content.className = 'ny-menu-items';
    content.append(...panel.childNodes);
    panel.append(content);
  }
  const box = panel.getBoundingClientRect();
  const x = rect.left + rect.width / 2 - box.left - box.width / 2;
  const y = rect.top + rect.height / 2 - box.top - box.height / 2;
  const sx = rect.width / box.width, sy = rect.height / box.height;
  const r = getComputedStyle(panel).borderRadius;
  const duration = opening ? 430 : 345;
  const tracks = [];
  panel.toggleAttribute('data-popup-returning', !opening);
  panel.setAttribute('data-ny-liquid', '');
  const frame = (ms, dx, dy, scaleX, scaleY, borderRadius, opacity = 1) => ({
    offset: ms / duration, opacity, borderRadius,
    transform: `translate(${x * dx}px,${y * dy}px) scale(${scaleX},${scaleY})`
  });
  const anchor = (ms, opacity) => frame(ms, 1, 1, sx, sy, `${50 * rect.height / rect.width}% / 50%`, opacity);
  const tip = x > 0 ? '60% 18% 42% 46% / 63% 27% 43% 37%' : '18% 60% 46% 42% / 27% 63% 37% 43%';
  const end = frame(duration, 0, 0, 1, 1, r);
  const frames = opening ? [
    initial ?? anchor(0, 1),
    frame(32, .77, .66, sheet ? .72 : Math.max(sx, .25), Math.max(sy, .27), sheet ? '34% / 50%' : tip),
    frame(75, .36, .18, sheet ? .79 : .56, .60, '47%'),
    frame(112, .16, -.08, sheet ? .88 : .79, .79, '49%'),
    frame(145, .04, -.08, .92, .91, '40%'),
    frame(184, -.009, -.046, .995, .993, '29%'),
    frame(215, -.015, -.009, 1.018, 1.018, r),
    frame(294, .004, .004, .996, .996, r),
    end
  ] : [
    initial ?? frame(0, 0, 0, 1, 1, r),
    frame(44, .062, -.116, .94, .94, r),
    frame(105, .36, -.045, sheet ? .86 : .71, .72, '29%'),
    frame(150, .58, .29, sheet ? .77 : .54, .56, '37%'),
    frame(190, .76, .61, sheet ? .68 : .36, .415, sheet ? '32% / 50%' : tip),
    frame(222, .87, .77, sheet ? .74 : Math.max(sx * 1.37, .25), Math.max(sy * 1.8, .31), '31% / 42%'),
    frame(260, .95, .91, sheet ? .9 : Math.max(sx * 1.08, .17), sy * 1.43, '43%', .85),
    frame(300, 1, .98, sx * .985, sy * 1.08, '50%', .26),
    anchor(duration, 0)
  ];
  // 尚未展開就收回時，直接從當下的大小回到按鈕，避免先放大再縮小。
  const interrupted = initial && (opening || (initial.transform !== 'none' && new DOMMatrixReadOnly(initial.transform).d < .82));
  // 所有平台只合成位移、縮放與透明度，避免每幀重繪圓角遮罩和重新模糊整個表單。
  const path = interrupted ? [initial, opening ? end : anchor(duration, 0)] : frames;
  const motion = panel.animate(path.map(({ transform, opacity, offset }) => ({ transform, opacity, ...(offset == null ? {} : { offset }) })), { duration: interrupted ? 210 : duration, easing: interrupted ? 'ease-out' : 'linear', fill: 'both' });
  if (content && opening) {
    tracks.push(content.animate([
      { opacity: 0, transform: 'scale(1.08)' },
      { opacity: 0, offset: .18 },
      { opacity: 1, transform: 'scale(1)' }
    ], { duration: 230, fill: 'both' }));
  }
  if (!opening) {
    tracks.push(trigger.animate([
      { opacity: 0, transform: 'scale(.76)' },
      { opacity: 1, transform: 'scale(1.05)', offset: .62 },
      { opacity: 1, transform: 'scale(1)' }
    ], { delay: interrupted ? 75 : sheet ? 238 : 185, duration: interrupted ? 135 : sheet ? 107 : 160, fill: 'both' }));
  }
  return {
    finished: motion.finished,
    cancel() {
      motion.cancel();
      for (const track of tracks) track.cancel();
      panel.removeAttribute('data-ny-liquid');
    }
  };
}

// 以同一個進度描出拉伸、細腰、分離和回彈，收回時沿原來的輪廓倒著走。
function swipeOutline(w, h, radius, progress) {
  const mid = h / 2;
  const end = w - progress * radius * 2.44;
  const r = Math.min(mid, 52, end / 2);
  const split = .78;
  const pull = Math.min(1, progress / split);
  const apart = Math.max(0, Math.min(1, (progress - split) / (1 - split)));
  const stretch = Math.sin(Math.PI * progress);
  const taper = pull * pull * (2.4 - 1.4 * pull);
  // 多行詞條或已展開的解析，從直邊中央拉出圓鈕，四個角仍維持原來的弧度。
  const tall = mid > r + radius * .55;
  const a = tall ? end : Math.max(r, end - r * (1 + .85 * (1 - pull)));
  const arm = tall ? Math.min(mid - r, radius * 1.3) : mid;
  const base = tall ? radius * pull : mid + (radius - mid) * taper;
  const b = base * (1 - .25 * stretch * Math.min(1, pull * 2));
  const cx = w - b - radius * (tall ? .21 : .37) * stretch;
  const waist = arm * Math.pow(1 - taper, .72);
  const seam = tall ? Math.max(end, (end + cx - b) / 2) : (end - r + cx) / 2;
  const left = seam + (end - seam) * apart;
  const right = seam + (cx - b - seam) * apart;
  const handle = .5523;
  const ax = tall ? a : a + (left - a) * handle;
  const ay = tall ? arm * .44 : arm;
  const bx = cx - (cx - right) * handle;
  const lx = left - (tall ? radius * .16 * pull : (left - a) * .35) * (1 - apart);
  const rx = right + (cx - right) * .35 * (1 - apart);
  const ly = waist + arm * handle * apart, ry = waist + b * handle * apart;
  const corner = 'A' + r + ' ' + r + ' 0 0 0 ';
  const lobe = 'A' + b + ' ' + b + ' 0 0 0 ';
  const upper = tall ? 'V' + r + corner + (end - r) + ' 0' : '';
  const lower = tall ? corner + end + ' ' + (h - r) + 'V' + (mid + arm) : '';
  // 分離前共用細腰，分離後分成兩條閉合曲線，控制點逐漸回到圓的切線。
  const outline = `M${left} ${mid-waist} C${lx} ${mid-ly} ${ax} ${mid-ay} ${a} ${mid-arm}
    ${upper}H${r}${corner}0 ${r}V${h-r}${corner}${r} ${h}H${tall ? end-r : a}${lower}
    C${ax} ${mid+ay} ${lx} ${mid+ly} ${left} ${mid+waist}
    ${apart ? 'ZM'+right+' '+mid : ''}
    C${rx} ${mid+ry} ${bx} ${mid+b} ${cx} ${mid+b}
    ${lobe}${cx} ${mid-b}
    C${bx} ${mid-b} ${rx} ${mid-ry} ${right} ${mid-waist}Z`.replace(/\s+/g, ' ');
  return { outline, offset: cx - (w - radius) };
}

export function customSwipeGlass(row) {
  const button = row.querySelector('.custom-delete');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('class', 'swipe-rim');
  svg.setAttribute('aria-hidden', 'true');
  svg.append(path);
  const diameter = parseFloat(getComputedStyle(button).width);
  let {width, height} = row.getBoundingClientRect();
  let progress = row.hasAttribute('data-revealed') ? 1 : 0;
  const resize = new ResizeObserver(([entry]) => {
    width = entry.contentRect.width;
    height = entry.contentRect.height;
    if (width && height) draw(progress);
  });
  function draw(value) {
    progress = value;
    const { outline, offset } = swipeOutline(width, height, diameter / 2, value);
    path.setAttribute('d', outline);
    row.style.setProperty('--glass-outline', 'path("' + outline + '")');
    row.style.setProperty('--split', value);
    row.style.setProperty('--icon', Math.max(0, Math.min(1, (value - .22) / .59)));
    row.style.setProperty('--bubble-x', offset + 'px');
  }
  row.prepend(svg);
  row.setAttribute('data-morph', '');
  resize.observe(row);
  draw(progress);
  return {
    draw, distance: diameter * 1.22,
    get progress() { return progress; },
    clear() {
      resize.disconnect();
      svg.remove();
      row.removeAttribute('data-morph');
      for (const key of ['--glass-outline', '--split', '--icon', '--bubble-x']) row.style.removeProperty(key);
    }
  };
}
