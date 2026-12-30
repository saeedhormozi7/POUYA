// ==========================================
// 1. صحنه، آسمان، نورپردازی نرم و روشن و کنترل‌ها
// ==========================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd8ecfa, 0.00085);

function createSkyDome() {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#4f8fc0');
  grad.addColorStop(0.45, '#9ec9e6');
  grad.addColorStop(0.75, '#dceef8');
  grad.addColorStop(1.0, '#f4f9fd');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 32, 512);
  const tex = new THREE.CanvasTexture(c);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1400, 32, 24),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, depthWrite: false })
  );
  scene.add(sky);
}
createSkyDome();

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.5, 2600);
const DEFAULT_CAM_POS = new THREE.Vector3(10, 180, 265);
const DEFAULT_TARGET = new THREE.Vector3(-4, 0, 4);
camera.position.copy(DEFAULT_CAM_POS);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
container.appendChild(renderer.domElement);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.copy(DEFAULT_TARGET);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 4;
controls.maxDistance = 720;

scene.add(new THREE.HemisphereLight(0xf8fcff, 0x9aa5b1, 1.25));

const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.05);
sunLight.position.set(150, 215, 120);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.bias = -0.0003;
sunLight.shadow.normalBias = 0.04;
sunLight.shadow.radius = 4;
const sd = 280;
Object.assign(sunLight.shadow.camera, { left: -sd, right: sd, top: sd, bottom: -sd, near: 20, far: 700 });
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xe6f2ff, 0.42);
fillLight.position.set(-140, 120, -110);
scene.add(fillLight);

// ==========================================
// 2. بافت‌های واقعی زمین، آسفالت، چمن و خیابان‌ها
// ==========================================
const WALL_W = 310;
const WALL_D = 226;
const ROAD_W = 34;
const ROAD_GAP = 6;

function createAsphaltTexture(baseHex = '#7c8188', grainAlpha = 0.08, repeatX = 12, repeatY = 12) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * grainAlpha})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createGrassTexture(repeatX = 28, repeatY = 28) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e7d3b';
  ctx.fillRect(0, 0, 512, 512);

  const blades = ['#3f6b2e', '#5d8f44', '#6ba14d', '#355926'];
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.strokeStyle = blades[i % blades.length];
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 4, y - 4 - Math.random() * 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

const outerGround = new THREE.Mesh(
  new THREE.PlaneGeometry(2200, 2200),
  new THREE.MeshStandardMaterial({ map: createGrassTexture(42, 42), roughness: 0.96 })
);
outerGround.rotation.x = -Math.PI / 2;
outerGround.position.y = -0.35;
scene.add(outerGround);

function createRoadTexture(horizontal = true) {
  const c = document.createElement('canvas');
  c.width = horizontal ? 1024 : 256;
  c.height = horizontal ? 256 : 1024;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2f3a48';
  ctx.fillRect(0, 0, c.width, c.height);

  for (let i = 0; i < 6000; i++) {
    const v = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},0.06)`;
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 8;
  ctx.setLineDash([36, 28]);
  ctx.beginPath();
  if (horizontal) {
    ctx.moveTo(0, c.height / 2);
    ctx.lineTo(c.width, c.height / 2);
  } else {
    ctx.moveTo(c.width / 2, 0);
    ctx.lineTo(c.width / 2, c.height);
  }
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 5;
  if (horizontal) {
    ctx.strokeRect(0, 10, c.width, 1);
    ctx.strokeRect(0, c.height - 10, c.width, 1);
  } else {
    ctx.strokeRect(10, 0, 1, c.height);
    ctx.strokeRect(c.width - 10, 0, 1, c.height);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(horizontal ? 6 : 1, horizontal ? 1 : 6);
  return tex;
}

const hRoadMat = new THREE.MeshStandardMaterial({ map: createRoadTexture(true), roughness: 0.88 });
const vRoadMat = new THREE.MeshStandardMaterial({ map: createRoadTexture(false), roughness: 0.88 });

const NORTH_ROAD_Z = -WALL_D / 2 - ROAD_GAP - ROAD_W / 2;
const SOUTH_ROAD_Z =  WALL_D / 2 + ROAD_GAP + ROAD_W / 2;
const WEST_ROAD_X  = -WALL_W / 2 - ROAD_GAP - ROAD_W / 2;
const EAST_ROAD_X  =  WALL_W / 2 + ROAD_GAP + ROAD_W / 2;

function buildPerimeterRoads() {
  const spanX = WALL_W + (ROAD_GAP + ROAD_W) * 2;
  const spanZ = WALL_D + (ROAD_GAP + ROAD_W) * 2;

  const northRoad = new THREE.Mesh(new THREE.PlaneGeometry(spanX, ROAD_W), hRoadMat);
  northRoad.rotation.x = -Math.PI / 2;
  northRoad.position.set(0, -0.18, NORTH_ROAD_Z);
  scene.add(northRoad);

  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(spanX, ROAD_W), hRoadMat);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, -0.18, SOUTH_ROAD_Z);
  scene.add(southRoad);

  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, spanZ), vRoadMat);
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.position.set(WEST_ROAD_X, -0.18, 0);
  scene.add(westRoad);

  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, spanZ), vRoadMat);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(EAST_ROAD_X, -0.18, 0);
  scene.add(eastRoad);
}
buildPerimeterRoads();

const yardGround = new THREE.Mesh(
  new THREE.PlaneGeometry(WALL_W, WALL_D),
  new THREE.MeshStandardMaterial({ map: createAsphaltTexture('#9b9790', 0.09, 16, 13), roughness: 0.92 })
);
yardGround.rotation.x = -Math.PI / 2;
yardGround.receiveShadow = true;
scene.add(yardGround);

function createTextSprite(text, color = '#fff', bg = '#0f172a', scaleMult = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 110;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 110);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 102);
  ctx.fillStyle = color;
  ctx.font = 'bold 42px Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 55);

  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(16 * scaleMult, 3.6 * scaleMult, 1);
  return sprite;
}

// ==========================================
// 3. فضای سبز و درختان بهینه (InstancedMesh)
// ==========================================
const greenPatchMat = new THREE.MeshStandardMaterial({ map: createGrassTexture(4, 2), roughness: 0.95 });
const curbMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });

const shrubGeo = new THREE.DodecahedronGeometry(1.0, 1);
const shrubMats = [
  new THREE.MeshStandardMaterial({ color: 0x2f6b2c, roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ color: 0x3f7e34, roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ color: 0x52923d, roughness: 0.88 }),
  new THREE.MeshStandardMaterial({ color: 0x265825, roughness: 0.88 })
];

function addGreenBed(x, z, w, d) {
  const g = new THREE.Group();
  const curb = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.35, d + 1.2), curbMat);
  curb.position.y = 0.17;
  curb.receiveShadow = true;
  g.add(curb);

  const turf = new THREE.Mesh(new THREE.PlaneGeometry(w, d), greenPatchMat);
  turf.rotation.x = -Math.PI / 2;
  turf.position.y = 0.36;
  turf.receiveShadow = true;
  g.add(turf);

  const count = Math.max(3, Math.floor((w * d) / 56));
  for (let i = 0; i < count; i++) {
    const r = 0.9 + Math.random() * 1.1;
    const shrub = new THREE.Mesh(shrubGeo, shrubMats[i % shrubMats.length]);
    shrub.scale.set(r, r * 0.65, r);
    shrub.position.set(
      (Math.random() - 0.5) * (w - 2.2),
      0.75,
      (Math.random() - 0.5) * (d - 2.2)
    );
    shrub.castShadow = true;
    g.add(shrub);
  }
  g.position.set(x, 0, z);
  scene.add(g);
}

addGreenBed(78, 76, 26, 10);

const treeTrunkGeo = new THREE.CylinderGeometry(0.32, 0.56, 3.6, 7);
const treeLeafGeo = new THREE.IcosahedronGeometry(1.9, 1);
const treeBarkMat = new THREE.MeshStandardMaterial({ color: 0x4e3629, roughness: 0.94 });
const treeLeafMats = [
  new THREE.MeshStandardMaterial({ color: 0x245926, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ color: 0x2f6d2e, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ color: 0x3d8237, roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ color: 0x4c963f, roughness: 0.85 })
];

function buildPerimeterTrees() {
  const wallNorthZ = -WALL_D / 2 - 2.2;
  const wallSouthZ =  WALL_D / 2 + 4.8;
  const wallWestX  = -WALL_W / 2 - 2.2;
  const wallEastX  =  WALL_W / 2 + 2.2;

  const treeTransforms = [];
  for (let x = -WALL_W / 2 + 6; x <= WALL_W / 2 - 6; x += 11) {
    treeTransforms.push({ x, z: wallNorthZ, scale: 0.85 + Math.random() * 0.2 });
  }
  for (let x = -WALL_W / 2 + 6; x <= WALL_W / 2 - 6; x += 11) {
    treeTransforms.push({ x, z: wallSouthZ, scale: 0.78 + Math.random() * 0.16 });
  }
  for (let z = -WALL_D / 2 + 6; z <= WALL_D / 2 - 6; z += 11) {
    treeTransforms.push({ x: wallWestX, z, scale: 0.85 + Math.random() * 0.2 });
  }
  for (let z = -WALL_D / 2 + 6; z <= WALL_D / 2 - 6; z += 11) {
    if (z > 10 && z < 46) continue;
    treeTransforms.push({ x: wallEastX, z, scale: 0.85 + Math.random() * 0.2 });
  }

  const totalTrees = treeTransforms.length;
  const trunkInst = new THREE.InstancedMesh(treeTrunkGeo, treeBarkMat, totalTrees);
  trunkInst.castShadow = true;

  const canopyOffsets = [
    [0, 4.9, 0, 1.22],
    [1.3, 4.2, 0.55, 0.96],
    [-1.3, 4.3, -0.5, 0.98],
    [0.2, 4.4, -1.25, 0.92],
    [-0.25, 5.75, 0.35, 0.88]
  ];

  const leafInstList = treeLeafMats.map(mat => {
    const inst = new THREE.InstancedMesh(treeLeafGeo, mat, totalTrees * canopyOffsets.length);
    inst.castShadow = true;
    return inst;
  });

  const dummy = new THREE.Object3D();
  const leafCounts = [0, 0, 0, 0];

  treeTransforms.forEach((t, idx) => {
    const baseY = -0.25;
    dummy.position.set(t.x, baseY + 1.8 * t.scale, t.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(t.scale, t.scale, t.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    canopyOffsets.forEach(([ox, oy, oz, r], cIdx) => {
      const matIdx = (cIdx + idx) % treeLeafMats.length;
      const inst = leafInstList[matIdx];
      const slot = leafCounts[matIdx]++;

      dummy.position.set(t.x + ox * t.scale, baseY + oy * t.scale, t.z + oz * t.scale);
      dummy.rotation.set(0, (idx * 0.7 + cIdx) % Math.PI, 0);
      dummy.scale.set(r * t.scale, r * 0.78 * t.scale, r * t.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(slot, dummy.matrix);
    });
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  scene.add(trunkInst);

  leafInstList.forEach((inst, matIdx) => {
    inst.count = leafCounts[matIdx];
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
  });
}
buildPerimeterTrees();

// ==========================================
// 4. حصار پایانه و پایانه‌های همسایه با مواد مشترک
// ==========================================
function addTerminalPerimeterFence(parentGroup, w, d, gateSide = 'east', height = 3.6) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const thick = 1.2;
  const gateGap = 30;

  function addWallSeg(segW, segD, x, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(segW, height, segD), mat);
    m.position.set(x, height / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parentGroup.add(m);
  }

  if (gateSide === 'north') {
    const part = (w - gateGap) / 2;
    addWallSeg(part, thick, -(gateGap + part) / 2, -d / 2);
    addWallSeg(part, thick,  (gateGap + part) / 2, -d / 2);
  } else addWallSeg(w, thick, 0, -d / 2);

  if (gateSide === 'south') {
    const part = (w - gateGap) / 2;
    addWallSeg(part, thick, -(gateGap + part) / 2, d / 2);
    addWallSeg(part, thick,  (gateGap + part) / 2, d / 2);
  } else addWallSeg(w, thick, 0, d / 2);

  if (gateSide === 'west') {
    const part = (d - gateGap) / 2;
    addWallSeg(thick, part, -w / 2, -(gateGap + part) / 2);
    addWallSeg(thick, part, -w / 2,  (gateGap + part) / 2);
  } else addWallSeg(thick, d, -w / 2, 0);

  if (gateSide === 'east') {
    const part = (d - gateGap) / 2;
    addWallSeg(thick, part, w / 2, -(gateGap + part) / 2);
    addWallSeg(thick, part, w / 2,  (gateGap + part) / 2);
  } else addWallSeg(thick, d, w / 2, 0);
}

const neighborPaletteMats = [0x64748b, 0x0f766e, 0x92400e, 0x1d4ed8, 0x475569].map(
  color => new THREE.MeshStandardMaterial({ color, roughness: 0.76 })
);
const neighborStackGeo = new THREE.BoxGeometry(14, 1, 10);
const neighborPadMat = new THREE.MeshStandardMaterial({
  map: createAsphaltTexture('#8e959e', 0.08, 8, 8),
  roughness: 0.94
});

function buildNorthHighWallAndNeighbors() {
  const northWallZ = NORTH_ROAD_Z - ROAD_W / 2 - 4;
  const highWall = new THREE.Mesh(
    new THREE.BoxGeometry(WALL_W + 170, 14, 2.6),
    new THREE.MeshStandardMaterial({ color: 0x8b96a5, roughness: 0.88 })
  );
  highWall.position.set(0, 7, northWallZ);
  highWall.castShadow = true;
  highWall.receiveShadow = true;
  scene.add(highWall);

  function buildNeighborTerminal(x, z, w, d, name, bgColor, gateSide) {
    const g = new THREE.Group();
    const sideRoadW = 24;

    const rNorth = new THREE.Mesh(new THREE.PlaneGeometry(w + sideRoadW * 2, sideRoadW), hRoadMat);
    rNorth.rotation.x = -Math.PI / 2;
    rNorth.position.set(0, -0.18, -d / 2 - sideRoadW / 2);
    g.add(rNorth);

    const rSouth = new THREE.Mesh(new THREE.PlaneGeometry(w + sideRoadW * 2, sideRoadW), hRoadMat);
    rSouth.rotation.x = -Math.PI / 2;
    rSouth.position.set(0, -0.18, d / 2 + sideRoadW / 2);
    g.add(rSouth);

    const rWest = new THREE.Mesh(new THREE.PlaneGeometry(sideRoadW, d + sideRoadW * 2), vRoadMat);
    rWest.rotation.x = -Math.PI / 2;
    rWest.position.set(-w / 2 - sideRoadW / 2, -0.18, 0);
    g.add(rWest);

    const rEast = new THREE.Mesh(new THREE.PlaneGeometry(sideRoadW, d + sideRoadW * 2), vRoadMat);
    rEast.rotation.x = -Math.PI / 2;
    rEast.position.set(w / 2 + sideRoadW / 2, -0.18, 0);
    g.add(rEast);

    const pad = new THREE.Mesh(new THREE.PlaneGeometry(w, d), neighborPadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = -0.05;
    g.add(pad);

    addTerminalPerimeterFence(g, w, d, gateSide, 3.8);

    const cols = Math.floor(w / 24);
    const rows = Math.floor(d / 28);
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        if ((i + j) % 2 === 0) {
          const mat = neighborPaletteMats[(i + j) % neighborPaletteMats.length];
          const h = 4.5 + ((i * j) % 3) * 2.2;
          const stack = new THREE.Mesh(neighborStackGeo, mat);
          stack.scale.set(1, h, 1);
          stack.position.set(-w / 2 + 18 + i * 22, h / 2, -d / 2 + 20 + j * 24);
          stack.castShadow = true;
          g.add(stack);
        }
      }
    }

    const sign = createTextSprite(name, '#ffffff', bgColor, 2.3);
    sign.position.set(0, 18, 0);
    g.add(sign);

    g.position.set(x, 0, z);
    scene.add(g);
  }

  buildNeighborTerminal(WEST_ROAD_X - ROAD_W / 2 - 84, 0, 112, 206, 'پایانه سیدلف', '#1e3a8a', 'east');
  buildNeighborTerminal(EAST_ROAD_X + ROAD_W / 2 + 84, 0, 112, 206, 'پایانه opex', '#0f766e', 'west');
  buildNeighborTerminal(0, SOUTH_ROAD_Z + ROAD_W / 2 + 76, 270, 96, 'پایانه کمال دریابار', '#7c2d12', 'north');
}
buildNorthHighWallAndNeighbors();

function buildFence() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 });
  const h = 3.4;
  const segs = [
    { w: WALL_W, d: 1.1, x: 0, z: -WALL_D / 2 },
    { w: WALL_W, d: 1.1, x: 0, z:  WALL_D / 2 },
    { w: 1.1, d: WALL_D, x: -WALL_W / 2, z: 0 },
    { w: 1.1, d: 132, x: WALL_W / 2, z: -WALL_D / 2 + 66 },
    { w: 1.1, d: 54,  x: WALL_W / 2, z:  WALL_D / 2 - 27 }
  ];
  segs.forEach(s => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, h, s.d), mat);
    m.position.set(s.x, h / 2, s.z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  });
}
buildFence();

// ==========================================
// 5. تریلی‌های خیابان بیرون و گیت شرقی
// ==========================================
const trucks = [];
function createTruck(cabColor, cargoColor) {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 4.0), new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.45, metalness: 0.25 }));
  cab.position.set(0, 1.95, 5.2);
  cab.castShadow = true;
  g.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.1, 0.2), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.8 }));
  windshield.position.set(0, 2.55, 7.15);
  g.add(windshield);

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.7, 13.5), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }));
  chassis.position.set(0, 1.05, 0.4);
  g.add(chassis);

  const container = new THREE.Mesh(new THREE.BoxGeometry(2.9, 2.8, 10.6), new THREE.MeshStandardMaterial({ color: cargoColor, roughness: 0.65, metalness: 0.18 }));
  container.position.set(0, 2.8, -0.6);
  container.castShadow = true;
  g.add(container);

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  [[-1.6, 5.4], [1.6, 5.4], [-1.6, -2.5], [1.6, -2.5], [-1.6, -5.0], [1.6, -5.0]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 10), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.62, wz);
    g.add(w);
  });
  return g;
}

const laneOffset = ROAD_W * 0.25;
const truckConfigs = [
  { axis: 'x', dir:  1, laneCoord: NORTH_ROAD_Z + laneOffset, speed: 0.48, cab: 0xdc2626, cargo: 0xf4b400 },
  { axis: 'x', dir: -1, laneCoord: NORTH_ROAD_Z - laneOffset, speed: 0.44, cab: 0x2563eb, cargo: 0x1e8e5a },
  { axis: 'x', dir:  1, laneCoord: SOUTH_ROAD_Z + laneOffset, speed: 0.46, cab: 0xf59e0b, cargo: 0x2563eb },
  { axis: 'x', dir: -1, laneCoord: SOUTH_ROAD_Z - laneOffset, speed: 0.50, cab: 0x0f766e, cargo: 0xeef2f6 },
  { axis: 'z', dir:  1, laneCoord: EAST_ROAD_X - laneOffset,  speed: 0.45, cab: 0x6d4aff, cargo: 0xf4b400 },
  { axis: 'z', dir: -1, laneCoord: EAST_ROAD_X + laneOffset,  speed: 0.42, cab: 0x334155, cargo: 0x1e8e5a },
  { axis: 'z', dir:  1, laneCoord: WEST_ROAD_X - laneOffset,  speed: 0.43, cab: 0xb91c1c, cargo: 0x2563eb },
  { axis: 'z', dir: -1, laneCoord: WEST_ROAD_X + laneOffset,  speed: 0.47, cab: 0x15803d, cargo: 0xeef2f6 }
];

const X_LOOP_LIMIT = WALL_W / 2 + ROAD_GAP + ROAD_W + 22;
const Z_LOOP_LIMIT = WALL_D / 2 + ROAD_GAP + ROAD_W + 22;

truckConfigs.forEach((cfg, idx) => {
  const mesh = createTruck(cfg.cab, cfg.cargo);
  if (cfg.axis === 'x') {
    const startX = -X_LOOP_LIMIT + ((idx * 119) % (X_LOOP_LIMIT * 2));
    mesh.position.set(startX, -0.15, cfg.laneCoord);
    mesh.rotation.y = cfg.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
  } else {
    const startZ = -Z_LOOP_LIMIT + ((idx * 101) % (Z_LOOP_LIMIT * 2));
    mesh.position.set(cfg.laneCoord, -0.15, startZ);
    mesh.rotation.y = cfg.dir > 0 ? 0 : Math.PI;
  }
  scene.add(mesh);
  trucks.push({ ...cfg, mesh });
});

const gateTruckIn = createTruck(0xdc2626, 0x2563eb);
gateTruckIn.rotation.y = -Math.PI / 2;
gateTruckIn.position.set(170, 0, 29);
scene.add(gateTruckIn);

const gateTruckOut = createTruck(0x1e8e5a, 0xf4b400);
gateTruckOut.rotation.y = Math.PI / 2;
gateTruckOut.position.set(126, 0, 39);
scene.add(gateTruckOut);

// ==========================================
// 6. سوله، ریل و واگن، ساختمان‌ها
// ==========================================
function createCorrugatedRoofTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5b6675';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 4, 256);
  }
  ctx.fillStyle = 'rgba(224,242,254,0.55)';
  ctx.fillRect(0, 56, 256, 22);
  ctx.fillRect(0, 178, 256, 22);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

function buildWarehouseAndRail() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(84, 9.5, 20),
    new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.68, metalness: 0.12 })
  );
  body.position.y = 4.75;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const ribMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(84.4, 1.4, 20.4), ribMat);
  plinth.position.y = 0.7;
  g.add(plinth);

  for (let x = -40; x <= 40; x += 8) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9.6, 20.5), ribMat);
    pilaster.position.set(x, 4.8, 0);
    g.add(pilaster);
  }

  const roofMat = new THREE.MeshStandardMaterial({ map: createCorrugatedRoofTexture(), roughness: 0.55, metalness: 0.35 });
  const roofSlope1 = new THREE.Mesh(new THREE.BoxGeometry(86.4, 0.7, 12.2), roofMat);
  roofSlope1.position.set(0, 10.7, -5.2);
  roofSlope1.rotation.x = 0.16;
  roofSlope1.castShadow = true;
  g.add(roofSlope1);

  const roofSlope2 = new THREE.Mesh(new THREE.BoxGeometry(86.4, 0.7, 12.2), roofMat);
  roofSlope2.position.set(0, 10.7, 5.2);
  roofSlope2.rotation.x = -0.16;
  roofSlope2.castShadow = true;
  g.add(roofSlope2);

  for (let i = -30; i <= 30; i += 15) {
    const door = new THREE.Mesh(new THREE.BoxGeometry(6.2, 5.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.5 }));
    door.position.set(i, 2.7, -10.05);
    g.add(door);
    const hazard = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 0.56), new THREE.MeshBasicMaterial({ color: 0xf4b400 }));
    hazard.position.set(i, 5.35, -10.05);
    g.add(hazard);
  }

  const sign = createTextSprite('سوله', '#fff', '#1e293b', 1.35);
  sign.position.set(0, 15.2, 0);
  g.add(sign);
  g.position.set(-76, 0, 78);
  scene.add(g);

  const railZ = 100;
  const railMat = new THREE.MeshStandardMaterial({ color: 0x52525b, metalness: 0.85, roughness: 0.25 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x573c28, roughness: 0.92 });
  [-1.2, 1.2].forEach(o => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(306, 0.28, 0.22), railMat);
    r.position.set(0, 0.22, railZ + o);
    scene.add(r);
  });
  for (let x = -150; x <= 150; x += 2.2) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 3.4), sleeperMat);
    s.position.set(x, 0.07, railZ);
    scene.add(s);
  }
  const wagonColors = [0x92400e, 0x334155, 0x991b1b, 0x3f6212];
  for (let i = 0; i < 9; i++) {
    const w = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(19, 0.9, 3.6), new THREE.MeshStandardMaterial({ color: 0x27272a }));
    deck.position.y = 1.1;
    deck.castShadow = true;
    w.add(deck);

    const box = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.8, 3.1), new THREE.MeshStandardMaterial({ color: wagonColors[i % wagonColors.length], roughness: 0.7 }));
    box.position.y = 2.95;
    box.castShadow = true;
    w.add(box);

    [-7.5, -5.5, 5.5, 7.5].forEach(cx => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 3.9, 10), new THREE.MeshStandardMaterial({ color: 0x09090b, metalness: 0.7 }));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(cx, 0.55, 0);
      w.add(wheel);
    });
    w.position.set(-124 + i * 31, 0, railZ);
    scene.add(w);
  }
}
buildWarehouseAndRail();

function buildBuildings() {
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.18, metalness: 0.65 });

  const admin = new THREE.Group();
  const aBody = new THREE.Mesh(new THREE.BoxGeometry(28, 11, 14), wallMat);
  aBody.position.y = 5.5;
  aBody.castShadow = true;
  admin.add(aBody);
  const aRoof = new THREE.Mesh(new THREE.BoxGeometry(29, 0.9, 15), roofMat);
  aRoof.position.y = 11.4;
  admin.add(aRoof);
  const aWin = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 0.3), glassMat);
  aWin.position.set(0, 6.2, -7.05);
  admin.add(aWin);
  const aSign = createTextSprite('ساختمان اداری', '#fff', '#0f172a', 1.1);
  aSign.position.set(0, 14.5, 0);
  admin.add(aSign);
  admin.position.set(112, 0, 92);
  scene.add(admin);

  const gate = new THREE.Group();
  const accessRoad = new THREE.Mesh(new THREE.PlaneGeometry(52, 28), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 }));
  accessRoad.rotation.x = -Math.PI / 2;
  accessRoad.position.set(-4, 0.04, 0);
  gate.add(accessRoad);

  const booth = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 4.5), wallMat);
  booth.position.set(2, 2.6, 0);
  booth.castShadow = true;
  gate.add(booth);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 30), roofMat);
  canopy.position.set(2, 7.6, 0);
  canopy.castShadow = true;
  gate.add(canopy);

  [[-3.5, -13], [7.5, -13], [-3.5, 13], [7.5, 13]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.5, 1.1), wallMat);
    col.position.set(px, 3.75, pz);
    gate.add(col);
  });

  const barMat = new THREE.MeshStandardMaterial({ color: 0xdc2626 });
  const barIn = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 7), barMat);
  barIn.position.set(6, 2.2, -7.5);
  gate.add(barIn);

  const gSign = createTextSprite('گیت ورود و خروج', '#fff', '#b91c1c', 1.15);
  gSign.position.set(2, 11.5, 0);
  gate.add(gSign);

  gate.position.set(WALL_W / 2 - 4, 0, 28);
  scene.add(gate);

  const scaleStation = new THREE.Group();
  const scaleDeck = new THREE.Mesh(new THREE.BoxGeometry(28, 0.55, 8.5), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.5 }));
  scaleDeck.position.set(-4, 0.28, 0);
  scaleDeck.receiveShadow = true;
  scaleStation.add(scaleDeck);

  const borderMat = new THREE.MeshBasicMaterial({ color: 0xf4b400 });
  [-4.2, 4.2].forEach(bz => {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(28, 0.35), borderMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.set(-4, 0.57, bz);
    scaleStation.add(strip);
  });

  const scaleOffice = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 8), wallMat);
  scaleOffice.position.set(17, 2.6, 0);
  scaleOffice.castShadow = true;
  scaleStation.add(scaleOffice);

  const scaleRoof = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.8, 9.2), roofMat);
  scaleRoof.position.set(17, 5.6, 0);
  scaleStation.add(scaleRoof);

  const scaleWin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.6, 6.2), glassMat);
  scaleWin.position.set(10.9, 3.1, 0);
  scaleStation.add(scaleWin);

  const scaleSign = createTextSprite('ساختمان باسکول', '#fff', '#1d4ed8', 1.0);
  scaleSign.position.set(6, 10.2, 0);
  scaleStation.add(scaleSign);

  scaleStation.position.set(22, 0, 80);
  scene.add(scaleStation);

  const security = new THREE.Group();
  const sBody = new THREE.Mesh(new THREE.BoxGeometry(18, 6.2, 11), wallMat);
  sBody.position.y = 3.1;
  sBody.castShadow = true;
  sBody.receiveShadow = true;
  security.add(sBody);

  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(19.5, 0.85, 12.5), roofMat);
  sRoof.position.y = 6.6;
  security.add(sRoof);

  const sWin = new THREE.Mesh(new THREE.BoxGeometry(14, 2.8, 0.3), glassMat);
  sWin.position.set(0, 3.6, -5.55);
  security.add(sWin);

  const sSign = createTextSprite('ساختمان حراست', '#fff', '#991b1b', 0.95);
  sSign.position.set(0, 10.2, 0);
  security.add(sSign);

  security.position.set(112, 0, 62);
  scene.add(security);

  const fueling = new THREE.Group();
  const fPad = new THREE.Mesh(new THREE.PlaneGeometry(24, 34), new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.9 }));
  fPad.rotation.x = -Math.PI / 2;
  fPad.position.set(0, 0.05, 0);
  fueling.add(fPad);

  const fCanopy = new THREE.Mesh(new THREE.BoxGeometry(16, 1.1, 24), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.55 }));
  fCanopy.position.set(0, 7.2, 0);
  fCanopy.castShadow = true;
  fueling.add(fCanopy);

  [[-6.5, -10], [6.5, -10], [-6.5, 10], [6.5, 10]].forEach(([px, pz]) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.0, 1.1), wallMat);
    col.position.set(px, 3.5, pz);
    fueling.add(col);
  });

  const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf4b400, roughness: 0.45 });
  [-6, 6].forEach(pz => {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 3.2), pumpMat);
    pump.position.set(0, 1.6, pz);
    pump.castShadow = true;
    fueling.add(pump);
  });

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 12, 14),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.45, roughness: 0.5 })
  );
  tank.rotation.x = Math.PI / 2;
  tank.position.set(-14, 3.4, 0);
  tank.castShadow = true;
  fueling.add(tank);

  const fSign = createTextSprite('محل سوخت‌گیری تریلی', '#fff', '#b45309', 1.0);
  fSign.position.set(0, 11.2, 0);
  fueling.add(fSign);

  fueling.position.set(-136, 0, -18);
  scene.add(fueling);
}
buildBuildings();

// ==========================================
// 7. یاردهای ۱۴ گانه + PTG + Atlas اختصاصی سقف و ۴ جهت
// ==========================================
const C_LEN = 4.6;
const C_H   = 2.52;
const C_WID = 2.45;
const ROW_GAP = 0.72;
const STACK_GAP = 0.35;
const TIER_GAP = 0.14;

const YARDS_CONFIG = {
  PTI: { x: -78, z: -72, label: 'PTI' },
  PTJ: { x: -78, z: -51, label: 'PTJ' },
  PTK: { x: -78, z: -30, label: 'PTK' },
  PTL: { x: -78, z:  -9, label: 'PTL' },
  PTM: { x: -78, z:  12, label: 'PTM' },
  PTN: { x: -78, z:  33, label: 'PTN' },
  PTF: { x:  38, z: -72, label: 'PTF' },
  PTE: { x:  38, z: -51, label: 'PTE' },
  PTD: { x:  38, z: -30, label: 'PTD' },
  PTC: { x:  38, z:  -9, label: 'PTC' },
  PTB: { x:  38, z:  12, label: 'PTB' },
  PTA: { x:  38, z:  33, label: 'PTA' },
  PTO: { x: -78, z:  56, label: 'PTO' },
  PTQ: { x:  22, z:  56, label: 'PTQ' },
  PTG: { x:   0, z: -101.5, label: 'PTG (بارگیری)', isException: true, rowsCount: 4 }
};

function getRowX(cfg, rowNum) {
  const step = C_LEN + ROW_GAP;
  return cfg.x + (rowNum - 6.5) * step;
}

const yardSigns = {};
const yardCounts = {};
const containerGroup = new THREE.Group();
scene.add(containerGroup);
const containerRecords = {};
let highlightMesh = null;
let highlightBeam = null;
let highlightDoorArrow = null;
let workerGuideLine = null;
let workerTargetRing = null;
let ptgPadMesh = null;

function initYards() {
  Object.keys(YARDS_CONFIG).forEach(code => {
    const cfg = YARDS_CONFIG[code];
    yardCounts[code] = 0;

    const bg = cfg.isException ? '#78350f' : '#1e3a8a';
    const sprite = createTextSprite(`${cfg.label} : 0`, '#fff', bg, cfg.isException ? 1.05 : 0.85);
    sprite.position.set(cfg.x, cfg.isException ? 9.5 : 14.8, cfg.z - 7.5);
    scene.add(sprite);
    yardSigns[code] = sprite;

    if (!cfg.isException) {
      const step = C_LEN + ROW_GAP;
      const padWidth = step * 12 + 2.0;
      const padDepth = 15.5;

      const pad = new THREE.Mesh(
        new THREE.PlaneGeometry(padWidth, padDepth),
        new THREE.MeshStandardMaterial({ map: createAsphaltTexture('#3d4550', 0.08, 8, 3), roughness: 0.92 })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(cfg.x, 0.03, cfg.z);
      pad.receiveShadow = true;
      scene.add(pad);

      const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
      for (let i = 0; i <= 12; i++) {
        const lineX = cfg.x + (i - 6) * step;
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.14, padDepth - 1.2), lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(lineX, 0.045, cfg.z);
        scene.add(line);
      }

      for (let r = 1; r <= 12; r++) {
        const rx = getRowX(cfg, r);
        const num = createTextSprite(String(r), '#fde047', '#0f172a', 0.19);
        num.position.set(rx, 0.65, cfg.z + padDepth / 2 + 1.15);
        scene.add(num);
      }
    } else {
      ptgPadMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(WALL_W - 16, 15.5),
        new THREE.MeshStandardMaterial({ map: createAsphaltTexture('#57534e', 0.09, 18, 2), roughness: 0.94 })
      );
      ptgPadMesh.rotation.x = -Math.PI / 2;
      ptgPadMesh.position.set(cfg.x, 0.03, cfg.z);
      ptgPadMesh.receiveShadow = true;
      scene.add(ptgPadMesh);
    }
  });
}
initYards();

function updateYardSign(code) {
  const cfg = YARDS_CONFIG[code];
  const old = yardSigns[code];
  if (!old) return;
  const bg = cfg.isException ? '#78350f' : '#1e3a8a';
  const canvas = old.material.map.image;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 110);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 102);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${cfg.label} : ${yardCounts[code]}`, 256, 55);
  old.material.map.needsUpdate = true;
}

function getShipperColor(shipper) {
  const s = String(shipper || '').trim();
  if (s.includes('مهاباد')) return '#f2be14';
  if (s.includes('کرمانشاه')) return '#22a666';
  if (s.includes('لرستان')) return '#3b82f6';
  if (s.includes('کردستان')) return '#8358f5';
  if (s.includes('میاندوآب')) return '#e2e8f0';
  return '#94a3b8';
}

function parsePosition(pos) {
  if (!pos) return null;
  const clean = String(pos).trim().toUpperCase();
  let m = clean.match(/^(PT[A-Q])[-_\s]*(\d+)/);
  if (m) return { yard: m[1], row: parseInt(m[2], 10) };
  m = clean.match(/^([A-Q])[-_\s]*(\d+)/);
  if (m) return { yard: 'PT' + m[1], row: parseInt(m[2], 10) };
  return null;
}

function splitLiftoffDate(val) {
  const s = String(val ?? '').trim();
  if (!s) return { date: '', time: '' };
  const parts = s.split(/\s+/);
  return { date: parts[0] || '', time: parts.slice(1).join(' ') || '' };
}

function createMetalTextures() {
  const cBump = document.createElement('canvas');
  cBump.width = 256;
  cBump.height = 256;
  const bCtx = cBump.getContext('2d');

  const cRough = document.createElement('canvas');
  cRough.width = 256;
  cRough.height = 256;
  const rCtx = cRough.getContext('2d');

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 8) {
    const g = bCtx.createLinearGradient(x, 0, x + 8, 0);
    g.addColorStop(0.0, '#2a2a2a');
    g.addColorStop(0.35, '#e8e8e8');
    g.addColorStop(0.65, '#ffffff');
    g.addColorStop(1.0, '#2a2a2a');
    bCtx.fillStyle = g;
    bCtx.fillRect(x, 14, 8, 228);
    rCtx.fillStyle = x % 16 === 0 ? '#4d4d4d' : '#8e8e8e';
    rCtx.fillRect(x, 14, 4, 228);
  }

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);

  const roughnessMap = new THREE.CanvasTexture(cRough);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 1);
  return { bumpMap, roughnessMap };
}

const metalMaps = createMetalTextures();
const sharedContainerGeo = new THREE.BoxGeometry(C_LEN, C_H, C_WID);
const sharedContainerMat = new THREE.MeshStandardMaterial({
  metalness: 0.28,
  roughness: 0.48,
  bumpMap: metalMaps.bumpMap,
  bumpScale: 0.07,
  roughnessMap: metalMaps.roughnessMap
});
const rimGeo = new THREE.BoxGeometry(C_LEN + 0.05, 0.14, C_WID + 0.05);
const rimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.32 });

// Atlas اختصاصی + InstancedBufferAttribute
const ATLAS_COLS = 8;
const ATLAS_ROWS = 8;
const TILE_W = 256;
const TILE_H = 128;

let activeAtlasTextures = [];
let activeAtlasMaterials = [];

function disposeLabelAtlas() {
  activeAtlasTextures.forEach(t => t.dispose());
  activeAtlasMaterials.forEach(m => m.dispose());
  activeAtlasTextures = [];
  activeAtlasMaterials = [];
}

function buildLabelAtlases(records) {
  disposeLabelAtlas();
  const keyToSlot = new Map();
  const canvases = [];
  let ctx = null, canvas = null, slotInPage = 0;
  const pageCapacity = ATLAS_COLS * ATLAS_ROWS;

  function ensureCanvas() {
    if (!ctx || slotInPage >= pageCapacity) {
      canvas = document.createElement('canvas');
      canvas.width = ATLAS_COLS * TILE_W;
      canvas.height = ATLAS_ROWS * TILE_H;
      ctx = canvas.getContext('2d');
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      canvases.push(canvas);
      slotInPage = 0;
    }
  }

  const recordSlots = new Array(records.length);
  records.forEach((rec, idx) => {
    const key = `${rec.color}__${rec.cNo}`;
    if (keyToSlot.has(key)) {
      recordSlots[idx] = keyToSlot.get(key);
      return;
    }
    ensureCanvas();
    const pageIdx = canvases.length - 1;
    const col = slotInPage % ATLAS_COLS;
    const row = Math.floor(slotInPage / ATLAS_COLS);
    const x = col * TILE_W;
    const y = row * TILE_H;

    ctx.fillStyle = rec.color;
    ctx.fillRect(x, y, TILE_W, TILE_H);

    const padX = 12, padY = 22;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + padX, y + padY, TILE_W - padX * 2, TILE_H - padY * 2);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + padX, y + padY, TILE_W - padX * 2, TILE_H - padY * 2);

    const text = String(rec.cNo || '').trim();
    let fontSize = 30;
    ctx.font = `700 ${fontSize}px Tahoma, Arial, sans-serif`;
    const maxW = TILE_W - padX * 2 - 14;
    const mw = ctx.measureText(text).width;
    if (mw > maxW && mw > 0) {
      fontSize = Math.max(13, Math.floor(fontSize * (maxW / mw)));
      ctx.font = `700 ${fontSize}px Tahoma, Arial, sans-serif`;
    }
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + TILE_W / 2, y + TILE_H / 2 + 1);

    const uScale = 1 / ATLAS_COLS;
    const vScale = 1 / ATLAS_ROWS;
    const slot = { pageIdx, uMin: col * uScale, vMin: 1 - (row + 1) * vScale, uScale, vScale };
    keyToSlot.set(key, slot);
    recordSlots[idx] = slot;
    slotInPage++;
  });

  activeAtlasTextures = canvases.map(c => {
    const tex = new THREE.CanvasTexture(c);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  });

  activeAtlasMaterials = activeAtlasTextures.map((tex, i) => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2
    });
    mat.customProgramCacheKey = () => `atlas-instanced-uv-${i}`;
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 aUvRect;\nvarying vec4 vUvRect;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvRect = aUvRect;\n#ifdef USE_UV\nvUv = aUvRect.xy + vUv * aUvRect.zw;\n#endif');
    };
    return mat;
  });

  return recordSlots;
}

function createInstancedFace(geo, mat, matrices, uvRects) {
  const count = matrices.length;
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.renderOrder = 3;
  inst.frustumCulled = false;
  inst.geometry = geo.clone();
  inst.geometry.setAttribute('aUvRect', new THREE.InstancedBufferAttribute(uvRects, 4));
  for (let i = 0; i < count; i++) inst.setMatrixAt(i, matrices[i]);
  inst.instanceMatrix.needsUpdate = true;
  return inst;
}

// ==========================================
// مسیریابی کریدوری خط قرمز
// ==========================================
const CORRIDOR_Z_LANES = [-114, -84, -61.5, -40.5, -19.5, 1.5, 22.5, 44.5, 67.5, 89];
const CORRIDOR_X_LANES = [-122, -78, -20, 38, 86, 124];
let workerPathQueue = [], workerTargetLookPos = null, workerArriving = false;

function nearestValue(arr, v) {
  let best = arr[0], bestDist = Math.abs(v - best);
  for (let i = 1; i < arr.length; i++) {
    const d = Math.abs(v - arr[i]);
    if (d < bestDist) { bestDist = d; best = arr[i]; }
  }
  return best;
}

function clampToYard(x, z) {
  return { x: Math.max(-WALL_W / 2 + 4, Math.min(WALL_W / 2 - 4, x)), z: Math.max(-WALL_D / 2 + 4, Math.min(WALL_D / 2 - 4, z)) };
}

function computeCorridorPath(startPos, targetPos) {
  const s = clampToYard(startPos.x, startPos.z);
  const standRaw = clampToYard(targetPos.x + C_LEN / 2 + 3.4, targetPos.z);
  const laneZ1 = nearestValue(CORRIDOR_Z_LANES, s.z);
  const laneX  = nearestValue(CORRIDOR_X_LANES, standRaw.x);
  const laneZ2 = nearestValue(CORRIDOR_Z_LANES, standRaw.z);
  const rawPts = [
    new THREE.Vector3(s.x, 0.35, s.z),
    new THREE.Vector3(s.x, 0.35, laneZ1),
    new THREE.Vector3(laneX, 0.35, laneZ1),
    new THREE.Vector3(laneX, 0.35, laneZ2),
    new THREE.Vector3(standRaw.x, 0.35, laneZ2),
    new THREE.Vector3(standRaw.x, 0.35, standRaw.z)
  ];
  const cleanPts = [];
  rawPts.forEach(p => {
    const prev = cleanPts[cleanPts.length - 1];
    if (!prev || prev.distanceTo(p) > 0.6) cleanPts.push(p);
  });
  return { points: cleanPts, standPos: standRaw };
}

function clearWorkerGuide() {
  if (workerGuideLine) { scene.remove(workerGuideLine); workerGuideLine.geometry.dispose(); workerGuideLine.material.dispose(); workerGuideLine = null; }
  if (workerTargetRing) { scene.remove(workerTargetRing); workerTargetRing.geometry.dispose(); workerTargetRing.material.dispose(); workerTargetRing = null; }
}

function clearHighlight() {
  if (highlightMesh) { containerGroup.remove(highlightMesh); highlightMesh = null; }
  if (highlightBeam) { scene.remove(highlightBeam); highlightBeam = null; }
  if (highlightDoorArrow) { scene.remove(highlightDoorArrow); highlightDoorArrow = null; }
  workerPathQueue = []; workerArriving = false; workerTargetLookPos = null;
  clearWorkerGuide();
}

function buildWorkerGuideToContainer(targetPos) {
  clearWorkerGuide();
  const startVec = isWorkerMode ? new THREE.Vector3(camera.position.x, 0.35, camera.position.z) : new THREE.Vector3(WORKER_START_POS.x, 0.35, WORKER_START_POS.z);
  const { points, standPos } = computeCorridorPath(startVec, targetPos);
  workerGuideLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xff0000 }));
  scene.add(workerGuideLine);
  workerTargetRing = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.8, 28), new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }));
  workerTargetRing.rotation.x = -Math.PI / 2;
  workerTargetRing.position.set(standPos.x, 0.22, standPos.z);
  scene.add(workerTargetRing);
  if (isWorkerMode) {
    workerPathQueue = points.slice(1).map(p => new THREE.Vector3(p.x, 3.6, p.z));
    workerTargetLookPos = targetPos.clone();
    workerArriving = workerPathQueue.length > 0;
  }
}

function normalizeRow(raw) {
  const map = {};
  Object.keys(raw).forEach(k => { map[k.trim().toLowerCase().replace(/[\s_-]+/g, '')] = raw[k]; });
  return {
    SHIPPER: map['shipper'] ?? map['صاحبکالا'] ?? '',
    Position: map['position'] ?? map['yard'] ?? map['مکان'] ?? '',
    ContainerNo: map['containerno'] ?? map['container'] ?? map['شمارهکانتینر'] ?? '',
    LiftoffDate: map['liftoffdate'] ?? map['entrydate'] ?? map['تاریخورود'] ?? '',
    BookingNo: map['bookingno'] ?? map['booking'] ?? map['شمارهبوکینگ'] ?? '',
    AcceptanceCommodity: map['acceptancecommodity'] ?? map['commodity'] ?? map['نامکالا'] ?? ''
  };
}

function renderContainers(rawRows) {
  while (containerGroup.children.length > 0) {
    const child = containerGroup.children[0];
    if (child.geometry && child.geometry !== sharedContainerGeo && child.geometry !== rimGeo) child.geometry.dispose();
    containerGroup.remove(child);
  }
  Object.keys(containerRecords).forEach(k => delete containerRecords[k]);
  Object.keys(yardCounts).forEach(k => { yardCounts[k] = 0; });
  clearHighlight();

  const normalized = rawRows.map(normalizeRow).filter(item => String(item.ContainerNo).trim() !== '');
  const ptgRows = normalized.filter(item => { const p = parsePosition(item.Position); return p && p.yard === 'PTG'; });
  const ptgRowsCount = 4;
  const ptgPerRow = Math.max(1, Math.ceil(ptgRows.length / ptgRowsCount));
  const ptgStepX = ptgPerRow > 1 ? Math.min(C_LEN + 0.35, (WALL_W - 22) / (ptgPerRow - 1)) : C_LEN;
  const ptgStepZ = C_WID + 0.65;

  if (ptgPadMesh && ptgRows.length > 0) {
    ptgPadMesh.geometry.dispose();
    ptgPadMesh.geometry = new THREE.PlaneGeometry(Math.min(WALL_W - 14, Math.max(80, (ptgPerRow - 1) * ptgStepX + C_LEN + 6)), ptgRowsCount * ptgStepZ + 4);
  }

  const slotTracker = {}, validPlacements = [];
  let totalMain = 0, skippedInvalid = 0, skippedFull = 0, ptgIdx = 0;

  normalized.forEach(item => {
    const cNo = String(item.ContainerNo).trim();
    const parsed = parsePosition(item.Position);
    if (!parsed || !YARDS_CONFIG[parsed.yard]) { skippedInvalid++; return; }
    const yardCode = parsed.yard, cfg = YARDS_CONFIG[yardCode], hexColor = getShipperColor(item.SHIPPER);
    let x, y, z;
    if (cfg.isException) {
      const rowIdx = Math.floor(ptgIdx / ptgPerRow), colIdx = ptgIdx % ptgPerRow;
      x = cfg.x - ((ptgPerRow - 1) * ptgStepX) / 2 + colIdx * ptgStepX;
      z = cfg.z - ((ptgRowsCount - 1) * ptgStepZ) / 2 + rowIdx * ptgStepZ;
      y = C_H / 2;
      ptgIdx++;
    } else {
      const rowNum = Math.min(Math.max(parsed.row || 1, 1), 12);
      const key = `${yardCode}_${rowNum}`;
      const idx = slotTracker[key] || 0;
      if (idx >= 20) { skippedFull++; return; }
      slotTracker[key] = idx + 1;
      x = getRowX(cfg, rowNum);
      z = cfg.z - 5.2 + Math.floor(idx / 4) * (C_WID + STACK_GAP);
      y = C_H / 2 + (idx % 4) * (C_H + TIER_GAP);
      totalMain++;
    }
    yardCounts[yardCode]++;
    const { date: entryDate, time: entryTime } = splitLiftoffDate(item.LiftoffDate);
    const record = { pos: new THREE.Vector3(x, y, z), color: hexColor, cNo, shipper: item.SHIPPER, commodity: String(item.AcceptanceCommodity || '').trim(), bookingNo: String(item.BookingNo || '').trim(), entryDate, entryTime, posStr: item.Position };
    validPlacements.push(record);
    containerRecords[cNo.toUpperCase()] = record;
  });

  if (validPlacements.length > 0) {
    const count = validPlacements.length;
    const instanced = new THREE.InstancedMesh(sharedContainerGeo, sharedContainerMat, count);
    instanced.castShadow = true; instanced.receiveShadow = true; instanced.renderOrder = 0;
    const rimTop = new THREE.InstancedMesh(rimGeo, rimMat, count);
    const rimBot = new THREE.InstancedMesh(rimGeo, rimMat, count);
    const dummy = new THREE.Object3D(), tmpColor = new THREE.Color();

    validPlacements.forEach((p, i) => {
      dummy.position.copy(p.pos); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      instanced.setMatrixAt(i, dummy.matrix);
      tmpColor.set(p.color); instanced.setColorAt(i, tmpColor);
      dummy.position.set(p.pos.x, p.pos.y + C_H / 2 - 0.05, p.pos.z); dummy.updateMatrix(); rimTop.setMatrixAt(i, dummy.matrix);
      dummy.position.set(p.pos.x, p.pos.y - C_H / 2 + 0.05, p.pos.z); dummy.updateMatrix(); rimBot.setMatrixAt(i, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
    rimTop.instanceMatrix.needsUpdate = true; rimBot.instanceMatrix.needsUpdate = true;
    containerGroup.add(instanced, rimTop, rimBot);

    const recordSlots = buildLabelAtlases(validPlacements);
    const longGeo  = new THREE.PlaneGeometry(C_LEN * 0.9, C_H * 0.42);
    const shortGeo = new THREE.PlaneGeometry(C_WID * 0.9, C_H * 0.42);
    const topGeo   = new THREE.PlaneGeometry(C_LEN * 0.88, C_WID * 0.78);
    const eps = 0.06;
    const buckets = new Map();

    validPlacements.forEach((p, idx) => {
      const slot = recordSlots[idx];
      if (!buckets.has(slot.pageIdx)) buckets.set(slot.pageIdx, { front: [], back: [], east: [], west: [], top: [], uvs: [] });
      const b = buckets.get(slot.pageIdx);
      b.front.push(new THREE.Matrix4().compose(new THREE.Vector3(p.pos.x, p.pos.y, p.pos.z + C_WID / 2 + eps), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      b.back.push(new THREE.Matrix4().compose(new THREE.Vector3(p.pos.x, p.pos.y, p.pos.z - C_WID / 2 - eps), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI, 0)), new THREE.Vector3(1, 1, 1)));
      b.east.push(new THREE.Matrix4().compose(new THREE.Vector3(p.pos.x + C_LEN / 2 + eps, p.pos.y, p.pos.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1)));
      b.west.push(new THREE.Matrix4().compose(new THREE.Vector3(p.pos.x - C_LEN / 2 - eps, p.pos.y, p.pos.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.PI / 2, 0)), new THREE.Vector3(1, 1, 1)));
      b.top.push(new THREE.Matrix4().compose(new THREE.Vector3(p.pos.x, p.pos.y + C_H / 2 + eps, p.pos.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)));
      b.uvs.push(slot.uMin, slot.vMin, slot.uScale, slot.vScale);
    });

    buckets.forEach((b, pageIdx) => {
      const mat = activeAtlasMaterials[pageIdx], uvArr = new Float32Array(b.uvs);
      containerGroup.add(
        createInstancedFace(longGeo, mat, b.front, uvArr),
        createInstancedFace(longGeo, mat, b.back, uvArr),
        createInstancedFace(shortGeo, mat, b.east, uvArr),
        createInstancedFace(shortGeo, mat, b.west, uvArr),
        createInstancedFace(topGeo, mat, b.top, uvArr)
      );
    });
    longGeo.dispose(); shortGeo.dispose(); topGeo.dispose();
  }

  Object.keys(yardCounts).forEach(k => updateYardSign(k));
  document.getElementById('total-count').textContent = `${totalMain} / ۲۸۸۰`;
  const logEl = document.getElementById('import-log');
  logEl.innerHTML = (skippedInvalid || skippedFull)
    ? `<span style="color:#b45309">نامعتبر: ${skippedInvalid} | ظرفیت پر: ${skippedFull}</span>`
    : `<span style="color:#15803d">همه رکوردهای معتبر (${validPlacements.length} کانتینر) چیده شدند.</span>`;
}

document.getElementById('excel-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const statusEl = document.getElementById('search-status');
  statusEl.textContent = 'در حال پردازش فایل اکسل...';
  statusEl.style.color = '#0f172a';
  const reader = new FileReader();
  reader.onload = (ev) => {
    setTimeout(() => {
      const wb = XLSX.read(new Uint8Array(ev.target.result), { type: 'array' });
      const json = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
      renderContainers(json);
      statusEl.textContent = `فایل "${file.name}" (${json.length} ردیف) بارگذاری شد.`;
      statusEl.style.color = '#15803d';
    }, 20);
  };
  reader.readAsArrayBuffer(file);
});

renderContainers([
  { ContainerNo: 'AMFU878933-1', Position: 'PTG-1-1-1', LiftoffDate: '1405/10/03 12:47', Shipper: 'پلیمر کرمانشاه', BookingNo: '051691-J-KRPC', AcceptanceCommodity: 'پلی اتیلن گرید BG-HD9450 F(EX5)-P' },
  { ContainerNo: 'APHU624393-5', Position: 'PTK-8-1-1', LiftoffDate: '1405/09/21 15:49', Shipper: 'پتروشیمی کردستان', BookingNo: '051548-J-KOPC', AcceptanceCommodity: 'پلی اتیلن گرید BG-LD2420E02-P' },
  { ContainerNo: 'APHU666079-6', Position: 'PTO-3-1-1', LiftoffDate: '1405/07/19 16:20', Shipper: 'پتروشیمی مهاباد', BookingNo: '051145-R-MAPC', AcceptanceCommodity: 'پلی اتیلن گرید BG-LL22B02-P' }
]);

// ==========================================
// 8. جستجو و هایلایت
// ==========================================
function updateSearchDetails(target) {
  const statusEl = document.getElementById('search-status');
  const commodityEl = document.getElementById('commodity-status');
  const bookingEl = document.getElementById('booking-status');
  const entryDateEl = document.getElementById('entry-date-status');
  const entryTimeEl = document.getElementById('entry-time-status');
  if (!target) {
    statusEl.textContent = 'کانتینر پیدا نشد!'; statusEl.style.color = '#dc2626';
    [commodityEl, bookingEl, entryDateEl, entryTimeEl].forEach(el => { if (el) el.textContent = ''; });
    return;
  }
  statusEl.textContent = `یافت شد: ${target.posStr} (${target.shipper})`; statusEl.style.color = '#dc2626';
  if (commodityEl) commodityEl.textContent = `نام کالا: ${target.commodity || 'ثبت نشده'}`;
  if (bookingEl) bookingEl.textContent = `شماره بوکینگ: ${target.bookingNo || 'ثبت نشده'}`;
  if (entryDateEl) entryDateEl.textContent = `تاریخ ورود: ${target.entryDate || 'ثبت نشده'}`;
  if (entryTimeEl) entryTimeEl.textContent = `ساعت ورود: ${target.entryTime || 'ثبت نشده'}`;
}

function searchContainer() {
  const q = document.getElementById('search-input').value.trim().toUpperCase();
  clearHighlight();
  const target = containerRecords[q];
  updateSearchDetails(target);
  if (!target) return;

  const group = new THREE.Group();
  group.position.copy(target.pos);
  const wireBox = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(C_LEN + 0.22, C_H + 0.22, C_WID + 0.22)),
    new THREE.LineBasicMaterial({ color: 0xff0000 })
  );
  group.add(wireBox);
  highlightMesh = group;
  containerGroup.add(highlightMesh);

  const arrowGroup = new THREE.Group();
  const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
  arrowCone.rotation.z = Math.PI;
  arrowGroup.add(arrowCone);
  arrowGroup.position.set(target.pos.x + C_LEN / 2 + 0.32, target.pos.y + 0.35, target.pos.z);
  highlightDoorArrow = arrowGroup;
  scene.add(highlightDoorArrow);

  highlightBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 48, 12), new THREE.MeshBasicMaterial({ color: 0xff1e1e, transparent: true, opacity: 0.85 }));
  highlightBeam.position.set(target.pos.x, target.pos.y + 25, target.pos.z);
  scene.add(highlightBeam);

  if (!isWorkerMode) {
    setOrbitMode();
    controls.target.copy(target.pos);
    camera.position.set(target.pos.x + 11, target.pos.y + 7, target.pos.z + 11);
    controls.update();
  }
  buildWorkerGuideToContainer(target.pos);
}
document.getElementById('search-btn').addEventListener('click', searchContainer);
document.getElementById('search-input').addEventListener('keydown', e => { if (e.key === 'Enter') searchContainer(); });

// ==========================================
// 9. حالت گشت‌زنی و انیمیشن
// ==========================================
const WORKER_START_POS = new THREE.Vector3(-20, 0, 12);
let isWorkerMode = false, yaw = Math.PI, pitch = -0.05, isDraggingLook = false, prevMouse = { x: 0, y: 0 };
const orbitBtn = document.getElementById('mode-orbit'), workerBtn = document.getElementById('mode-worker');

function setOrbitMode() { isWorkerMode = false; controls.enabled = true; orbitBtn.classList.add('active'); workerBtn.classList.remove('active'); }
function setWorkerMode() { isWorkerMode = true; controls.enabled = false; workerBtn.classList.add('active'); orbitBtn.classList.remove('active'); camera.position.set(WORKER_START_POS.x, 3.6, WORKER_START_POS.z); yaw = Math.PI; pitch = -0.04; }
orbitBtn.addEventListener('click', setOrbitMode);
workerBtn.addEventListener('click', setWorkerMode);
document.getElementById('reset-cam').addEventListener('click', () => { setOrbitMode(); camera.position.copy(DEFAULT_CAM_POS); controls.target.copy(DEFAULT_TARGET); controls.update(); });

renderer.domElement.addEventListener('mousedown', e => { if (!isWorkerMode) return; isDraggingLook = true; prevMouse = { x: e.clientX, y: e.clientY }; });
window.addEventListener('mouseup', () => { isDraggingLook = false; });
window.addEventListener('mousemove', e => {
  if (!isWorkerMode || !isDraggingLook) return;
  yaw -= (e.clientX - prevMouse.x) * 0.005;
  pitch = Math.max(-0.7, Math.min(0.7, pitch - (e.clientY - prevMouse.y) * 0.005));
  prevMouse = { x: e.clientX, y: e.clientY };
});

const keys = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { workerArriving = false; workerPathQueue = []; }
  if (k === 'r') { setOrbitMode(); camera.position.copy(DEFAULT_CAM_POS); controls.target.copy(DEFAULT_TARGET); controls.update(); }
});
window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });

function updateWorkerAutoGuide() {
  if (!isWorkerMode || !workerArriving || workerPathQueue.length === 0) return;
  const nextWp = workerPathQueue[0], curr = new THREE.Vector3(camera.position.x, 3.6, camera.position.z), toWp = nextWp.clone().sub(curr);
  if (toWp.length() < 1.2) {
    workerPathQueue.shift();
    if (workerPathQueue.length === 0) {
      workerArriving = false;
      if (workerTargetLookPos) {
        const dx = workerTargetLookPos.x - camera.position.x, dz = workerTargetLookPos.z - camera.position.z;
        yaw = Math.atan2(dx, dz); pitch = Math.atan2(workerTargetLookPos.y - camera.position.y, Math.hypot(dx, dz));
      }
    }
    return;
  }
  toWp.normalize(); camera.position.addScaledVector(toWp, 1.35); yaw = Math.atan2(toWp.x, toWp.z);
}

function updateMovement() {
  if (!isWorkerMode) {
    const speed = 1.6, forward = new THREE.Vector3();
    camera.getWorldDirection(forward); forward.y = 0; forward.normalize();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    if (keys['w'] || keys['arrowup']) { camera.position.addScaledVector(forward, speed); controls.target.addScaledVector(forward, speed); }
    if (keys['s'] || keys['arrowdown']) { camera.position.addScaledVector(forward, -speed); controls.target.addScaledVector(forward, -speed); }
    if (keys['d'] || keys['arrowright']) { camera.position.addScaledVector(right, speed); controls.target.addScaledVector(right, speed); }
    if (keys['a'] || keys['arrowleft']) { camera.position.addScaledVector(right, -speed); controls.target.addScaledVector(right, -speed); }
    if (keys['q'] || keys['='] || keys['+']) camera.position.lerp(controls.target, 0.03);
    if (keys['e'] || keys['-']) { const dir = camera.position.clone().sub(controls.target).normalize(); camera.position.addScaledVector(dir, 2.4); }
    return;
  }
  const step = 0.85, forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();
  if (keys['w'] || keys['arrowup']) camera.position.addScaledVector(forward, step);
  if (keys['s'] || keys['arrowdown']) camera.position.addScaledVector(forward, -step);
  if (keys['d'] || keys['arrowright']) camera.position.addScaledVector(right, step);
  if (keys['a'] || keys['arrowleft']) camera.position.addScaledVector(right, -step);
  if (keys['q']) yaw += 0.035;
  if (keys['e']) yaw -= 0.035;
  camera.position.x = Math.max(-WALL_W / 2 + 3, Math.min(WALL_W / 2 - 3, camera.position.x));
  camera.position.z = Math.max(-WALL_D / 2 + 3, Math.min(WALL_D / 2 - 3, camera.position.z));
  camera.position.y = 3.6;
  camera.lookAt(new THREE.Vector3(camera.position.x + Math.sin(yaw) * Math.cos(pitch) * 15, camera.position.y + Math.sin(pitch) * 15, camera.position.z + Math.cos(yaw) * Math.cos(pitch) * 15));
}

function animate() {
  requestAnimationFrame(animate);
  updateWorkerAutoGuide();
  updateMovement();

  trucks.forEach(t => {
    if (t.axis === 'x') {
      t.mesh.position.z = t.laneCoord; t.mesh.position.x += t.dir * t.speed;
      if (t.mesh.position.x > X_LOOP_LIMIT) t.mesh.position.x = -X_LOOP_LIMIT;
      if (t.mesh.position.x < -X_LOOP_LIMIT) t.mesh.position.x = X_LOOP_LIMIT;
    } else {
      t.mesh.position.x = t.laneCoord; t.mesh.position.z += t.dir * t.speed;
      if (t.mesh.position.z > Z_LOOP_LIMIT) t.mesh.position.z = -Z_LOOP_LIMIT;
      if (t.mesh.position.z < -Z_LOOP_LIMIT) t.mesh.position.z = Z_LOOP_LIMIT;
    }
  });

  gateTruckIn.position.x -= 0.25; if (gateTruckIn.position.x < 98) gateTruckIn.position.x = 186;
  gateTruckOut.position.x += 0.25; if (gateTruckOut.position.x > 186) gateTruckOut.position.x = 98;

  if (highlightBeam) highlightBeam.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(Date.now() * 0.006));
  if (highlightDoorArrow && highlightMesh) highlightDoorArrow.position.y = highlightMesh.position.y + 0.35 + Math.sin(Date.now() * 0.008) * 0.16;

  if (!isWorkerMode) controls.update();
  renderer.render(scene, camera);
}
animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
