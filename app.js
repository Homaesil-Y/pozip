/* ==========================================================================
   POZIP ARCHITECTURE — interactive studio prototype
   Architectural materials, palette, and helper builders shared across scenes
   ========================================================================== */

const COLORS = {
  white:   0xF7F5F0,
  paper:   0xEDEAE3,
  concrete:0xC9C6BD,
  concreteDark:0xA9A59B,
  charcoal:0x3d3c38,
  graphite:0x2b2a27,
  black:   0x1a1917,
  bronze:  0x8a6f4e,
  glass:   0xdfe7e6,
  line:    0x8a857a
};

function matPlaster(opts={}) {
  return new THREE.MeshStandardMaterial({ color: COLORS.white, roughness: 0.92, metalness: 0.0, ...opts });
}
function matConcrete(opts={}) {
  return new THREE.MeshStandardMaterial({ color: COLORS.concrete, roughness: 0.85, metalness: 0.02, ...opts });
}
function matGraphite(opts={}) {
  return new THREE.MeshStandardMaterial({ color: COLORS.charcoal, roughness: 0.6, metalness: 0.1, ...opts });
}
function matGlass(opts={}) {
  return new THREE.MeshPhysicalMaterial({ color: 0xeaf1f0, roughness: 0.05, metalness: 0, transmission: 0.85, transparent: true, opacity: 0.55, ...opts });
}
function matBronze(opts={}) {
  return new THREE.MeshStandardMaterial({ color: COLORS.bronze, roughness: 0.4, metalness: 0.6, ...opts });
}
function matLine(opts={}) {
  return new THREE.LineBasicMaterial({ color: COLORS.line, transparent: true, opacity: 0.5, ...opts });
}

function edges(mesh, color=0x2b2a27, opacity=0.35) {
  const eg = new THREE.EdgesGeometry(mesh.geometry);
  const line = new THREE.LineSegments(eg, new THREE.LineBasicMaterial({ color, transparent:true, opacity }));
  line.position.copy(mesh.position);
  line.rotation.copy(mesh.rotation);
  line.scale.copy(mesh.scale);
  return line;
}

function box(w,h,d, material, x=0,y=0,z=0) {
  const geo = new THREE.BoxGeometry(w,h,d);
  const m = new THREE.Mesh(geo, material);
  m.position.set(x,y,z);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function makeGroundGrid(size=40, div=40, color=0xb9b6ac) {
  const grid = new THREE.GridHelper(size, div, color, color);
  grid.material.transparent = true;
  grid.material.opacity = 0.18;
  return grid;
}

function lerp(a,b,t){ return a+(b-a)*t; }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function easeInOutCubic(t){ return t<0.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; }

// scroll progress of an element: 0 when top hits bottom of viewport start, 1 when bottom leaves top
function scrollProgress(el) {
  const rect = el.getBoundingClientRect();
  const total = rect.height - window.innerHeight;
  if (total <= 0) return 0;
  const progressed = -rect.top;
  return clamp(progressed/total, 0, 1);
}

function onVisible(selector, cb, opts={threshold:0.15}) {
  const els = document.querySelectorAll(selector);
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('visible'); cb && cb(e.target);} });
  }, opts);
  els.forEach(el=>io.observe(el));
}

/* ==========================================================================
   1. HERO — rotating architectural massing study
   ========================================================================== */
(function heroScene(){
  const canvas = document.getElementById('hero-canvas');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(9, 6.5, 11);
  camera.lookAt(0,1.5,0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const sun = new THREE.DirectionalLight(0xfff4e6, 1.1);
  sun.position.set(12, 18, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -15;
  sun.shadow.bias = -0.0015;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xdfe7ff, 0.35);
  fill.position.set(-10,6,-8);
  scene.add(fill);

  // ground plane (matte, model-base feel)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(20,64), new THREE.MeshStandardMaterial({color:0xe7e4dc, roughness:1}));
  ground.rotation.x = -Math.PI/2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
  scene.add(makeGroundGrid(30,30));

  const model = new THREE.Group();
  scene.add(model);

  // Composition: intersecting volumes, carved void, cantilever, layered slabs
  // carved courtyard simulated via L-shaped composition instead of boolean ops
  const baseL1 = box(6,1.4,1.5, matPlaster(), 0, 0.7, -1.35);
  const baseL2 = box(1.7,1.4,4.2, matPlaster(), -2.15, 0.7, 0);
  const baseL3 = box(1.7,1.4,4.2, matPlaster(), 2.15, 0.7, 0);
  [baseL1,baseL2,baseL3].forEach(b=>{ model.add(b, edges(b)); });

  const tower = box(2.6,4.8,2.6, matConcrete(), -0.9, 1.4+2.4, 1.0);
  model.add(tower, edges(tower));

  const cantilever = box(3.4,1.0,2.2, matPlaster(), 1.6, 3.0, 1.7);
  model.add(cantilever, edges(cantilever));

  // vertical circulation core
  const core = box(1.0,6.2,1.0, matGraphite(), -0.9, 1.4+3.1, 1.0-0.05);
  model.add(core, edges(core, 0x111111,0.5));

  // slabs floating
  for(let i=0;i<3;i++){
    const slab = box(2.2,0.14,1.9, matConcrete({color:0xdadad2}), 2.0, 1.6+i*1.05, -1.2);
    model.add(slab, edges(slab));
  }

  // glass insert
  const glassBox = box(1.6,1.5,0.08, matGlass(), -2.1, 1.4, 2.11);
  model.add(glassBox);

  model.position.y = -0.5;
  model.scale.set(0.62,0.62,0.62);

  let targetRotY = 0.5, curRotY = 0.5;
  let targetRotX = 0, curRotX = 0;
  window.addEventListener('mousemove', (e)=>{
    const nx = (e.clientX/window.innerWidth)-0.5;
    const ny = (e.clientY/window.innerHeight)-0.5;
    targetRotY = 0.5 + nx*0.5;
    targetRotX = ny*0.12;
  });

  function resize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  let autoRot = 0;
  function animate(){
    requestAnimationFrame(animate);
    autoRot += 0.0009;
    curRotY = lerp(curRotY, targetRotY+autoRot, 0.04);
    curRotX = lerp(curRotX, targetRotX, 0.04);
    model.rotation.y = curRotY;
    model.rotation.x = curRotX;
    renderer.render(scene, camera);
  }
  animate();
})();

/* ==========================================================================
   2. MASSING STUDY — scroll-driven form evolution (5 stages)
   ========================================================================== */
(function massingScene(){
  const canvas = document.getElementById('massing-canvas');
  const container = document.getElementById('massing');
  const steps = Array.from(document.querySelectorAll('.massing-step'));
  const captionEl = document.getElementById('massing-caption');

  const captions = [
    ['01 — MASS', 'A single monolithic volume. The architectural study begins with the raw solid — mass before intention.'],
    ['02 — DIVIDE', 'The primary mass is divided into discrete volumes, establishing hierarchy between program elements.'],
    ['03 — VOID', 'A spatial void is carved from the mass, introducing courtyard, light, and negative space as architecture.'],
    ['04 — SHIFT', 'Volumes are shifted and elevated, generating cantilever, shadow, and a more active silhouette.'],
    ['05 — STRUCTURE', 'Floor plates, cores, and facade grid are introduced — the study resolves into architectural form.'],
  ];

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(8,6,10);
  camera.lookAt(0,1,0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene.add(new THREE.AmbientLight(0xffffff,0.7));
  const sun = new THREE.DirectionalLight(0xfff2e0,1.0);
  sun.position.set(10,14,6); sun.castShadow=true;
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.camera.left=-10; sun.shadow.camera.right=10;
  sun.shadow.camera.top=10; sun.shadow.camera.bottom=-10;
  scene.add(sun);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30,30), new THREE.MeshStandardMaterial({color:0xe4e1d9, roughness:1}));
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true;
  scene.add(ground);
  scene.add(makeGroundGrid(24,24));

  // --- Build 4 volumes that will move between stage keyframes ---
  const volGeo = () => new THREE.BoxGeometry(1,1,1);
  function makeVol(material){
    const m = new THREE.Mesh(volGeo(), material);
    m.castShadow=true; m.receiveShadow=true;
    const eg = edges(m);
    const grp = new THREE.Group();
    grp.add(m); grp.add(eg);
    return grp;
  }

  const volA = makeVol(matPlaster());      // front-left block
  const volB = makeVol(matPlaster());      // front-right block
  const volC = makeVol(matConcrete());     // rear block / becomes tower
  const volD = makeVol(matGraphite());     // core
  const slabsGroup = new THREE.Group();
  const gridGroup = new THREE.Group();
  scene.add(volA,volB,volC,volD,slabsGroup,gridGroup);

  // floor plates (appear stage 4->5)
  const slabMeshes = [];
  for(let i=0;i<5;i++){
    const s = box(3.6,0.08,2.6, matConcrete({color:0xd7d4cb}));
    s.castShadow=true; s.receiveShadow=true;
    slabsGroup.add(s, edges(s));
    slabMeshes.push(s);
  }

  // facade grid (appears stage 5) — thin vertical fins
  const finMat = matBronze({metalness:0.5, roughness:0.5});
  const fins = [];
  for(let i=0;i<10;i++){
    const fin = box(0.05,3.6,0.05, finMat);
    gridGroup.add(fin);
    fins.push(fin);
  }
  gridGroup.visible = false;

  // Keyframes per stage for each volume: {pos, scale}
  const KF = {
    volA: [
      {p:[0,0.75,0], s:[3.8,1.5,3.0]},      // stage0: part of monolith (overlaps others)
      {p:[-1.1,0.75,0.6], s:[1.6,1.5,1.4]}, // stage1 divided
      {p:[-1.5,0.75,0.9], s:[1.5,1.5,1.2]}, // stage2 void carved (shift away from center)
      {p:[-1.9,1.0,1.3], s:[1.5,1.9,1.2]},  // stage3 shift/elevate
      {p:[-1.9,1.0,1.3], s:[1.5,1.9,1.2]},  // stage4 structure (same position)
    ],
    volB: [
      {p:[0,0.75,0], s:[3.8,1.5,3.0]},
      {p:[1.1,0.75,-0.6], s:[1.6,1.5,1.4]},
      {p:[1.5,0.75,-0.9], s:[1.5,1.5,1.2]},
      {p:[1.9,0.55,-1.3], s:[1.5,1.1,1.2]},
      {p:[1.9,0.55,-1.3], s:[1.5,1.1,1.2]},
    ],
    volC: [
      {p:[0,0.75,0], s:[0.1,0.1,0.1]}, // hidden inside stage0
      {p:[0.2,1.1,0.2], s:[1.4,2.2,1.4]},
      {p:[0.2,1.1,0.2], s:[1.3,2.2,1.3]},
      {p:[0.3,2.4,0.1], s:[1.3,4.6,1.3]},
      {p:[0.3,2.4,0.1], s:[1.3,4.6,1.3]},
    ],
    volD: [
      {p:[0,0.75,0], s:[0.05,0.05,0.05]},
      {p:[0,0.75,0], s:[0.05,0.05,0.05]},
      {p:[0,0.75,0], s:[0.05,0.05,0.05]},
      {p:[0,0.75,0], s:[0.05,0.05,0.05]},
      {p:[-0.3,2.6,1.0], s:[0.5,5.0,0.5]},
    ],
  };

  function applyKF(group, kfA, kfB, t){
    const p = [0,1,2].map(i=>lerp(kfA.p[i], kfB.p[i], t));
    const s = [0,1,2].map(i=>lerp(kfA.s[i], kfB.s[i], t));
    group.position.set(p[0],p[1],p[2]);
    group.scale.set(Math.max(s[0],0.001), Math.max(s[1],0.001), Math.max(s[2],0.001));
    group.children.forEach(c=>{ if(c.material && c.material.opacity!==undefined){} });
  }

  const totalStages = 5; // indices 0..4
  function updateMassing(progress){
    // progress 0..1 maps across 4 transitions between 5 stages
    const scaled = progress*(totalStages-1);
    const stageIdx = clamp(Math.floor(scaled), 0, totalStages-2);
    const t = easeInOutCubic(clamp(scaled - stageIdx,0,1));
    const activeStage = Math.round(scaled);

    applyKF(volA, KF.volA[stageIdx], KF.volA[stageIdx+1], t);
    applyKF(volB, KF.volB[stageIdx], KF.volB[stageIdx+1], t);
    applyKF(volC, KF.volC[stageIdx], KF.volC[stageIdx+1], t);
    applyKF(volD, KF.volD[stageIdx], KF.volD[stageIdx+1], t);

    // slabs fade in during stage 3->4 (idx3)
    const slabT = clamp((scaled-3),0,1);
    slabsGroup.visible = slabT>0.02;
    slabMeshes.forEach((s,i)=>{
      s.position.set(0.3, 0.4+i*0.95, 0.1);
      s.scale.set(slabT,1,slabT);
    });

    // grid fins fade in same stage
    gridGroup.visible = slabT>0.3;
    fins.forEach((f,i)=>{
      const ang = (i/fins.length)*Math.PI*2;
      f.position.set(0.3+Math.cos(ang)*0.75, 2.6, 0.1+Math.sin(ang)*0.75);
      f.scale.set(1,slabT,1);
    });

    // update UI
    steps.forEach(st=>{
      const idx = parseInt(st.dataset.step);
      st.classList.toggle('active', idx===clamp(activeStage,0,4));
    });
    const capIdx = clamp(activeStage,0,4);
    captionEl.querySelector('.num').textContent = captions[capIdx][0];
    captionEl.querySelector('.cap-text').textContent = captions[capIdx][1];

    // slow camera orbit tied to progress
    const camAngle = lerp(0.35, 1.1, progress);
    camera.position.x = Math.sin(camAngle)*11;
    camera.position.z = Math.cos(camAngle)*11;
    camera.position.y = lerp(6, 7.5, progress);
    camera.lookAt(0.1,1.6,0.3);
  }

  function resize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  function loop(){
    requestAnimationFrame(loop);
    const p = scrollProgress(container);
    updateMassing(p);
    renderer.render(scene, camera);
  }
  loop();
})();

/* ==========================================================================
   3. PROJECTS — small architectural model per project row
   ========================================================================== */
(function projectsScene(){
  const listEl = document.getElementById('project-list');
  const projects = [
    { idx:'01', name:'House N', type:'Residential', loc:'Seongnam, KR', year:'2025', variant:'courtyard' },
    { idx:'02', name:'Void Courtyard', type:'Cultural', loc:'Seoul, KR', year:'2024', variant:'atrium' },
    { idx:'03', name:'Frame Office', type:'Workplace', loc:'Pangyo, KR', year:'2024', variant:'grid' },
    { idx:'04', name:'Layer House', type:'Residential', loc:'Jeju, KR', year:'2023', variant:'stack' },
  ];

  projects.forEach(p=>{
    const row = document.createElement('div');
    row.className = 'project-row fade-in';
    row.innerHTML = `
      <div class="project-index">${p.idx}</div>
      <div class="project-name">${p.name}</div>
      <div class="project-meta">${p.type}<br/>${p.loc}<br/>${p.year}</div>
      <div class="project-canvas-wrap">
        <canvas></canvas>
        <div class="project-tag">${p.variant}</div>
      </div>
    `;
    listEl.appendChild(row);

    const canvas = row.querySelector('canvas');
    let started = false;
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if(e.isIntersecting && !started){
          started = true;
          initProjectCanvas(canvas, p.variant);
          io.disconnect();
        }
      });
    }, {rootMargin:'200px'});
    io.observe(row);
  });
  onVisible('.fade-in');

  function initProjectCanvas(canvas, variant){
    const wrap = canvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(4.5,3.4,5);
    camera.lookAt(0,0.8,0);
    const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));

    scene.add(new THREE.AmbientLight(0xffffff,0.75));
    const sun = new THREE.DirectionalLight(0xfff2e0,1.0);
    sun.position.set(6,8,4);
    scene.add(sun);

    const group = new THREE.Group();
    scene.add(group);

    if(variant==='courtyard'){
      const l1 = box(3,0.9,1, matPlaster(),0,0.45,-1);
      const l2 = box(1,0.9,3, matPlaster(),-1,0.45,0);
      const l3 = box(1,0.9,3, matPlaster(),1,0.45,0);
      const roof = box(3,0.12,3, matConcrete(),0,1.0,0);
      [l1,l2,l3].forEach(b=>group.add(b,edges(b)));
      group.add(roof, edges(roof));
    } else if(variant==='atrium'){
      const base = box(2.6,0.15,2.6, matConcrete(),0,0,0);
      group.add(base, edges(base));
      for(let i=0;i<4;i++){
        const ring = box(2.6-i*0.5,0.1,2.6-i*0.5, matPlaster(),0,0.3+i*0.32,0);
        group.add(ring, edges(ring));
      }
      const core = box(0.3,1.6,0.3, matGraphite(),1.0,0.9,1.0);
      group.add(core, edges(core));
    } else if(variant==='grid'){
      const base = box(2.8,1.6,1.8, matPlaster(),0,0.8,0);
      group.add(base, edges(base));
      const finMat = matBronze();
      for(let i=0;i<8;i++){
        const fin = box(0.04,1.6,0.04, finMat, -1.35+i*0.39,0.8,0.95);
        group.add(fin);
      }
    } else if(variant==='stack'){
      for(let i=0;i<4;i++){
        const w = 2.6 - i*0.4;
        const rot = (i%2===0)?0:0.35;
        const s = box(w,0.35,1.6, i%2===0?matPlaster():matConcrete(), 0.15*i, i*0.55, 0);
        s.rotation.y = rot*0.2;
        group.add(s, edges(s));
      }
    }
    group.position.y = -0.6;
    group.scale.set(0.8,0.8,0.8);

    function resize(){
      const w = wrap.clientWidth, h = wrap.clientHeight;
      renderer.setSize(w,h,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();

    let t = Math.random()*10;
    function animate(){
      requestAnimationFrame(animate);
      t += 0.004;
      group.rotation.y = Math.sin(t*0.4)*0.15 + t*0.15;
      renderer.render(scene,camera);
    }
    animate();
  }
})();

/* ==========================================================================
   4. SECTION CUT — vertical building section revealed on scroll
   ========================================================================== */
(function sectionCutScene(){
  const canvas = document.getElementById('section-canvas');
  const container = document.getElementById('sectioncut');
  const annoContainer = document.getElementById('sc-annotations');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(8,5,9);

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  scene.add(new THREE.AmbientLight(0xffffff,0.5));
  const sun = new THREE.DirectionalLight(0xfff2e0,0.9);
  sun.position.set(8,10,6);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x556677,0.4);
  fill.position.set(-6,4,-6);
  scene.add(fill);

  // envelope (becomes transparent with scroll) — half of building removed to reveal section
  const envMat = new THREE.MeshPhysicalMaterial({color:0x2b2a27, roughness:0.4, transmission:0, transparent:true, opacity:1});
  const envelopeFront = box(4.6,5.2,0.08, envMat, 0,2.6,1.9); // front wall which fades
  scene.add(envelopeFront);

  const shellMat = new THREE.MeshStandardMaterial({color:0x232220, roughness:0.6});
  const shellBack = box(4.6,5.2,0.08, shellMat, 0,2.6,-1.9);
  const shellL = box(0.08,5.2,3.9, shellMat, -2.3,2.6,0);
  const shellR = box(0.08,5.2,3.9, shellMat, 2.3,2.6,0);
  const roof = box(4.7,0.12,4.0, shellMat, 0,5.22,0);
  scene.add(shellBack, shellL, shellR, roof);

  // floor plates
  const floorMat = matConcrete({color:0xb8b4a9});
  const floors = [];
  const floorYs = [0,1.3,2.6,3.9,5.1];
  floorYs.forEach((y,i)=>{
    // atrium void: skip full floor near center for top 3 floors to form atrium
    if(i>=1 && i<=3){
      const fL = box(1.5,0.1,3.7, floorMat, -1.5,y,0);
      const fR = box(1.1,0.1,3.7, floorMat, 1.7,y,0);
      scene.add(fL,fR, edges(fL,0x1a1917,0.4), edges(fR,0x1a1917,0.4));
      floors.push(fL,fR);
    } else {
      const f = box(4.4,0.1,3.7, floorMat, 0,y,0);
      scene.add(f, edges(f,0x1a1917,0.4));
      floors.push(f);
    }
  });

  // courtyard void carved at ground level, front
  const courtMat = matPlaster({color:0xf1efe9});
  const courtFloor = box(1.6,0.05,1.4, courtMat, -0.2, 0.02, 1.1);
  scene.add(courtFloor);

  // vertical core (stairs stylized as a stacked zigzag)
  const coreGroup = new THREE.Group();
  const coreShell = box(0.9,5.0,0.9, new THREE.MeshStandardMaterial({color:0x8a6f4e, roughness:0.5, metalness:0.3, transparent:true, opacity:0.85}), 1.55,2.6,-1.0);
  coreGroup.add(coreShell, edges(coreShell,0x5c4a34,0.6));
  for(let i=0;i<10;i++){
    const step = box(0.75,0.06,0.28, matGraphite(), 1.55, 0.25+i*0.5, -1.35+ (i%2===0?0.15:-0.15));
    coreGroup.add(step);
  }
  scene.add(coreGroup);

  // double height space marker (glass-ish void indicator) atrium column of light
  const atriumGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,4.6,24,1,true),
    new THREE.MeshBasicMaterial({color:0xece6d8, transparent:true, opacity:0.06, side:THREE.DoubleSide}));
  atriumGlow.position.set(0.15,2.9,0);
  scene.add(atriumGlow);

  scene.add(makeGroundGrid(20,20));

  // Annotation tags positioned relative to 3D points -> projected to screen
  const annoDefs = [
    { label:'COURTYARD', pos:new THREE.Vector3(-0.2,0.3,1.1), from:0.05, to:0.35 },
    { label:'PUBLIC SPACE', pos:new THREE.Vector3(0,0.15,0), from:0.1, to:0.4 },
    { label:'ATRIUM / VOID', pos:new THREE.Vector3(0.15,3.2,0), from:0.35, to:0.7 },
    { label:'CORE / STAIR', pos:new THREE.Vector3(1.55,3.0,-1.0), from:0.45, to:0.85 },
    { label:'ROOF STRUCTURE', pos:new THREE.Vector3(0,5.3,0), from:0.7, to:1.0 },
  ];
  const tagEls = annoDefs.map(d=>{
    const el = document.createElement('div');
    el.className = 'sc-tag';
    el.textContent = d.label;
    annoContainer.appendChild(el);
    return el;
  });

  function project(vec3){
    const v = vec3.clone().project(camera);
    return {
      x: (v.x*0.5+0.5)*window.innerWidth,
      y: (-v.y*0.5+0.5)*window.innerHeight
    };
  }

  function update(progress){
    // camera slowly orbits & pushes in
    const angle = lerp(0.55, 0.15, progress);
    const dist = lerp(10.5, 7.5, progress);
    camera.position.x = Math.sin(angle)*dist;
    camera.position.z = Math.cos(angle)*dist;
    camera.position.y = lerp(5.2, 4.2, progress);
    camera.lookAt(0.1,2.8,0);

    // front envelope fades out from 0 -> 0.35 progress, revealing section
    const envFade = 1 - clamp(progress/0.32, 0, 1);
    envMat.opacity = envFade;
    envelopeFront.visible = envFade > 0.02;

    // annotations toggle
    annoDefs.forEach((d,i)=>{
      const show = progress>=d.from && progress<=d.to+0.15;
      tagEls[i].classList.toggle('on', show);
      const p = project(d.pos);
      tagEls[i].style.left = p.x+'px';
      tagEls[i].style.top = p.y+'px';
    });
  }

  function resize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  function loop(){
    requestAnimationFrame(loop);
    const p = scrollProgress(container);
    update(p);
    renderer.render(scene, camera);
  }
  loop();
})();

/* ==========================================================================
   5. FACADE STUDY — exploded envelope layers
   ========================================================================== */
(function facadeScene(){
  const canvas = document.getElementById('facade-canvas');
  const container = document.getElementById('facade');
  const layerEls = Array.from(document.querySelectorAll('.fc-layer'));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, window.innerWidth/window.innerHeight, 0.1, 100);
  camera.position.set(0,1.2,9);

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  scene.add(new THREE.AmbientLight(0xffffff,0.8));
  const sun = new THREE.DirectionalLight(0xfff2e0,0.9);
  sun.position.set(4,6,8);
  scene.add(sun);

  const group = new THREE.Group();
  scene.add(group);

  // 01 structure — frame grid (bays)
  const structureGroup = new THREE.Group();
  const frameMat = matGraphite({metalness:0.2, roughness:0.55});
  const cols = 5, rowsN = 3;
  for(let c=0;c<=cols;c++){
    const beam = box(0.06,2.4,0.06, frameMat, -2+c*0.8, 1.2, 0);
    structureGroup.add(beam);
  }
  for(let r=0;r<=rowsN;r++){
    const beam = box(4.06,0.06,0.06, frameMat, 0, r*0.8, 0);
    structureGroup.add(beam);
  }
  structureGroup.position.z = -1.2;
  group.add(structureGroup);

  // 02 glazing — glass panels
  const glazingGroup = new THREE.Group();
  for(let c=0;c<cols;c++){
    for(let r=0;r<rowsN;r++){
      const pane = box(0.72,0.72,0.02, matGlass(), -1.6+c*0.8, 0.4+r*0.8, 0);
      glazingGroup.add(pane);
    }
  }
  glazingGroup.position.z = -0.4;
  group.add(glazingGroup);

  // 03 vertical fins
  const finsGroup = new THREE.Group();
  const finMat = matBronze();
  for(let c=0;c<=cols;c++){
    const fin = box(0.05,2.5,0.22, finMat, -2+c*0.8, 1.25, 0);
    finsGroup.add(fin);
  }
  finsGroup.position.z = 0.35;
  group.add(finsGroup);

  // 04 secondary skin — perforated screen (represented as thin louvers)
  const skinGroup = new THREE.Group();
  const skinMat = matConcrete({color:0xcfccc3});
  for(let c=0;c<10;c++){
    const louver = box(0.08,2.5,0.02, skinMat, -2+c*0.44, 1.25, 0);
    skinGroup.add(louver);
  }
  skinGroup.position.z = 1.1;
  group.add(skinGroup);

  group.position.set(0,0,0);
  group.scale.set(1.15,1.15,1.15);

  function update(progress){
    // explode along Z, ordered structure(back) -> skin(front)
    const explode = easeInOutCubic(clamp(progress,0,1));
    structureGroup.position.z = lerp(0,-2.2, explode);
    glazingGroup.position.z  = lerp(0,-0.7, explode);
    finsGroup.position.z     = lerp(0, 0.9, explode);
    skinGroup.position.z     = lerp(0, 2.6, explode);

    group.rotation.y = lerp(-0.35, -0.15, explode) + Math.sin(Date.now()*0.0001)*0.02;

    const active = Math.min(3, Math.floor(explode*4));
    layerEls.forEach((el,i)=>{
      el.classList.toggle('active', explode>0.05 && i<=active);
    });
  }

  function resize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  function loop(){
    requestAnimationFrame(loop);
    const p = scrollProgress(container);
    update(p);
    renderer.render(scene, camera);
  }
  loop();
})();

/* ==========================================================================
   6. AXONOMETRIC — exploded layer study (site -> roof)
   ========================================================================== */
(function axoScene(){
  const canvas = document.getElementById('axo-canvas');
  const container = document.getElementById('axo');
  const labelContainer = document.getElementById('axo-labels');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera();
  function setCamFrustum(){
    const aspect = window.innerWidth/window.innerHeight;
    const d = 5.2;
    camera.left = -d*aspect; camera.right = d*aspect;
    camera.top = d; camera.bottom = -d;
    camera.near = -50; camera.far = 50;
    camera.updateProjectionMatrix();
  }
  setCamFrustum();
  camera.position.set(10,8,10);
  camera.lookAt(0,1.5,0);

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  scene.add(new THREE.AmbientLight(0xffffff,0.85));
  const sun = new THREE.DirectionalLight(0xfff2e0,0.8);
  sun.position.set(8,12,6);
  scene.add(sun);

  const layers = []; // {group, restY, explodedY, label}

  function addLayer(label, buildFn, restY, explodedOffset){
    const g = new THREE.Group();
    buildFn(g);
    g.position.y = restY;
    scene.add(g);
    layers.push({group:g, restY, explodedOffset, label});
  }

  addLayer('SITE', g=>{
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5.6,5.6), matPlaster({color:0xe9e6de}));
    plane.rotation.x=-Math.PI/2;
    g.add(plane);
    g.add(makeGroundGrid(5.6,14));
  }, 0, -1.4);

  addLayer('BASEMENT', g=>{
    const b = box(4.2,0.4,3.2, matConcrete({color:0x9d998e}),0,0.2,0);
    g.add(b, edges(b));
  }, 0.5, -0.9);

  addLayer('STRUCTURE', g=>{
    const cols = [];
    for(let x=-1.8;x<=1.8;x+=1.2){
      for(let z=-1.2;z<=1.2;z+=1.2){
        const col = box(0.08,1.0,0.08, matGraphite(), x,0.5,z);
        g.add(col);
      }
    }
  }, 1.15, -0.5);

  addLayer('FLOOR PLATES', g=>{
    for(let i=0;i<3;i++){
      const p = box(4.0,0.06,3.0, matConcrete({color:0xd6d3c9}),0,i*0.06,0);
      g.add(p, edges(p));
    }
  }, 1.85, 0);

  addLayer('CORE', g=>{
    const core = box(0.7,1.3,0.7, matGraphite(),1.2,0.65,-0.7);
    g.add(core, edges(core,0x111111,0.5));
  }, 1.9, 0.5);

  addLayer('PROGRAM', g=>{
    const v1 = box(1.8,1.1,1.4, matPlaster(), -0.9,0.55,0.3);
    const v2 = box(1.4,1.1,1.6, matPlaster({color:0xefece5}), 0.9,0.55,-0.2);
    g.add(v1,v2, edges(v1), edges(v2));
  }, 2.0, 1.0);

  addLayer('ENVELOPE', g=>{
    const cols=6;
    for(let i=0;i<cols;i++){
      const fin = box(0.04,1.15,0.04, matBronze(), -2.0+i*0.8,0.58,1.55);
      g.add(fin);
    }
    const glass = box(4.0,1.1,0.02, matGlass(),0,0.55,1.5);
    g.add(glass);
  }, 2.05, 1.5);

  addLayer('ROOF', g=>{
    const roof = box(4.3,0.1,3.3, matConcrete({color:0xb9b6ac}),0,0.05,0);
    g.add(roof, edges(roof));
  }, 2.65, 2.1);

  // label DOM elements
  const labelEls = layers.map(l=>{
    const el = document.createElement('div');
    el.className='axo-tag';
    el.textContent = l.label;
    labelContainer.appendChild(el);
    return el;
  });

  function project(vec3){
    const v = vec3.clone().project(camera);
    return { x:(v.x*0.5+0.5)*window.innerWidth, y:(-v.y*0.5+0.5)*window.innerHeight };
  }

  function update(progress){
    const explode = easeInOutCubic(clamp(progress,0,1));
    layers.forEach((l,i)=>{
      l.group.position.y = l.restY + l.explodedOffset*explode*1.6;
      const worldPos = new THREE.Vector3(2.6,l.group.position.y+0.3,0);
      const p = project(worldPos);
      labelEls[i].style.left = (p.x+16)+'px';
      labelEls[i].style.top = p.y+'px';
      labelEls[i].classList.toggle('on', explode>0.06);
    });
    const angle = lerp(0.78,0.95, explode);
    const dist = 14;
    camera.position.x = Math.sin(angle)*dist;
    camera.position.z = Math.cos(angle)*dist;
    camera.position.y = lerp(8, 10, explode);
    camera.lookAt(0,1.8,0);
  }

  function resize(){
    setCamFrustum();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  function loop(){
    requestAnimationFrame(loop);
    const p = scrollProgress(container);
    update(p);
    renderer.render(scene, camera);
  }
  loop();
})();

/* ==========================================================================
   7. STUDIO VISUAL — quiet rotating material / model composition
   ========================================================================== */
(function studioScene(){
  const canvas = document.getElementById('studio-canvas');
  const wrap = canvas.parentElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32,1,0.1,50);
  camera.position.set(4,3,5);

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));

  scene.add(new THREE.AmbientLight(0xffffff,0.8));
  const sun = new THREE.DirectionalLight(0xfff2e0,0.9);
  sun.position.set(5,7,4);
  scene.add(sun);

  const group = new THREE.Group();
  scene.add(group);

  // material study fragments: plaster block, concrete slab, acrylic sheet, bronze rod
  const b1 = box(1.4,1.4,1.4, matPlaster(), -1.2,0.7,0);
  const b2 = box(2.0,0.2,1.4, matConcrete(), 0.4,0.1,0.6);
  const b3 = box(0.9,1.0,0.05, matGlass(), 0.9,0.9,-0.4);
  const rod = box(0.05,1.6,0.05, matBronze(), -0.2,0.8,0.9);
  [b1,b2].forEach(b=>group.add(b, edges(b)));
  group.add(b3, rod);

  group.position.y = -0.4;
  group.scale.set(0.95,0.95,0.95);

  function resize(){
    const w = wrap.clientWidth, h = wrap.clientHeight;
    renderer.setSize(w,h,false);
    camera.aspect = w/h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap);
  resize();

  let t=0;
  function animate(){
    requestAnimationFrame(animate);
    t+=0.003;
    group.rotation.y = t*0.3;
    renderer.render(scene,camera);
  }
  animate();
})();

/* ==========================================================================
   8. PROCESS DIAGRAM — 6 cells with tiny architectural sketches
   ========================================================================== */
(function processDiagram(){
  const container = document.getElementById('process-diagram');
  const steps = [
    {n:'01', l:'Observe', variant:'site'},
    {n:'02', l:'Mass', variant:'mass'},
    {n:'03', l:'Void', variant:'void'},
    {n:'04', l:'Structure', variant:'structure'},
    {n:'05', l:'Material', variant:'material'},
    {n:'06', l:'Space', variant:'space'},
  ];
  steps.forEach(s=>{
    const cell = document.createElement('div');
    cell.className='process-cell';
    cell.innerHTML = `<canvas></canvas><div class="pnum">${s.n}</div><div class="plabel">${s.l}</div>`;
    container.appendChild(cell);
    const canvas = cell.querySelector('canvas');
    let started = false;
    const io = new IntersectionObserver((entries)=>{
      entries.forEach(e=>{
        if(e.isIntersecting && !started){
          started = true;
          initCell(canvas, s.variant);
          io.disconnect();
        }
      });
    }, {rootMargin:'200px'});
    io.observe(cell);
  });

  function initCell(canvas, variant){
    const wrap = canvas.parentElement;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30,1,0.1,30);
    camera.position.set(3,2.4,3.6);
    camera.lookAt(0,0.4,0);
    const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));

    scene.add(new THREE.AmbientLight(0xffffff,0.9));
    const sun = new THREE.DirectionalLight(0xd8d2c4,0.7);
    sun.position.set(4,6,3);
    scene.add(sun);

    const group = new THREE.Group();
    scene.add(group);
    const wire = (c)=>new THREE.LineBasicMaterial({color:c, transparent:true, opacity:0.5});

    if(variant==='site'){
      const grid = makeGroundGrid(3,10,0x8a857a);
      group.add(grid);
      const marker = box(0.05,0.4,0.05, matBronze(),0,0.2,0);
      group.add(marker);
    } else if(variant==='mass'){
      const m = box(1.2,1.0,1.0, matPlaster(),0,0.5,0);
      group.add(m, edges(m));
    } else if(variant==='void'){
      const m1 = box(0.5,1.0,1.0, matPlaster(),-0.45,0.5,0);
      const m2 = box(0.5,1.0,1.0, matPlaster(),0.45,0.5,0);
      group.add(m1,m2,edges(m1),edges(m2));
    } else if(variant==='structure'){
      for(let x=-0.5;x<=0.5;x+=0.5){
        for(let z=-0.5;z<=0.5;z+=0.5){
          const col = box(0.04,1.0,0.04, matGraphite(), x,0.5,z);
          group.add(col);
        }
      }
    } else if(variant==='material'){
      const s1 = box(0.7,0.08,0.7, matConcrete(),0,0.04,0);
      const s2 = box(0.4,0.3,0.02, matGlass(),0.1,0.3,0.3);
      group.add(s1,edges(s1),s2);
    } else if(variant==='space'){
      const base = box(1.0,0.08,1.0, matConcrete(),0,0.04,0);
      const wallA = box(0.06,0.8,1.0, matPlaster(),-0.47,0.44,0);
      const roof = box(1.0,0.06,1.0, matConcrete(),0,0.86,0);
      group.add(base,wallA,roof, edges(base),edges(wallA),edges(roof));
    }

    function resize(){
      const w = wrap.clientWidth, h = wrap.clientHeight;
      renderer.setSize(w,h,false);
      camera.aspect = w/h;
      camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(wrap);
    resize();

    let t = Math.random()*10;
    function animate(){
      requestAnimationFrame(animate);
      t+=0.004;
      group.rotation.y = t*0.2;
      renderer.render(scene,camera);
    }
    animate();
  }
})();

/* ==========================================================================
   9. CONTACT — quiet abstract spatial composition
   ========================================================================== */
(function contactScene(){
  const canvas = document.getElementById('contact-canvas');
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, window.innerWidth/window.innerHeight, 0.1, 50);
  camera.position.set(6,3,7);
  camera.lookAt(0,0.6,0);

  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  scene.add(new THREE.AmbientLight(0xffffff,0.85));
  const sun = new THREE.DirectionalLight(0xfff2e0,0.8);
  sun.position.set(6,8,4);
  scene.add(sun);

  const group = new THREE.Group();
  scene.add(group);
  const m1 = box(1.6,0.9,1.2, matPlaster(),-1.2,0.45,0);
  const m2 = box(0.9,1.6,0.9, matConcrete(),0.6,0.8,-0.3);
  const rod = box(0.04,2.2,0.04, matBronze(),0.6,1.1,0.6);
  group.add(m1,m2,edges(m1),edges(m2),rod);
  group.position.set(1,-0.6,-1);
  group.scale.set(0.9,0.9,0.9);

  function resize(){
    camera.aspect = window.innerWidth/window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener('resize', resize);

  let t=0;
  function animate(){
    requestAnimationFrame(animate);
    t+=0.0025;
    group.rotation.y = t*0.3;
    renderer.render(scene,camera);
  }
  animate();
})();

/* ==========================================================================
   Nav active state on scroll
   ========================================================================== */
(function navActive(){
  const links = document.querySelectorAll('.nav-links a');
  const map = { projects:'#projects', studio:'#studio', process:'#process', contact:'#contact' };
  window.addEventListener('scroll', ()=>{
    let current = '';
    Object.entries(map).forEach(([key,sel])=>{
      const el = document.querySelector(sel);
      if(el){
        const rect = el.getBoundingClientRect();
        if(rect.top < window.innerHeight*0.4 && rect.bottom > window.innerHeight*0.4) current = sel;
      }
    });
    links.forEach(a=>{
      a.classList.toggle('active', a.getAttribute('href')===current);
    });
  });
})();

/* ==========================================================================
   Mobile nav toggle
   ========================================================================== */
(function mobileNav(){
  const toggle = document.getElementById('navToggle');
  const panel = document.getElementById('mobileNav');
  if(!toggle || !panel) return;

  function closeMenu(){
    panel.classList.remove('open');
    toggle.setAttribute('aria-expanded','false');
    document.body.style.overflow='';
  }
  function openMenu(){
    panel.classList.add('open');
    toggle.setAttribute('aria-expanded','true');
    document.body.style.overflow='hidden';
  }

  toggle.addEventListener('click', ()=>{
    panel.classList.contains('open') ? closeMenu() : openMenu();
  });
  panel.querySelectorAll('a').forEach(a=>a.addEventListener('click', closeMenu));
  window.addEventListener('resize', ()=>{
    if(window.innerWidth>700) closeMenu();
  });
})();

onVisible('.fade-in');
