/* ============================================================================
   Solara Oasis Resort — Custom A-Frame ECS Components
   Demonstrates clean Entity-Component-System architecture:
     1. oasis-lighting-manager : Day / Golden Sunset / Starlit Night simulation
     2. pool-water             : Animated caustic texture scroll + wave mesh
     3. fountain-jets          : Arcing water streams + expanding ripple rings
     4. swaying-foliage        : Subtle desert breeze sine-wave motion
     5. desert-clouds          : Drifting layered translucent cumulus clouds
     6. firepit-flame          : Flickering desert firepit flame cones + glow
     7. firefly-motes          : Floating warm lantern particles at dusk/night
     8. sliding-door           : Smooth click-to-slide glass villa door
     9. ceiling-fan            : Interactive multi-speed ceiling fan (0/1/2)
    10. room-light-switch      : Interactive wall switch toggling suite lamps
    11. interactive-hotspot    : Hover scale/label + click facility info card
    12. proximity-trigger      : Auto-displays info card when guest approaches
    13. resort-navigator       : Smooth fade-teleport & Guided Tour controller
    14. texture-repeat         : Helper to cleanly configure UV tiling & anisotropy
   ============================================================================ */

const FACILITY_DATA = {
  entrance: {
    eyebrow: "Arrival & Concierge",
    title: "Reception Pavilion",
    desc: "Step beneath the hand-carved Moroccan horseshoe arch into our shaded reception courtyard. Our 24-hour concierge team arranges private dune excursions, airport transfers, and sunset camel rides.",
    tags: ["24h Concierge", "Welcome Mint Tea", "Dune Transfers"],
    rate: "Check-in 2:00 PM",
    rateSub: "· Complimentary arrival refreshments"
  },
  pool: {
    eyebrow: "Central Oasis",
    title: "Sunken Turquoise Pool",
    desc: "A serene 11-metre mosaic-tiled infinity pool cooled naturally inside honed travertine coping. Relax under octagonal canvas parasols on handcrafted teak loungers with poolside service all day.",
    tags: ["Heated Nights", "Teak Loungers", "Poolside Service"],
    rate: "Open 6 AM – 11 PM",
    rateSub: "· Underwater amber lighting at dusk"
  },
  suite: {
    eyebrow: "Luxury Accommodation",
    title: "Sandstone Courtyard Suite",
    desc: "Private limewashed adobe sanctuary featuring a king-size four-poster canopy bed, hand-woven kilim rug, whisper-quiet ceiling fan, and sliding glass doors opening straight onto the pool terrace. Try clicking the door, fan, or wall light switch!",
    tags: ["King Canopy Bed", "48 m² Suite", "Private Terrace"],
    rate: "$380",
    rateSub: "/ night · Breakfast included"
  },
  restaurant: {
    eyebrow: "Open-Air Dining",
    title: "Al-Fresco Dune Restaurant",
    desc: "Gather beneath our cedar-beam pergola beside a warm terracotta plaster wall for wood-fired flatbreads, spiced lamb tagines, and chilled citrus spritzes lit by pierced antique brass lanterns.",
    tags: ["Mediterranean & Desert Grill", "12-Seat Terrace", "Live Oud Fridays"],
    rate: "7 AM – 10:30 PM",
    rateSub: "· Reservations recommended"
  },
  fountain: {
    eyebrow: "Garden Sanctuary",
    title: "Tiered Fountain Garden",
    desc: "A cooling courtyard oasis anchored by a carved multi-tiered limestone fountain, ringed by towering date palms, blue-green agave rosettes, and classical terracotta amphora planters.",
    tags: ["Shaded Courtyard", "Date Palms", "Quiet Reflection"],
    rate: "Open All Day",
    rateSub: "· Natural evaporative microclimate"
  },
  firepit: {
    eyebrow: "Evening Lounge",
    title: "Sunken Desert Firepit",
    desc: "As golden sunset deepens into starlit desert night, unwind on curved linen banquettes around the crackling cedar firepit beneath brass lanterns and glowing dusk fireflies.",
    tags: ["Cedar Firebowl", "Curved Banquettes", "Stargazing Deck"],
    rate: "Lit 6:00 PM Daily",
    rateSub: "· Toggle Sunset or Night above"
  }
};

// Camera viewpoints (positioned with clear sightlines & eye height 1.65m)
const VIEWPOINTS = {
  entrance:   { pos: "0 0 25.0",     rotY: 0,    facility: null },
  reception:  { pos: "-2.2 0 13.8",  rotY: 42,   facility: "entrance" },
  pool:       { pos: "0.5 0 6.8",    rotY: 0,    facility: "pool" },
  suite:      { pos: "-8.0 0 -0.35", rotY: 96,   facility: "suite" },
  restaurant: { pos: "0.5 0 -7.6",   rotY: 0,    facility: "restaurant" },
  fountain:   { pos: "7.8 0 0.8",    rotY: -72,  facility: "fountain" },
  firepit:    { pos: "6.8 0 12.2",   rotY: -55,  facility: "firepit" }
};

/* ---------- 1. Texture UV Repeat Helper ---------- */
AFRAME.registerComponent("texture-repeat", {
  schema: {
    x: { type: "number", default: 1 },
    y: { type: "number", default: 1 },
    aniso: { type: "number", default: 4 }
  },
  init() {
    this.apply();
    this.el.addEventListener("materialtextureloaded", () => this.apply());
  },
  apply() {
    const mesh = this.el.getObject3D("mesh");
    if (!mesh) return;
    mesh.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      mats.forEach((m) => {
        ["map", "bumpMap", "normalMap", "roughnessMap"].forEach((key) => {
          const tex = m[key];
          if (tex) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(this.data.x, this.data.y);
            tex.anisotropy = this.data.aniso;
            tex.needsUpdate = true;
          }
        });
      });
    });
  }
});

/* ---------- 2. GLTF Shadow Helper ---------- */
AFRAME.registerComponent("gltf-shadows", {
  schema: {
    cast: { type: "boolean", default: true },
    receive: { type: "boolean", default: true }
  },
  init() {
    this.el.addEventListener("model-loaded", () => {
      const obj = this.el.getObject3D("mesh");
      if (!obj) return;
      obj.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = this.data.cast;
          node.receiveShadow = this.data.receive;
          // Ensure crisp shading on double-sided foliage
          if (node.material && node.material.side === THREE.DoubleSide) {
            node.material.shadowSide = THREE.DoubleSide;
          }
        }
      });
    });
  }
});

/* ---------- 3. Day / Golden Sunset / Starlit Night Simulation ---------- */
AFRAME.registerComponent("oasis-lighting-manager", {
  schema: {
    mode: { type: "string", default: "golden" } // day | golden | night
  },
  init() {
    this.presets = {
      day: {
        skyTop: "#4f8ec9",
        skyHorizon: "#efe4cf",
        fogColor: "#eadcc4",
        fogDensity: 0.0068,
        sunColor: "#fff5e0",
        sunIntensity: 1.55,
        sunPos: "18 28 20",
        hemiSky: "#cfe6ff",
        hemiGround: "#c7a477",
        hemiIntensity: 0.72,
        ambientColor: "#fff8ee",
        ambientIntensity: 0.25,
        lampIntensity: 0.0,
        poolGlowIntensity: 0.0,
        fireLightIntensity: 0.85,
        starsOpacity: 0.0,
        exposure: 1.0,
        cloudColor: "#fffaf2",
        sunDiscColor: "#fff4c9",
        sunDiscY: 44
      },
      golden: {
        skyTop: "#36507d",
        skyHorizon: "#f2a666",
        fogColor: "#e6b485",
        fogDensity: 0.0078,
        sunColor: "#ffbe7d",
        sunIntensity: 1.48,
        sunPos: "-26 11 16",
        hemiSky: "#f8c394",
        hemiGround: "#8b6344",
        hemiIntensity: 0.62,
        ambientColor: "#ffe2be",
        ambientIntensity: 0.24,
        lampIntensity: 1.15,
        poolGlowIntensity: 0.85,
        fireLightIntensity: 2.1,
        starsOpacity: 0.22,
        exposure: 1.04,
        cloudColor: "#ffd8b2",
        sunDiscColor: "#ffd28a",
        sunDiscY: 16
      },
      night: {
        skyTop: "#0a1021",
        skyHorizon: "#1e2a45",
        fogColor: "#141d31",
        fogDensity: 0.0095,
        sunColor: "#9eb8e8",
        sunIntensity: 0.34,
        sunPos: "-14 26 -18",
        hemiSky: "#2a3c63",
        hemiGround: "#211913",
        hemiIntensity: 0.36,
        ambientColor: "#354970",
        ambientIntensity: 0.22,
        lampIntensity: 2.35,
        poolGlowIntensity: 2.15,
        fireLightIntensity: 3.1,
        starsOpacity: 0.95,
        exposure: 1.08,
        cloudColor: "#31415e",
        sunDiscColor: "#dce8ff",
        sunDiscY: 36
      }
    };
    this.buildSkyShader();
    this.buildStars();
    this.applyMode(this.data.mode);
  },
  buildSkyShader() {
    const sky = document.querySelector("#oasis-sky");
    if (!sky) return;
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color("#36507d") },
        horizonColor: { value: new THREE.Color("#f2a666") },
        bottomColor: { value: new THREE.Color("#c99c6e") }
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        uniform vec3 bottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = h >= 0.0
            ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.52))
            : mix(horizonColor, bottomColor, pow(clamp(-h * 3.0, 0.0, 1.0), 0.7));
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    sky.getObject3D("mesh").material = mat;
    this.skyMat = mat;
  },
  buildStars() {
    const starEl = document.querySelector("#night-stars");
    if (!starEl) return;
    const count = 480;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 135;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.14 + Math.random() * 0.86); // Upper dome only
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xfff5dc,
      size: 0.9,
      transparent: true,
      opacity: 0.2,
      sizeAttenuation: true,
      depthWrite: false
    });
    starEl.setObject3D("mesh", new THREE.Points(geo, this.starMat));
  },
  applyMode(mode) {
    const p = this.presets[mode] || this.presets.golden;
    this.currentMode = mode;

    // Update sky shader
    if (this.skyMat) {
      this.skyMat.uniforms.topColor.value.set(p.skyTop);
      this.skyMat.uniforms.horizonColor.value.set(p.skyHorizon);
      this.skyMat.uniforms.bottomColor.value.set(p.fogColor);
    }
    // Fog & renderer exposure
    this.el.setAttribute("fog", `type: exponential; color: ${p.fogColor}; density: ${p.fogDensity}`);
    if (this.el.renderer) {
      this.el.renderer.toneMappingExposure = p.exposure;
    }

    // Main sun/moon, hemisphere & ambient
    const sun = document.querySelector("#sun-light");
    if (sun) {
      sun.setAttribute("position", p.sunPos);
      sun.setAttribute("light", `color: ${p.sunColor}; intensity: ${p.sunIntensity}`);
    }
    const hemi = document.querySelector("#hemi-light");
    if (hemi) {
      hemi.setAttribute("light", `color: ${p.hemiSky}; groundColor: ${p.hemiGround}; intensity: ${p.hemiIntensity}`);
    }
    const amb = document.querySelector("#ambient-light");
    if (amb) {
      amb.setAttribute("light", `color: ${p.ambientColor}; intensity: ${p.ambientIntensity}`);
    }

    // Sun / moon visual orb
    const orb = document.querySelector("#sky-orb");
    if (orb) {
      const [sx, , sz] = p.sunPos.split(" ").map(Number);
      orb.setAttribute("position", `${sx * 3.8} ${p.sunDiscY} ${sz * 3.8 - 25}`);
      orb.setAttribute("material", `color: ${p.sunDiscColor}; emissive: ${p.sunDiscColor}; emissiveIntensity: 1.0; shader: flat`);
    }

    // Clouds tint
    document.querySelectorAll(".cloud-puff").forEach((el) => {
      el.setAttribute("material", `color: ${p.cloudColor}; opacity: ${mode === "night" ? 0.25 : 0.78}; transparent: true; roughness: 1`);
    });

    // Stars & fireflies
    if (this.starMat) this.starMat.opacity = p.starsOpacity;
    const flies = document.querySelector("#oasis-fireflies");
    if (flies) flies.setAttribute("visible", mode !== "day");

    // Lantern point lights
    document.querySelectorAll(".lantern-light").forEach((el) => {
      el.setAttribute("light", "intensity", p.lampIntensity);
    });
    // Underwater pool LED lights
    document.querySelectorAll(".pool-led").forEach((el) => {
      el.setAttribute("light", "intensity", p.poolGlowIntensity);
    });
    // Firepit glow baseline
    const fireLight = document.querySelector("#firepit-light");
    if (fireLight) {
      fireLight.setAttribute("data-base", String(p.fireLightIntensity));
    }

    // Update HUD active state
    document.querySelectorAll("[data-time]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.time === mode);
    });
  }
});

/* ---------- 4. Animated Pool Water (Scrolling Caustics + Wave Mesh) ---------- */
AFRAME.registerComponent("pool-water", {
  schema: {
    width: { type: "number", default: 10.6 },
    depth: { type: "number", default: 7.2 },
    speed: { type: "number", default: 0.08 }
  },
  init() {
    const geo = new THREE.PlaneGeometry(this.data.width, this.data.depth, 28, 20);
    geo.rotateX(-Math.PI / 2);
    const loader = new THREE.TextureLoader();
    this.tex = loader.load("assets/textures/water_caustics.jpg");
    this.tex.wrapS = THREE.RepeatWrapping;
    this.tex.wrapT = THREE.RepeatWrapping;
    this.tex.repeat.set(3.2, 2.2);

    this.mat = new THREE.MeshStandardMaterial({
      color: 0x38b6c7,
      map: this.tex,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.72,
      side: THREE.FrontSide
    });
    this.basePos = geo.attributes.position.array.slice();
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.el.setObject3D("mesh", this.mesh);
  },
  tick(time) {
    const t = time * 0.001;
    // Scroll caustics gently
    this.tex.offset.x = (t * this.data.speed) % 1;
    this.tex.offset.y = (t * this.data.speed * 0.65) % 1;
    // Gentle real-time vertex wave undulation
    const pos = this.mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      const x = this.basePos[ix];
      const z = this.basePos[ix + 2];
      pos.array[ix + 1] =
        Math.sin(x * 0.9 + t * 2.1) * 0.022 +
        Math.cos(z * 1.15 - t * 1.7) * 0.018;
    }
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }
});

/* ---------- 5. Animated Fountain Water Jets & Expanding Ripples ---------- */
AFRAME.registerComponent("fountain-jets", {
  schema: { count: { type: "number", default: 36 } },
  init() {
    this.drops = [];
    this.ripples = [];
    const dropGeo = new THREE.SphereGeometry(0.036, 6, 5);
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0xdff8fb,
      emissive: 0x77dbe6,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.82,
      roughness: 0.08
    });

    const streams = 6;
    for (let i = 0; i < this.data.count; i++) {
      const m = new THREE.Mesh(dropGeo, dropMat);
      const stream = i % streams;
      const angle = (stream / streams) * Math.PI * 2;
      this.el.object3D.add(m);
      this.drops.push({
        mesh: m,
        angle,
        phase: (Math.floor(i / streams) / (this.data.count / streams)),
        speed: 0.85 + Math.random() * 0.14
      });
    }

    // 3 expanding translucent basin ripple rings
    const rMat = new THREE.MeshBasicMaterial({
      color: 0xcbf4f8,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    for (let r = 0; r < 3; r++) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.52, 24), rMat.clone());
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.535;
      this.el.object3D.add(ring);
      this.ripples.push({ mesh: ring, phase: r / 3 });
    }
  },
  tick(time) {
    const t = time * 0.001;
    // Animate parabolic arcing jets from top nozzle down to upper & catch basin
    for (const d of this.drops) {
      const p = (t * d.speed + d.phase) % 1;
      const r = 0.05 + p * 1.48;
      const y = 2.42 + (1.05 * p - 2.9 * p * p);
      d.mesh.position.set(Math.cos(d.angle) * r, Math.max(0.54, y), Math.sin(d.angle) * r);
      const s = 0.75 + Math.sin(p * Math.PI) * 0.45;
      d.mesh.scale.set(s, s * 1.35, s);
    }
    // Animate expanding water ripple rings
    for (const rp of this.ripples) {
      const p = (t * 0.42 + rp.phase) % 1;
      const scale = 0.8 + p * 3.1;
      rp.mesh.scale.set(scale, scale, 1);
      rp.mesh.material.opacity = (1 - p) * 0.55;
    }
  }
});

/* ---------- 6. Gentle Desert Breeze Foliage Sway ---------- */
AFRAME.registerComponent("swaying-foliage", {
  schema: {
    amplitude: { type: "number", default: 1.6 },
    speed: { type: "number", default: 0.9 },
    phase: { type: "number", default: 0 }
  },
  init() {
    this.baseRot = {
      x: this.el.object3D.rotation.x,
      z: this.el.object3D.rotation.z
    };
  },
  tick(time) {
    const t = time * 0.001 * this.data.speed + this.data.phase;
    const rad = THREE.MathUtils.degToRad(this.data.amplitude);
    this.el.object3D.rotation.z = this.baseRot.z + Math.sin(t) * rad;
    this.el.object3D.rotation.x = this.baseRot.x + Math.cos(t * 0.78) * rad * 0.55;
  }
});

/* ---------- 7. Drifting Stylized Desert Clouds ---------- */
AFRAME.registerComponent("desert-clouds", {
  schema: { count: { type: "number", default: 9 } },
  init() {
    this.clouds = [];
    for (let i = 0; i < this.data.count; i++) {
      const cluster = document.createElement("a-entity");
      const x = -90 + i * 24 + (Math.random() - 0.5) * 10;
      const y = 26 + (i % 3) * 5.5 + Math.random() * 2;
      const z = -65 + (i % 4) * 32;
      cluster.setAttribute("position", `${x} ${y} ${z}`);

      const puffs = 3 + (i % 2);
      for (let p = 0; p < puffs; p++) {
        const puff = document.createElement("a-sphere");
        puff.classList.add("cloud-puff");
        const r = 3.2 + Math.random() * 2.4;
        puff.setAttribute("radius", r);
        puff.setAttribute("position", `${(p - 1) * 3.8} ${(p % 2) * 0.9} ${(Math.random() - 0.5) * 1.4}`);
        puff.setAttribute("scale", `${1.6 + Math.random() * 0.4} 0.44 1.05`);
        puff.setAttribute("segments-width", 10);
        puff.setAttribute("segments-height", 7);
        puff.setAttribute("material", "color: #ffd8b2; opacity: 0.78; transparent: true; roughness: 1");
        cluster.appendChild(puff);
      }
      this.el.appendChild(cluster);
      this.clouds.push({ el: cluster, speed: 0.6 + Math.random() * 0.65, z, y });
    }
  },
  tick(time, dt) {
    const step = (dt || 16) * 0.001;
    for (const c of this.clouds) {
      let x = c.el.object3D.position.x + c.speed * step;
      if (x > 110) x = -110;
      c.el.object3D.position.x = x;
    }
  }
});

/* ---------- 8. Flickering Firepit Flames + Dynamic Light ---------- */
AFRAME.registerComponent("firepit-flame", {
  init() {
    this.flames = [];
    const colors = ["#ffdf73", "#ff962e", "#ff531a", "#ffbe44"];
    for (let i = 0; i < 4; i++) {
      const cone = document.createElement("a-cone");
      cone.setAttribute("radius-bottom", 0.24 - i * 0.035);
      cone.setAttribute("radius-top", 0.01);
      cone.setAttribute("height", 0.58 + (i % 2) * 0.24);
      cone.setAttribute("position", `${(i - 1.5) * 0.07} ${0.58 + i * 0.02} ${(i % 2 - 0.5) * 0.08}`);
      cone.setAttribute("material", `color: ${colors[i]}; emissive: ${colors[i]}; emissiveIntensity: 1.4; transparent: true; opacity: ${0.86 - i * 0.1}; shader: flat`);
      this.el.appendChild(cone);
      this.flames.push({ el: cone, phase: i * 1.9, baseH: 0.58 + (i % 2) * 0.24 });
    }
    this.lightEl = this.el.querySelector("#firepit-light");
  },
  tick(time) {
    const t = time * 0.001;
    for (const f of this.flames) {
      const flicker = 0.85 + Math.sin(t * 11 + f.phase) * 0.16 + Math.cos(t * 19 + f.phase) * 0.09;
      f.el.object3D.scale.set(0.95 + Math.sin(t * 8 + f.phase) * 0.1, flicker, 0.95);
      f.el.object3D.rotation.z = Math.sin(t * 7 + f.phase) * 0.09;
    }
    if (this.lightEl) {
      const base = parseFloat(this.lightEl.getAttribute("data-base") || "2.1");
      const l = base + Math.sin(t * 13) * 0.28 + Math.cos(t * 23) * 0.12;
      this.lightEl.setAttribute("light", "intensity", Math.max(0.2, l));
    }
  }
});

/* ---------- 9. Floating Desert Night Fireflies ---------- */
AFRAME.registerComponent("firefly-motes", {
  schema: { count: { type: "number", default: 28 } },
  init() {
    this.motes = [];
    const geo = new THREE.SphereGeometry(0.042, 6, 5);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffe599 });
    for (let i = 0; i < this.data.count; i++) {
      const m = new THREE.Mesh(geo, mat);
      const bx = 4 + Math.random() * 14;
      const by = 0.7 + Math.random() * 2.4;
      const bz = -6 + Math.random() * 18;
      m.position.set(bx, by, bz);
      this.el.object3D.add(m);
      this.motes.push({ mesh: m, bx, by, bz, phase: Math.random() * 6.28, speed: 0.45 + Math.random() * 0.65 });
    }
  },
  tick(time) {
    if (!this.el.object3D.visible) return;
    const t = time * 0.001;
    for (const f of this.motes) {
      f.mesh.position.x = f.bx + Math.sin(t * f.speed + f.phase) * 0.55;
      f.mesh.position.y = f.by + Math.cos(t * f.speed * 1.3 + f.phase) * 0.35;
      f.mesh.position.z = f.bz + Math.sin(t * f.speed * 0.8 + f.phase * 2) * 0.45;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + f.phase);
      f.mesh.scale.setScalar(0.6 + pulse * 0.7);
    }
  }
});

/* ---------- 10. Interactive Sliding Glass Door ---------- */
AFRAME.registerComponent("sliding-door", {
  schema: {
    slideOffset: { type: "number", default: 1.5 },
    closedZ: { type: "number", default: 0.76 },
    open: { type: "boolean", default: true }
  },
  init() {
    this.startZ = this.data.closedZ;
    this.targetZ = this.data.open ? this.startZ - this.data.slideOffset : this.startZ;
    this.el.object3D.position.z = this.targetZ;
    this.el.classList.add("clickable");
    this.el.addEventListener("click", () => {
      this.data.open = !this.data.open;
      this.targetZ = this.data.open ? this.startZ - this.data.slideOffset : this.startZ;
      showHoverLabel(this.data.open ? "Suite Door Opened" : "Suite Door Closed");
    });
    this.el.addEventListener("mouseenter", () => {
      showHoverLabel(this.data.open ? "Click to close glass door" : "Click to slide door open");
    });
    this.el.addEventListener("mouseleave", hideHoverLabel);
  },
  tick(time, dt) {
    const cur = this.el.object3D.position.z;
    const diff = this.targetZ - cur;
    if (Math.abs(diff) > 0.003) {
      this.el.object3D.position.z += diff * Math.min(1, (dt || 16) * 0.0055);
    }
  }
});

/* ---------- 11. Interactive Multi-Speed Ceiling Fan ---------- */
AFRAME.registerComponent("ceiling-fan", {
  schema: { speedLevel: { type: "number", default: 1 } }, // 0=Off, 1=Low, 2=High
  init() {
    this.speeds = [0, 2.2, 5.8];
    this.labels = ["Fan: Off", "Fan: Gentle Breeze", "Fan: High Speed"];
    this.el.classList.add("clickable");
    this.el.addEventListener("click", () => {
      this.data.speedLevel = (this.data.speedLevel + 1) % 3;
      showHoverLabel(this.labels[this.data.speedLevel]);
    });
    this.el.addEventListener("mouseenter", () => {
      showHoverLabel(`Click ceiling fan (${this.labels[this.data.speedLevel]})`);
    });
    this.el.addEventListener("mouseleave", hideHoverLabel);
  },
  tick(time, dt) {
    const w = this.speeds[this.data.speedLevel] || 0;
    if (w > 0) {
      this.el.object3D.rotation.y += w * ((dt || 16) * 0.001);
    }
  }
});

/* ---------- 12. Interactive Suite Wall Light Switch ---------- */
AFRAME.registerComponent("room-light-switch", {
  schema: { on: { type: "boolean", default: true } },
  init() {
    this.el.classList.add("clickable");
    this.el.addEventListener("click", () => {
      this.data.on = !this.data.on;
      const intensity = this.data.on ? 1.55 : 0;
      document.querySelectorAll(".suite-lamp").forEach((l) => {
        l.setAttribute("light", "intensity", intensity);
      });
      this.el.setAttribute("color", this.data.on ? "#d4a657" : "#6a5a4a");
      showHoverLabel(this.data.on ? "Suite Lights: ON" : "Suite Lights: OFF");
    });
    this.el.addEventListener("mouseenter", () => {
      showHoverLabel("Click to toggle suite lamps");
    });
    this.el.addEventListener("mouseleave", hideHoverLabel);
  }
});

/* ---------- 13. Interactive Info Hotspot (Click + Hover feedback) ---------- */
AFRAME.registerComponent("interactive-hotspot", {
  schema: {
    facility: { type: "string", default: "pool" },
    label: { type: "string", default: "Explore Facility" }
  },
  init() {
    this.baseScale = this.el.object3D.scale.clone();
    this.el.classList.add("clickable");
    this.el.addEventListener("mouseenter", () => {
      this.el.object3D.scale.set(
        this.baseScale.x * 1.12,
        this.baseScale.y * 1.12,
        this.baseScale.z * 1.12
      );
      showHoverLabel(this.data.label);
    });
    this.el.addEventListener("mouseleave", () => {
      this.el.object3D.scale.copy(this.baseScale);
      hideHoverLabel();
    });
    this.el.addEventListener("click", () => {
      showFacilityCard(this.data.facility, true);
    });
  }
});

/* ---------- 14. Proximity Trigger (Shows info card when walking close) ---------- */
AFRAME.registerComponent("proximity-trigger", {
  schema: {
    facility: { type: "string", default: "pool" },
    radius: { type: "number", default: 5.5 }
  },
  init() {
    this.inside = false;
    this.camPos = new THREE.Vector3();
    this.myPos = new THREE.Vector3();
    this.lastCheck = 0;
  },
  tick(time) {
    if (time - this.lastCheck < 280) return; // Throttled for zero perf overhead
    this.lastCheck = time;
    const cam = this.el.sceneEl.camera;
    if (!cam) return;
    cam.getWorldPosition(this.camPos);
    this.el.object3D.getWorldPosition(this.myPos);
    const dx = this.camPos.x - this.myPos.x;
    const dz = this.camPos.z - this.myPos.z;
    const dist = Math.hypot(dx, dz);

    if (dist < this.data.radius && !this.inside) {
      this.inside = true;
      if (!window.__cardDismissed[this.data.facility]) {
        showFacilityCard(this.data.facility, false);
      }
    } else if (dist > this.data.radius + 1.8 && this.inside) {
      this.inside = false;
      window.__cardDismissed[this.data.facility] = false;
    }
  }
});

/* ---------- HUD Helper Functions ---------- */
window.__cardDismissed = {};
let activeFacility = null;
let tourTimer = null;
let tourActive = false;

function showHoverLabel(text) {
  const el = document.getElementById("hover-label");
  if (!el) return;
  el.textContent = text;
  el.classList.add("visible");
}

function hideHoverLabel() {
  const el = document.getElementById("hover-label");
  if (el) el.classList.remove("visible");
}

function showFacilityCard(key, force) {
  const data = FACILITY_DATA[key];
  if (!data) return;
  if (force) window.__cardDismissed[key] = false;
  activeFacility = key;

  document.getElementById("info-eyebrow").textContent = data.eyebrow;
  document.getElementById("info-title").textContent = data.title;
  document.getElementById("info-desc").textContent = data.desc;
  document.getElementById("info-rate").innerHTML = `${data.rate} <span>${data.rateSub}</span>`;
  document.getElementById("info-tags").innerHTML = data.tags
    .map((t) => `<span class="meta-chip">${t}</span>`)
    .join("");
  document.getElementById("info-card").classList.add("visible");
}

function closeFacilityCard() {
  document.getElementById("info-card").classList.remove("visible");
  if (activeFacility) window.__cardDismissed[activeFacility] = true;
}

function teleportTo(viewKey) {
  const vp = VIEWPOINTS[viewKey];
  const rig = document.querySelector("#camera-rig");
  const cam = document.querySelector("#player-camera");
  const curtain = document.getElementById("fade-curtain");
  if (!vp || !rig) return;

  if (curtain) curtain.classList.add("active");
  setTimeout(() => {
    rig.setAttribute("position", vp.pos);
    rig.setAttribute("rotation", `0 ${vp.rotY} 0`);
    // Reset look-controls pitch/yaw gently so user faces target directly
    if (cam && cam.components["look-controls"]) {
      cam.components["look-controls"].pitchObject.rotation.x = 0;
      cam.components["look-controls"].yawObject.rotation.y = 0;
    }
    if (vp.facility) {
      showFacilityCard(vp.facility, true);
    } else {
      closeFacilityCard();
    }
    document.querySelectorAll("[data-goto]").forEach((b) => {
      b.classList.toggle("active", b.dataset.goto === viewKey);
    });
    if (curtain) curtain.classList.remove("active");
  }, 240);
}

function toggleGuidedTour() {
  const btn = document.getElementById("tour-btn");
  if (tourActive) {
    clearInterval(tourTimer);
    tourActive = false;
    btn.classList.remove("active");
    btn.textContent = "Guided Tour";
    return;
  }
  const stops = ["entrance", "reception", "pool", "suite", "restaurant", "fountain", "firepit"];
  let idx = 0;
  tourActive = true;
  btn.classList.add("active");
  btn.textContent = "Stop Tour";
  teleportTo(stops[idx]);
  tourTimer = setInterval(() => {
    idx = (idx + 1) % stops.length;
    teleportTo(stops[idx]);
  }, 5500);
}

function setTimeMode(mode) {
  const scene = document.querySelector("a-scene");
  if (scene && scene.components["oasis-lighting-manager"]) {
    scene.components["oasis-lighting-manager"].applyMode(mode);
  }
}

function openBookingModal() {
  document.getElementById("booking-modal").classList.add("open");
  document.getElementById("booking-confirm").classList.remove("show");
}

function closeBookingModal() {
  document.getElementById("booking-modal").classList.remove("open");
}

/* ---------- Wire UI Events & Real Loading Progress ---------- */
document.addEventListener("DOMContentLoaded", () => {
  const scene = document.querySelector("a-scene");
  const assets = document.querySelector("a-assets");
  const bar = document.getElementById("loader-bar");
  const status = document.getElementById("loader-status");
  const loader = document.getElementById("loading-screen");

  let progress = 12;
  const bump = (pct, msg) => {
    progress = Math.max(progress, pct);
    if (bar) bar.style.width = `${progress}%`;
    if (status && msg) status.textContent = msg;
  };

  if (assets) {
    const items = assets.querySelectorAll("a-asset-item, img");
    let loaded = 0;
    const total = Math.max(1, items.length);
    items.forEach((item) => {
      item.addEventListener("loaded", () => {
        loaded++;
        bump(12 + Math.round((loaded / total) * 78), `Loading desert assets (${loaded}/${total})...`);
      });
      item.addEventListener("load", () => {
        loaded++;
        bump(12 + Math.round((loaded / total) * 78), `Loading textures (${loaded}/${total})...`);
      });
    });
    assets.addEventListener("loaded", () => bump(94, "Preparing lighting & oasis reflections..."));
  }

  const hideLoader = () => {
    bump(100, "Welcome to Solara Oasis");
    setTimeout(() => loader && loader.classList.add("hidden"), 350);
  };

  if (scene.hasLoaded) {
    hideLoader();
  } else {
    scene.addEventListener("loaded", hideLoader);
    // Safety fallback so user is never stuck
    setTimeout(hideLoader, 9000);
  }

  // Navigation buttons
  document.querySelectorAll("[data-goto]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (tourActive) toggleGuidedTour();
      teleportTo(btn.dataset.goto);
    });
  });

  // Time-of-day buttons
  document.querySelectorAll("[data-time]").forEach((btn) => {
    btn.addEventListener("click", () => setTimeMode(btn.dataset.time));
  });

  document.getElementById("tour-btn")?.addEventListener("click", toggleGuidedTour);
  document.getElementById("info-close")?.addEventListener("click", closeFacilityCard);
  document.getElementById("reserve-btn")?.addEventListener("click", openBookingModal);
  document.getElementById("info-book-btn")?.addEventListener("click", openBookingModal);
  document.getElementById("modal-close")?.addEventListener("click", closeBookingModal);
  document.getElementById("booking-modal")?.addEventListener("click", (e) => {
    if (e.target.id === "booking-modal") closeBookingModal();
  });

  document.getElementById("booking-form")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const guest = document.getElementById("guest-name").value.trim() || "Guest";
    const room = document.getElementById("room-type").value;
    const nights = document.getElementById("stay-nights").value || "2";
    const confirm = document.getElementById("booking-confirm");
    confirm.textContent = `Reservation preview confirmed for ${guest} — ${room} (${nights} nights). Ref: SOL-${Math.floor(1000 + Math.random() * 9000)}.`;
    confirm.classList.add("show");
  });
});
