/*
 * Burnout — Training Arena
 * Add this file after main.js. It runs beside the Italian Coast and keeps
 * separate pads, props, ramps, terrain, collision and update functions.
 */
(() => {
  if (typeof ARENA_CORE === 'undefined') {
    console.error('Training Arena: ARENA_CORE hook is missing. Check index.html script order.');
    return;
  }

  const coastBuildPad = buildPad;
  const coastStep = step;
  const coastReset = reset;
  const coastStop = stopDrive;

  let location = 'coast';
  let arenaMode = false;
  let coastPad = null, coastProps = null, coastRamps = null;
  let coastGround = null, coastSolid = null, coastTerrain = null;
  let arenaPad = null, arenaProps = null, arenaRamps = null;
  let arenaGeoBuilt = false;

  let arenaDecks = [];
  let bankSegments = [];
  let arenaSolids = [];
  let arenaBounds = { x: 450, z: 350 };
  let arenaSpawn = [-365, -275, 0];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const matArena = {
    asphalt: mat('#343a43', .15, .82),
    asphalt2: mat('#252b33', .1, .9),
    concrete: mat('#626b72', .05, .9),
    concreteLight: mat('#8d969b', .05, .88),
    dirt: mat('#8a6747', 0, 1),
    dirtDark: mat('#604a37', 0, 1),
    orange: mat('#ff6a1a', .1, .58),
    yellow: mat('#ffd22d', .05, .6),
    red: mat('#d9362b', .05, .6),
    white: mat('#f1f1e8', .05, .7),
    black: mat('#171a20', .05, .7),
    rail: mat('#aab4bb', .6, .35),
    tyre: mat('#17191d', 0, 1),
    blue: mat('#2878bc', .1, .55),
    green: mat('#39895d', .05, .7)
  };

  function textureCanvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.encoding = T.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  function arenaSign(label, colour = '#f45b19', width = 18) {
    const texture = textureCanvas(512, 128, (c, w, h) => {
      c.fillStyle = '#171b22'; c.fillRect(0, 0, w, h);
      c.fillStyle = colour; c.fillRect(0, 0, 13, h); c.fillRect(w - 13, 0, 13, h);
      c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '900 56px Arial Black, sans-serif';
      c.fillText(label, w / 2, h / 2 + 3, w - 44);
    });
    const m = new T.Mesh(new T.PlaneGeometry(width, 4.5), new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }));
    return m;
  }

  function addBox(x, y, z, w, h, d, material, angle = 0, parent = pad) {
    const m = add(parent, new T.BoxGeometry(w, h, d), material, x, y, z);
    m.rotation.y = angle;
    return m;
  }

  function addRail(x1, z1, x2, z2, y = 1.15, height = .9, material = matArena.rail) {
    const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
    const angle = Math.atan2(-dz, dx);
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    addBox(x, y, z, len, .18, .22, material, angle);
    for (const f of [.08, .92]) {
      const px = x1 + dx * f, pz = z1 + dz * f;
      addBox(px, height / 2, pz, .22, height, .22, matArena.white);
    }
  }

  function addRamp(x, z, angle, length, width, height, base = 0, colour = matArena.orange) {
    arenaRamps.push([x, z, angle, length, width, height, base]);
    const mesh = slab(pad, colour, [[0, 0], [length, 0], [length, height]], width, .08);
    mesh.position.set(x, base, z);
    mesh.rotation.y = angle;
    // Side stripes make the ramp edge readable at speed.
    for (const side of [-1, 1]) {
      const sx = x - Math.sin(angle) * side * (width / 2 + .12);
      const sz = z - Math.cos(angle) * side * (width / 2 + .12);
      const stripe = addBox(sx + Math.cos(angle) * length / 2, base + height * .42, sz,
        length * .94, .22, .22, matArena.yellow, angle);
      stripe.castShadow = false;
    }
  }

  function addDeck(x, z, angle, length, width, topY, material = matArena.asphalt) {
    arenaDecks.push([x, z, angle, length, width, topY]);
    const cx = x + Math.cos(angle) * length / 2;
    const cz = z - Math.sin(angle) * length / 2;
    addBox(cx, topY - .42, cz, length, .84, width, material, angle);
    // Bright edge kerbs.
    for (const side of [-1, 1]) {
      const ex = cx + Math.sin(angle) * side * (width / 2 - .28);
      const ez = cz + Math.cos(angle) * side * (width / 2 - .28);
      addBox(ex, topY + .13, ez, length, .24, .48, matArena.yellow, angle);
    }
  }

  function addRibbon(points, width, material, y = .16, closed = false, bank = 0, bankBase = 0) {
    const curve = new T.CatmullRomCurve3(points.map(p => V(p[0], 0, p[1])), closed, 'centripetal');
    const count = Math.max(2, Math.ceil(curve.getLength() / 5));
    const across = 8, positions = [], uvs = [], indices = [];
    const samples = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count, q = curve.getPointAt(t), tangent = curve.getTangentAt(t);
      const len = Math.hypot(tangent.x, tangent.z) || 1;
      const nx = -tangent.z / len, nz = tangent.x / len;
      samples.push({ x: q.x, z: q.z, nx, nz });
      for (let j = 0; j <= across; j++) {
        const s = j / across * 2 - 1;
        positions.push(q.x + nx * width * .5 * s, y + bankBase + bank * s, q.z + nz * width * .5 * s);
        uvs.push(j / across, t * curve.getLength() / 12);
        if (i && j) {
          const k = i * (across + 1) + j;
          indices.push(k - across - 2, k, k - 1, k - across - 2, k - across - 1, k);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices); geo.computeVertexNormals();
    const mesh = add(pad, geo, material); mesh.receiveShadow = true; mesh.castShadow = false;

    if (bank) {
      for (let i = 0; i < samples.length - 1; i++) {
        const a = samples[i], b = samples[i + 1];
        bankSegments.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, width, nx: a.nx, nz: a.nz, base: y + bankBase, bank });
      }
    }
    return curve;
  }

  function addGroundMark(x, z, w, d, material, angle = 0, y = .23) {
    addBox(x, y, z, w, .035, d, material, angle);
  }

  function makeFloor() {
    const concreteTex = textureCanvas(256, 256, (c, w, h) => {
      c.fillStyle = '#59636b'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        const v = 65 + Math.random() * 65;
        c.fillStyle = `rgba(${v},${v + 5},${v + 9},${Math.random() * .22})`;
        c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 4, 1 + Math.random() * 3);
      }
      c.strokeStyle = 'rgba(20,25,30,.18)'; c.lineWidth = 2;
      for (let i = 0; i <= w; i += 64) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); }
      for (let i = 0; i <= h; i += 64) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    });
    concreteTex.repeat.set(34, 27);
    const floorMat = new T.MeshStandardMaterial({ map: concreteTex, roughness: .95 });
    const floor = add(pad, new T.PlaneGeometry(900, 700), floorMat, 0, -.12, 0);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.castShadow = false;
    addBox(0, -.55, 0, 900, .8, 700, matArena.concrete);

    // Outer boundary walls and collision strips.
    const wallMat = mat('#323941', .1, .8);
    addBox(0, 2.2, -348, 900, 4.4, 8, wallMat); addSolid(0, -348, 0, 900, 8);
    addBox(0, 2.2, 348, 900, 4.4, 8, wallMat); addSolid(0, 348, 0, 900, 8);
    addBox(-448, 2.2, 0, 8, 4.4, 700, wallMat); addSolid(-448, 0, Math.PI / 2, 700, 8);
    addBox(448, 2.2, 0, 8, 4.4, 700, wallMat); addSolid(448, 0, Math.PI / 2, 700, 8);
    for (let x = -420; x <= 420; x += 20) {
      addBox(x, .16, -342, 5, .28, .7, matArena.yellow);
      addBox(x, .16, 342, 5, .28, .7, matArena.yellow);
    }
  }

  function addSolid(x, z, angle, length, width) {
    arenaSolids.push({ x, z, angle, length, width });
  }

  function makeMainCircuit() {
    const loop = [
      [-205, -35], [-190, -125], [-125, -190], [0, -205], [130, -175],
      [205, -95], [220, 5], [165, 100], [55, 145], [-85, 135], [-190, 75]
    ];
    addRibbon(loop, 27, matArena.asphalt, .12, true);
    // Painted kerbs at the fast bends.
    for (const [x, z, a] of [[-175, -145, .75], [170, -145, -.7], [190, 55, -.8], [-155, 105, .55]]) {
      for (let i = -3; i <= 3; i++) addGroundMark(x + Math.cos(a) * i * 4, z - Math.sin(a) * i * 4, 3, 1.1, i % 2 ? matArena.white : matArena.red, a);
    }
    // Pit lane and start/finish markings.
    addRibbon([[-280, -65], [-245, -95], [-220, -110], [-185, -110]], 13, matArena.asphalt2, .17, false);
    for (let i = 0; i < 12; i++) addGroundMark(-245 + i * 4, -220, 3.5, 7, i % 2 ? matArena.white : matArena.black, 0, .25);
    addGroundMark(-185, -110, 12, 1, matArena.yellow, 0, .24);

    // Elevated bridge: two long approaches and a raised crossing over the main course.
    addRamp(-280, 82, 0, 85, 22, 12, 0, matArena.orange);
    addDeck(-195, 82, 0, 390, 22, 12, matArena.asphalt2);
    addRamp(280, 82, Math.PI, 85, 22, 12, 0, matArena.orange);
    addRail(-190, 70, 190, 70, 13.1, 1.4);
    addRail(-190, 94, 190, 94, 13.1, 1.4);
    // The bridge's lower approach lanes make the elevated section reachable from the loop.
    addRibbon([[-280, 82], [-300, 48], [-270, 8], [-225, -20]], 17, matArena.asphalt, .15);
    addRibbon([[280, 82], [300, 40], [270, 5], [225, -25]], 17, matArena.asphalt, .15);

    // A raised, banked turnaround with proper ramped access.
    addRamp(-365, 235, 0, 65, 25, 5, 0, matArena.blue);
    addRibbon([[-300, 235], [-260, 278], [-190, 298], [-115, 282], [-55, 235]], 26, matArena.asphalt2, 0, false, 3.2, 5);
    addRamp(10, 235, Math.PI, 65, 25, 5, 0, matArena.blue);
    addRail(-280, 218, -70, 218, 6.2, 1.3, matArena.yellow);
    addRail(-280, 252, -70, 252, 6.2, 1.3, matArena.yellow);
  }

  function makeHighSpeedStrip() {
    addRibbon([[-405, -275], [405, -275]], 27, matArena.asphalt2, .16);
    for (let x = -390; x <= 390; x += 18) addGroundMark(x, -275, 5, .38, matArena.white, 0, .23);
    for (const side of [-1, 1]) {
      addRail(-400, -275 + side * 15, 400, -275 + side * 15, 1.05, .8, matArena.yellow);
    }
    addRamp(-45, -289, 0, 60, 29, 22, 0, matArena.orange);
    // Broad landing ramp and a forgiving run-out.
    addRamp(165, -289, Math.PI, 82, 34, 13, 0, matArena.blue);
    addRibbon([[240, -275], [310, -275], [385, -275]], 34, matArena.asphalt, .16);
    addGroundMark(-355, -275, 4, 25, matArena.yellow, 0, .25);
    addGroundMark(-345, -275, 2, 25, matArena.white, 0, .25);
    const board = arenaSign('MAX SPEED  /  BIG AIR', '#d94718', 34);
    board.position.set(5, 12, -310); board.rotation.y = 0; pad.add(board);
    addBox(5, 6, -310, 36, 1, .7, matArena.black);
  }

  function makeJumpZone() {
    // Three different launch profiles and a stepped stunt platform.
    addRamp(-235, -85, 0, 48, 24, 14, 0, matArena.orange);
    addRamp(-105, -15, .15, 34, 18, 8, 0, matArena.yellow);
    addRamp(35, -40, Math.PI / 2, 44, 22, 17, 0, matArena.red);
    addRamp(105, -15, Math.PI, 33, 18, 9, 0, matArena.blue);
    addDeck(180, -15, 0, 58, 22, 8, matArena.asphalt2);
    addRamp(238, -15, 0, 35, 22, 8, 0, matArena.orange);
    // Tabletop and a pair of low transfer ramps.
    addRamp(-65, 170, 0, 24, 18, 6, 0, matArena.red);
    addDeck(-41, 170, 0, 28, 18, 6, matArena.asphalt);
    addRamp(-13, 170, 0, 24, 18, 6, 0, matArena.red);
    addRamp(285, 5, Math.PI / 2, 32, 20, 11, 0, matArena.yellow);
  }

  function makeMotorcyclePark() {
    const moto = [[115, 205], [145, 165], [215, 150], [290, 165], [350, 215], [330, 275], [255, 305], [180, 285], [130, 250]];
    addRibbon(moto, 15, matArena.dirt, .19, true);
    addRibbon([[145, 225], [185, 205], [230, 210], [275, 245], [310, 255]], 8, matArena.dirtDark, .22);
    addRamp(132, 190, .3, 20, 12, 4, 0, matArena.yellow);
    addRamp(220, 150, 0, 24, 14, 5, 0, matArena.orange);
    addRamp(322, 220, Math.PI / 2, 22, 13, 4.5, 0, matArena.red);
    addRamp(220, 286, Math.PI, 20, 12, 4, 0, matArena.yellow);
    // Dirt rollers; shallow enough to ride cleanly, tall enough to feel different.
    for (let i = 0; i < 6; i++) {
      const x = 155 + i * 24;
      addRamp(x, 235, 0, 9, 11, 1.2 + (i % 2) * .55, 0, matArena.dirtDark);
    }
    const sign = arenaSign('MOTO / DIRT PARK', '#2e8c5d', 27);
    sign.position.set(245, 8, 326); pad.add(sign);
    addBox(245, 4, 326, 29, .8, .8, matArena.black);
  }

  function makeCrashTestArea() {
    // Impact wall: destructible concrete-looking blocks with room to approach.
    for (let i = 0; i < 11; i++) {
      const x = -300 + i * 11.5;
      const geo = new T.BoxGeometry(2.2, 4.5, 7);
      prop(x, 2.25, 45, geo, i % 2 ? matArena.concreteLight : matArena.concrete, 2.7, 2.25, .52);
    }
    // Stacked timber crates and barrels.
    const crate = new T.BoxGeometry(2.4, 2.4, 2.4);
    const wood = mat('#98643b', 0, .92);
    for (const [cx, cz] of [[-275, 8], [-245, 12], [-215, 8], [-275, 20]]) {
      for (let row = 0; row < 3; row++) {
        const n = 3 - row;
        for (let i = 0; i < n; i++) prop(cx + (i - (n - 1) / 2) * 2.5, 1.2 + row * 2.4, cz, crate, wood, 1.65, 1.2, .82);
      }
    }
    const barrel = new T.CylinderGeometry(.75, .75, 1.7, 12);
    for (let i = 0; i < 12; i++) prop(-190 + (i % 4) * 4, .85, 20 + Math.floor(i / 4) * 4, barrel, i % 2 ? matArena.red : matArena.yellow, .85, .85, .94);

    // Static slalom / precision driving obstacles.
    const cone = new T.ConeGeometry(.55, 1.45, 12);
    for (let i = 0; i < 19; i++) prop(-115 + i * 8, .72, 45 + (i % 2 ? 5 : -5), cone, i % 2 ? matArena.orange : matArena.white, .48, .72, .99);

    // Fixed concrete crash-test pillars and a pair of narrow gates.
    for (let i = 0; i < 5; i++) {
      const z = -4 + i * 12;
      addBox(310, 3.5, z, 3.2, 7, 3.2, matArena.concreteLight);
      addSolid(310, z, 0, 3.2, 3.2);
    }
    addBox(350, 2.3, -24, 2, 4.6, 58, matArena.red);
    addSolid(350, -24, 0, 2, 58);
    addBox(350, 2.3, 48, 2, 4.6, 58, matArena.red);
    addSolid(350, 48, 0, 2, 58);
    const sign = arenaSign('CRASH LAB', '#d43b2d', 20);
    sign.position.set(330, 13, 15); sign.rotation.y = Math.PI / 2; pad.add(sign);
  }

    function makeStadiumDetails() {
    // Trackside barriers and tyre stacks.
    for (let i = 0; i < 22; i++) {
      const x = -150 + i * 14;
      addBox(x, .85, -225, 10, 1.7, 1.2, i % 2 ? matArena.white : matArena.red);
      addBox(x, .85, 155, 10, 1.7, 1.2, i % 2 ? matArena.yellow : matArena.black);
    }
    const tyre = new T.TorusGeometry(1.1, .38, 8, 16);
    for (let i = 0; i < 24; i++) {
      const x = -345 + (i % 8) * 8, z = 115 + Math.floor(i / 8) * 7;
      const t = add(pad, tyre, matArena.tyre, x, 1.05, z);
      t.rotation.x = Math.PI / 2;
    }
  } // <--- ADDED MISSING CLOSING BRACE HERE

  // ------------------------------------------------------------
  // EXPANDED ARENA: CONNECTING ROADS, PARKED CARS AND SCENERY
  // ------------------------------------------------------------

  function makeConnectingRoads() {
    // Connect the high-speed strip to the main circuit.
    addRibbon([
      [300, -275], [325, -245], [325, -195],
      [295, -145], [255, -105], [220, -95]
    ], 22, matArena.asphalt, .17);

    // Connect the circuit to the crash laboratory.
    addRibbon([
      [220, 5], [250, 5], [280, 10],
      [310, 15], [345, 15]
    ], 19, matArena.asphalt2, .17);

    // Road connecting the main circuit to the motorcycle park.
    addRibbon([
      [165, 100], [185, 125], [205, 150],
      [235, 165], [275, 170]
    ], 17, matArena.asphalt, .17);

    // A service road around the lower paddock.
    addRibbon([
      [-390, 175], [-340, 175], [-290, 175],
      [-240, 175], [-190, 175], [-145, 190]
    ], 15, matArena.asphalt2, .17);

    // Access road between the paddock and the main circuit.
    addRibbon([
      [-145, 190], [-125, 160], [-105, 130],
      [-85, 105], [-85, 75]
    ], 14, matArena.asphalt, .17);

    // Road markings.
    for (let x = -380; x < -160; x += 18) {
      addGroundMark(x, 175, 7, .3, matArena.white, 0, .25);
    }

    for (let z = -240; z < -115; z += 18) {
      addGroundMark(325, z, 5, .3, matArena.white, Math.PI / 2, .25);
    }

    // Junction markings.
    addGroundMark(255, -105, 13, 1, matArena.yellow, .7, .25);
    addGroundMark(205, 150, 13, 1, matArena.yellow, .7, .25);
  }

  function makeParkedCar(x, z, angle = 0, colour = 0xd83c32) {
    const car = new T.Group();

    const paint = new T.MeshStandardMaterial({ color: colour, roughness: .38, metalness: .35 });
    const glass = new T.MeshStandardMaterial({ color: 0x263c4b, roughness: .2, metalness: .25 });
    const rubber = new T.MeshStandardMaterial({ color: 0x111216, roughness: .95 });
    const metal = new T.MeshStandardMaterial({ color: 0x9da8ad, metalness: .8, roughness: .25 });

    function part(geometry, material, px, py, pz) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(px, py, pz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      car.add(mesh);
      return mesh;
    }

    // Main body and bonnet.
    part(new T.BoxGeometry(4.6, 1.05, 8.2), paint, 0, 1.05, 0);
    part(new T.BoxGeometry(4.35, .65, 2.1), paint, 0, 1.45, -2.7);
    part(new T.BoxGeometry(4.2, .45, 1.4), paint, 0, 1.25, 3.4);

    // Cabin.
    part(new T.BoxGeometry(3.65, 1.25, 3.6), paint, 0, 2.05, -.35);

    // Windscreen and rear glass.
    part(new T.BoxGeometry(3.45, .9, .12), glass, 0, 2.05, -2.16);
    part(new T.BoxGeometry(3.45, .9, .12), glass, 0, 2.05, 1.46);

    // Side windows.
    for (const side of [-1, 1]) {
      part(new T.BoxGeometry(.1, .85, 2.7), glass, side * 1.84, 2.05, -.35);
    }

    // Wheels.
    for (const wx of [-2.2, 2.2]) {
      for (const wz of [-2.65, 2.65]) {
        const wheel = part(new T.CylinderGeometry(.82, .82, .48, 16), rubber, wx, .85, wz);
        wheel.rotation.z = Math.PI / 2;
        const hub = part(new T.CylinderGeometry(.35, .35, .5, 12), metal, wx, .85, wz);
        hub.rotation.z = Math.PI / 2;
      }
    }

    // Headlights and rear lights.
    for (const side of [-1, 1]) {
      part(new T.BoxGeometry(.75, .25, .12), new T.MeshBasicMaterial({ color: 0xfff0c9 }), side * 1.45, 1.35, -4.12);
      part(new T.BoxGeometry(.75, .3, .12), new T.MeshBasicMaterial({ color: 0xe52c20 }), side * 1.45, 1.35, 4.12);
    }

    car.position.set(x, 0, z);
    car.rotation.y = angle;
    pad.add(car);
    return car;
  }

  function makePaddock() {
    addBox(-300, 8, 225, 105, 16, 28, matArena.concreteLight);
    addBox(-300, 16.5, 225, 110, 1, 33, matArena.black);

    for (let i = 0; i < 5; i++) {
      const x = -342 + i * 21;
      addBox(x, 6, 210.8, 16, 11, .5, matArena.asphalt2);
      addBox(x, 12, 210.4, 16, .4, .5, matArena.yellow);
    }

    const garageSign = arenaSign('BURNOUT MOTORSPORTS', '#d94b1c', 48);
    garageSign.position.set(-300, 19, 209);
    pad.add(garageSign);

    for (let i = 0; i < 7; i++) {
      const x = -365 + i * 20;
      addGroundMark(x, 270, 16, 29, matArena.white, 0, .24);
    }

    const colours = [0xd9362b, 0x2878bc, 0xe6b52e, 0xeeeeee, 0x25282d, 0x39895d, 0x8a54b5];
    for (let i = 0; i < colours.length; i++) {
      makeParkedCar(-365 + i * 20, 270, Math.PI, colours[i]);
    }

    for (let i = 0; i < 4; i++) {
      addBox(-360 + i * 18, 1.2, 190, 4, 2.4, 3, i % 2 ? matArena.red : matArena.blue);
    }

    addBox(-390, 5, -115, 35, 10, 23, matArena.concreteLight);
    addBox(-390, 10.5, -115, 38, 1, 26, matArena.red);

    const serviceSign = arenaSign('SERVICE / REPAIR', '#2878bc', 30);
    serviceSign.position.set(-390, 13, -127);
    pad.add(serviceSign);

    for (let i = 0; i < 3; i++) {
      const x = -402 + i * 12;
      addBox(x, 2.5, -96, 2.5, 5, 2.5, matArena.white);
      addBox(x, 5.2, -96, 2.7, .5, 2.7, matArena.red);
    }
  }

  function makeGrandstands() {
    for (let row = 0; row < 6; row++) {
      const width = 95 - row * 5;
      addBox(-15, 2 + row * 1.5, 175 + row * 3, width, 2.8, 5, row % 2 ? matArena.blue : matArena.red);
    }

    for (let x = -55; x <= 25; x += 20) {
      addBox(x, 5, 193, 2, 10, 2, matArena.black);
    }

    const standSign = arenaSign('SPECTATOR GRANDSTAND', '#2878bc', 55);
    standSign.position.set(-15, 15, 190);
    pad.add(standSign);
  }

  function makeArenaScenery() {
    const treePositions = [
      [-410, 40], [-410, 85], [-410, 130],
      [-390, 300], [-340, 315], [-285, 315],
      [-230, 315], [-175, 315], [-120, 315],
      [410, 120], [410, 170], [410, 220],
      [400, -90], [400, -145], [400, -200]
    ];

    for (const [x, z] of treePositions) {
      addBox(x, 3, z, 1.2, 6, 1.2, matArena.dirtDark);
      const foliage = new T.Mesh(new T.ConeGeometry(5, 12, 8), matArena.green);
      foliage.position.set(x, 10, z);
      foliage.castShadow = true;
      pad.add(foliage);
    }

    for (let i = 0; i < 5; i++) {
      const x = -120 + i * 55;
      addBox(x, 4, -220, 18, 6, .8, matArena.black);
      const sign = arenaSign(['BURNOUT', 'MOTORSPORT', 'RACING', 'BIG AIR', 'SPEED'][i], '#d94b1c', 17);
      sign.position.set(x, 4, -219.4);
      pad.add(sign);
    }

    for (const x of [-390, -320, -250, -180]) {
      addBox(x, 12, 305, .8, 24, .8, matArena.black);
      addBox(x, 24, 305, 7, .5, 1, matArena.yellow);
    }

    // Floodlight masts, simple gantry, and spectator-side signage.
    // (MOVED INSIDE WHERE IT LOGICALLY BELONGS)
    for (const x of [-390, -130, 130, 390]) {
      addBox(x, 17, 320, 1.3, 34, 1.3, matArena.black);
      addBox(x, 33, 320, 12, .9, 1.2, matArena.yellow);
      for (let i = -2; i <= 2; i++) {
        add(pad, new T.BoxGeometry(.75, .55, .45), new T.MeshBasicMaterial({ color: 0xfff0c2 }), x + i * 1.8, 32.5, 319.3);
      }
    }
    addBox(0, 10, 340, 340, 1.1, 2, matArena.black);
    const banner = arenaSign('BURNOUT  /  TRAINING FACILITY', '#d94b1c', 300);
    banner.position.set(0, 18, 338); pad.add(banner);

    // Coloured route arrows around the open practice pad.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x = Math.cos(a) * 265, z = Math.sin(a) * 195;
      const arrow = add(pad, new T.ConeGeometry(2, 5, 4), matArena.yellow, x, 1.2, z);
      arrow.rotation.x = Math.PI / 2; arrow.rotation.z = -a;
    }
  } // <--- CLOSING BRACE FOR makeArenaScenery

  function makeArenaVehicles() {
    makeParkedCar(385, 65, Math.PI / 2, 0xd9362b);
    makeParkedCar(385, 85, Math.PI / 2, 0x2878bc);
    makeParkedCar(385, 105, Math.PI / 2, 0xe6b52e);
    makeParkedCar(-245, -145, .6, 0xeeeeee);
    makeParkedCar(-270, -165, .6, 0x25282d);
  }

    // Floodlight masts, simple gantry, and spectator-side signage.
    for (const x of [-390, -130, 130, 390]) {
      addBox(x, 17, 320, 1.3, 34, 1.3, matArena.black);
      addBox(x, 33, 320, 12, .9, 1.2, matArena.yellow);
      for (let i = -2; i <= 2; i++) {
        const light = add(pad, new T.BoxGeometry(.75, .55, .45), new T.MeshBasicMaterial({ color: 0xfff0c2 }), x + i * 1.8, 32.5, 319.3);
      }
    }
    addBox(0, 10, 340, 340, 1.1, 2, matArena.black);
    const banner = arenaSign('BURNOUT  /  TRAINING FACILITY', '#d94b1c', 300);
    banner.position.set(0, 18, 338); pad.add(banner);

    // Coloured route arrows around the open practice pad.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x = Math.cos(a) * 265, z = Math.sin(a) * 195;
      const arrow = add(pad, new T.ConeGeometry(2, 5, 4), matArena.yellow, x, 1.2, z);
      arrow.rotation.x = Math.PI / 2; arrow.rotation.z = -a;
    }
  }

  function buildArena() {
    if (arenaGeoBuilt) return;
    arenaRamps = []; arenaProps = [];
    ramps = arenaRamps; props = arenaProps;
    pad = new T.Group(); scene.add(pad);
    scene.add(sun.target);
    arenaPad = pad;
    arenaDecks = []; bankSegments = []; arenaSolids = [];
   makeFloor();
makeMainCircuit();
makeHighSpeedStrip();
makeJumpZone();
makeMotorcyclePark();
makeCrashTestArea();
makeStadiumDetails();
}

// New world additions.
makeConnectingRoads();
makePaddock();
makeGrandstands();
makeArenaScenery();
makeArenaVehicles();
}

    // Extra barriers, cones and loose objects spread across the practice pad.
    const lowWall = new T.BoxGeometry(6, 1.4, 1.3);
    for (let i = 0; i < 14; i++) {
      const x = -60 + i * 9, z = 285;
      prop(x, .7, z, lowWall, i % 2 ? matArena.orange : matArena.white, 3.1, .7, .88);
    }
    const cone = new T.ConeGeometry(.42, 1.1, 12);
    for (let i = 0; i < 30; i++) {
      const x = -390 + (i % 10) * 12, z = -180 + Math.floor(i / 10) * 13;
      prop(x, .55, z, cone, i % 2 ? matArena.yellow : matArena.orange, .4, .55, .99);
    }

    // Start grid.
    for (let i = 0; i < 8; i++) {
      addGroundMark(-375 + i * 3.2, -275, 1.4, 25, i % 2 ? matArena.white : matArena.black, 0, .26);
    }
    const start = arenaSign('START / RUN IT', '#d94b1c', 20);
    start.position.set(-365, 7, -300); pad.add(start);
    arenaGeoBuilt = true;
    arenaProps = props; arenaRamps = ramps;
    pad.visible = false;
  }

  function arenaGround(x, z) {
    let h = 0;
    for (const [rx, rz, a, L, W, H, base = 0] of arenaRamps) {
      const dx = x - rx, dz = z - rz;
      if (dx * dx + dz * dz > (L + W) * (L + W)) continue;
      const u = dx * Math.cos(a) - dz * Math.sin(a);
      const v = dx * Math.sin(a) + dz * Math.cos(a);
      if (u >= 0 && u <= L && Math.abs(v) <= W / 2) h = Math.max(h, base + H * u / L);
    }
    for (const [rx, rz, a, L, W, y] of arenaDecks) {
      const dx = x - rx, dz = z - rz;
      const u = dx * Math.cos(a) - dz * Math.sin(a);
      const v = dx * Math.sin(a) + dz * Math.cos(a);
      if (u >= 0 && u <= L && Math.abs(v) <= W / 2) h = Math.max(h, y);
    }
    for (const b of bankSegments) {
      const dx = b.bx - b.ax, dz = b.bz - b.az, ll = dx * dx + dz * dz;
      if (!ll) continue;
      const t = clamp(((x - b.ax) * dx + (z - b.az) * dz) / ll, 0, 1);
      const px = b.ax + dx * t, pz = b.az + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d > b.width / 2) continue;
      const side = ((x - px) * b.nx + (z - pz) * b.nz) / (b.width / 2);
      h = Math.max(h, b.base + b.bank * side);
    }
    return h;
  }

  function arenaSolid(x, z) {
    if (Math.abs(x) > arenaBounds.x - 4 || Math.abs(z) > arenaBounds.z - 4) return true;
    for (const b of arenaSolids) {
      const dx = x - b.x, dz = z - b.z;
      const u = dx * Math.cos(b.angle) - dz * Math.sin(b.angle);
      const v = dx * Math.sin(b.angle) + dz * Math.cos(b.angle);
      if (Math.abs(u) < b.length / 2 && Math.abs(v) < b.width / 2) return true;
    }
    return false;
  }

  function saveCoast() {
    if (!coastPad) {
      // buildPad is the complete world.js + life.js builder captured above.
      props = []; ramps = [];
      buildPad = coastBuildPad;
      coastBuildPad();
      scene.add(sun.target);
      coastPad = pad;
      coastProps = props; coastRamps = ramps;
      coastGround = ground; coastSolid = solid; coastTerrain = terrain;
    }
  }

  function activateCoast() {
    if (arenaPad) arenaPad.visible = false;
    saveCoast();
    pad = coastPad; props = coastProps; ramps = coastRamps;
    ground = coastGround; solid = coastSolid; terrain = coastTerrain;
    arenaMode = false;
    if (pad) pad.visible = true;
  }

  function activateArena() {
    if (coastPad) coastPad.visible = false;
    buildArena();
    pad = arenaPad; props = arenaProps; ramps = arenaRamps;
    ground = arenaGround;
    terrain = () => 0;
    solid = arenaSolid;
    arenaMode = true;
    if (pad) pad.visible = true;
  }

  function arenaReset() {
    ARENA_CORE.reset();
    const [x, z, heading] = arenaSpawn;
    S.x = x; S.z = z; S.y = arenaGround(x, z);
    S.vx = S.vz = S.vy = 0;
    S.h = S.camH = heading;
    S.pitch = S.steer = 0;
    if (ride) {
      ride.position.set(S.x, S.y, S.z);
      ride.rotation.set(0, heading, 0);
    }
  }

  function selectLocation(next) {
    location = next;
    document.querySelectorAll('#locations button').forEach(b => {
      b.setAttribute('aria-pressed', String(b.dataset.location === location));
    });
    const status = document.getElementById('location-status');
    if (status) status.textContent = location === 'arena' ? 'TRAINING ARENA SELECTED' : 'ITALIAN COAST SELECTED';
  }

  function startSelectedLocation() {
    if (lineup) {
      $('title').textContent = 'Pick one vehicle first';
      return;
    }
    if (location === 'arena') {
      activateArena();
      scene.fog = new T.Fog(lin('#8796a2'), 100, 1700);
      cam.far = 1900; cam.updateProjectionMatrix();
      document.body.classList.add('arena');
      $('tip').textContent = 'WASD drive, Space drift, Shift boost, R reset, C camera, F repair, Esc garage';
    } else {
      activateCoast();
      document.body.classList.remove('arena');
      $('tip').textContent = 'WASD drive, Space drift, Shift boost, R road, C camera, B back, F repair, T time, V voices';
    }
    ARENA_CORE.startDrive();
    // The original rider-sound start routine calls reset() dynamically; the
    // dispatcher below sends that call to the correct world's reset function.
  }

  function stopSelectedDrive() {
    if (!driving) return;
    if (arenaMode) {
      ARENA_CORE.stopDrive();
      document.body.classList.remove('arena');
      scene.fog = new T.Fog(lin('#ff9452'), 55, 150);
      cam.far = 400; cam.updateProjectionMatrix();
    } else {
      coastStop();
    }
  }

  // Dispatch only the active world's reset and frame update. The Italian Coast
  // keeps the complete wrapper chain from world.js and life.js; the arena uses
  // the physics + rider-sound layer captured before those wrappers were added.
  reset = (...args) => arenaMode ? arenaReset(...args) : coastReset(...args);
  step = dt => arenaMode ? ARENA_CORE.step(dt) : coastStep(dt);
  stopDrive = stopSelectedDrive;
  startDrive = startSelectedLocation;

  function installLocationPicker() {
    const panel = document.createElement('div');
    panel.id = 'locations';
    panel.innerHTML = '<span class="loc-label">LOCATION</span><button type="button" data-location="coast" aria-pressed="true">Italian Coast</button><button type="button" data-location="arena" aria-pressed="false">Training Arena</button><span id="location-status">ITALIAN COAST SELECTED</span>';
    document.body.append(panel);
    panel.querySelectorAll('button').forEach(b => b.addEventListener('click', () => selectLocation(b.dataset.location)));

    const driveButton = document.querySelector('#bar .go');
    if (driveButton) driveButton.onclick = startSelectedLocation;
    const exitButton = $('exit');
    if (exitButton) exitButton.onclick = stopSelectedDrive;
  }

  installLocationPicker();
})();
