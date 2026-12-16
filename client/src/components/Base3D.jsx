// 3D-база на головній сторінці.
// Модель: client/public/models/base.glb (експорт з Blender, файл 3d/base.blend).
// Вузли в моделі:
//   office_main / office_upper (2 поверх) / office_roof
//   warehouse_main / warehouse_roof (дах складу + стеля офісу всередині складу)
//   boxes_main / boxes_roof_01..10 (дах над кожним боксом окремо)
//   site_main (територія), unit_box_01..10 (підлоги боксів)
// Режими: огляд бази -> будівля (дах зникає) -> «Зайти всередину» (як у Google Maps).
// При першому відкритті — в'їзд через КПП (шлагбаум site_barrier_in піднімається).
// Вночі світять ліхтарі і вікна, світло обробляє Bloom.

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, CameraControls, Html, Sky, Stars, Environment, Lightformer, useProgress } from '@react-three/drei';
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { Card, Badge, Button } from './ui.jsx';
import RequestForm from './RequestForm.jsx';

const MODEL = '/models/base.glb';

const BUILDINGS = {
  office: 'Офіс',
  warehouse: 'Склад №1',
  boxes: 'Бокси'
};

// Бокси 01-03 зайняті, але відкриті для прикладу — в них видно речі орендарів
const SHOWCASE = ['box_01', 'box_02', 'box_03'];

// Загальний вигляд на всю базу: позиція камери і точка, куди вона дивиться
const OVERVIEW = [55, 60, 75, -15, 0, -35];

// Камера в огляді не виходить за межі бази і не опускається під землю
const BOUNDARY = new THREE.Box3(new THREE.Vector3(-95, 0, -105), new THREE.Vector3(70, 20, 40));

// Висота очей людини
const EYE = 1.6;

// Точки входу «всередину»: де стоїмо, куди дивимось, рівень підлоги, межі
const WALK_POINTS = {
  office_1: { building: 'office', title: 'Офіс — 1 поверх', at: [33.6, 1.2], look: [33.6, -6], floor: 0.34 },
  office_2: { building: 'office', title: 'Офіс — 2 поверх', at: [35, -3], look: [35, -10], floor: 4.4 },
  warehouse: { building: 'warehouse', title: 'Склад №1', at: [5, -51], look: [5, -60], floor: 1.21 },
  wh_office_1: {
    building: 'warehouse', title: 'Офіс складу — 1 поверх', at: [22.5, -63.5], look: [22.5, -68], floor: 1.21,
    bounds: [18.7, -69.1, 26.6, -62.9]
  },
  wh_office_2: {
    building: 'warehouse', title: 'Офіс складу — 2 поверх', at: [22.5, -64], look: [22.5, -68], floor: 4.76,
    bounds: [18.7, -69.1, 26.6, -62.9]
  }
};

const WALK_LINKS = {
  office: [['office_1', '1 поверх'], ['office_2', '2 поверх']],
  warehouse: [['warehouse', 'Склад'], ['wh_office_1', 'Офіс 1 пов.'], ['wh_office_2', 'Офіс 2 пов.']]
};

// В'їзд через КПП: де стоїть камера на дорозі і куди дивиться
const INTRO_START = [3.5, 1.8, 36];
const INTRO_LOOK = [3.5, 1.6, -20];
const INTRO_TIME = 5.5;

// Вісь, навколо якої піднімається шлагбаум (координати three.js)
const BARRIER_PIVOT = {
  site_barrier_in: new THREE.Vector3(1.55, 0.95, 20.78),
  site_barrier_out: new THREE.Vector3(-1.55, 0.95, 20.78)
};

// Ліхтарні стовпи в Blender: x, y і куди дивиться плече ліхтаря
const POLES = [
  [-12.6, 2, 0], [-12.6, 14, 0], [22.3, 0, Math.PI], [-14, 21, Math.PI / 2],
  [52.4, -14, Math.PI], [52.4, 6, Math.PI], [52.4, 26, Math.PI], [52.4, 46, Math.PI], [52.4, 66, Math.PI],
  [-60, 88.9, -Math.PI / 2], [-30, 88.9, -Math.PI / 2], [0, 88.9, -Math.PI / 2], [30, 88.9, -Math.PI / 2],
  [-80.7, 0, 0], [-80.7, 30, 0], [-80.7, 60, 0], [-28.5, 40, 0], [-28.5, 62, 0],
  [41, 13.35, Math.PI / 2], [10, -23.5, Math.PI / 2], [-9.8, -23.5, Math.PI / 2]
];

// Інші місця, де вночі світло на землі (уже в координатах three.js: x, z, радіус)
const NIGHT_SPOTS = [
  [8.67, -42.5, 7], [16, -42.5, 7], [23.33, -42.5, 7], // доки складу
  [33.6, 8, 8], // вхід в офіс
  [0, 21, 11] // КПП
];

// Матеріали ліхтарів, які вдень вимкнені
const STREET_LAMPS = ['lamp', 'led_head', 'bx_walllamp'];

// Пляма світла на землі: м'яке коло, яке додає яскравості
function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,214,150,1)');
  g.addColorStop(0.45, 'rgba(255,190,110,0.45)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function introSeen() {
  try {
    return sessionStorage.getItem('intro') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return true;
  }
}

const FREE_COLOR = new THREE.Color('#22c55e');
const BUSY_COLOR = new THREE.Color('#ef4444');

// Кліки по підписах не повинні проходити далі в 3D-сцену
const stop = e => e.stopPropagation();

// До якої будівлі належить приміщення з бази даних
function buildingOf(unit) {
  const key = unit.model_key || '';
  if (key.startsWith('box_')) return 'boxes';
  if (key === 'warehouse') return 'warehouse';
  if (key === 'office') return 'office';
  return null;
}

// Чи можна зазирнути в бокс: вільні і показові відкриті, зайняті — зачинені
function isOpen(unit) {
  return unit.status === 'free' || SHOWCASE.includes(unit.model_key);
}

// Кут повороту камери (yaw), щоб дивитись з точки a в точку b
function yawTo(a, b) {
  return Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]));
}

function Loader() {
  const { progress } = useProgress();
  return (
    <Html center>
      <div className="bg-slate-900/80 text-white px-4 py-2 rounded-lg whitespace-nowrap">
        Завантаження бази... {Math.round(progress)}%
      </div>
    </Html>
  );
}

// Готуємо модель один раз: тіні, дахи, підлоги боксів, стіни для зіткнень
function useBase() {
  const { scene } = useGLTF(MODEL);

  return useMemo(() => {
    const fades = {};
    const plates = {};
    const buildings = {};
    const walls = { office: [], warehouse: [], boxes: [] };

    scene.traverse(obj => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      // Траву не затінюємо — інакше на ній видно квадрат від тіні
      obj.receiveShadow = obj.material.name !== 'site_grass';
      // Скло не пише глибину — щоб не мерехтіло, коли шибки одна за одною
      if (obj.material.transparent) obj.material.depthWrite = false;
      // Промінь миші перевіряємо тільки на підлогах боксів, інакше дуже повільно
      if (!obj.name.startsWith('unit_')) obj.raycast = () => null;
    });

    // Стіни і меблі, крізь які не можна пройти
    const wallNodes = { office: ['office_main', 'office_upper'], warehouse: ['warehouse_main'], boxes: ['boxes_main'] };
    for (const [b, names] of Object.entries(wallNodes)) {
      names.forEach(n => scene.getObjectByName(n)?.traverse(obj => { if (obj.isMesh) walls[b].push(obj); }));
    }

    // Частини, які плавно зникають: дахи і 2 поверх офісу
    scene.children.forEach(node => {
      const name = node.name;
      if (!name.includes('_roof') && name !== 'office_upper') return;
      const mats = [];
      node.traverse(obj => {
        if (obj.isMesh) {
          const glassy = obj.material.transparent;
          obj.material = obj.material.clone();
          obj.material.transparent = true;
          // Скло лишається напівпрозорим: запам'ятовуємо його власну прозорість
          mats.push({ mat: obj.material, base: obj.material.opacity, glassy });
        }
      });
      fades[name] = { node, mats, opacity: 1 };
    });

    // Розмір будівлі — по її даху (у боксів дах з 10 частин)
    for (const b of Object.keys(BUILDINGS)) {
      const box = new THREE.Box3();
      scene.children.forEach(node => {
        if (node.name.startsWith(b + '_roof')) box.expandByObject(node);
      });
      box.min.y = 0;
      buildings[b] = { box, center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()) };
    }

    scene.traverse(obj => {
      if (obj.isMesh && obj.name.startsWith('unit_')) {
        obj.material = obj.material.clone();
        const box = new THREE.Box3().setFromObject(obj);
        plates[obj.name.slice(5)] = { mesh: obj, box, baseColor: obj.material.color.clone(), center: box.getCenter(new THREE.Vector3()) };
      }
    });

    // Ліхтарі і вікна — для нічного режиму
    const lamps = [];
    const glass = [];
    let grass = null;
    const seen = new Set();
    scene.traverse(obj => {
      if (!obj.isMesh || seen.has(obj.material)) return;
      const m = obj.material;
      seen.add(m);
      if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.01) {
        lamps.push({ mat: m, base: m.emissiveIntensity, street: STREET_LAMPS.includes(m.name) });
      }
      if (m.name === 'glass') glass.push(m);
      if (m.name === 'site_grass') grass = m;
    });

    // Шлагбауми: запам'ятовуємо, як вони стоять, щоб крутити навколо осі
    const barriers = {};
    for (const name of Object.keys(BARRIER_PIVOT)) {
      const node = scene.getObjectByName(name);
      if (node) barriers[name] = { node, pos: node.position.clone(), quat: node.quaternion.clone() };
    }

    return { scene, fades, plates, buildings, walls, lamps, glass, grass, barriers };
  }, [scene]);
}

// Прогулянка всередині: тягнемо — роззираємось, клік по підлозі — йдемо туди
function WalkController({ walk, walls, padRef }) {
  const { camera, gl } = useThree();
  const st = useRef(null);
  const ring = useRef();
  const raycaster = useMemo(() => new THREE.Raycaster(), []);

  // Стаємо в точку входу одразу (екран у цей момент затемнений)
  useEffect(() => {
    const [x, z] = walk.at;
    const yaw = yawTo(walk.at, walk.look);
    st.current = { pos: new THREE.Vector3(x, 0, z), target: new THREE.Vector3(x, 0, z), yaw, pitch: -0.05, tyaw: yaw, tpitch: -0.05 };
    camera.position.set(x, walk.floor + EYE, z);
    camera.rotation.set(-0.05, yaw, 0, 'YXZ');
  }, [walk, camera]);

  // Куди можна дійти: зупиняємось перед стіною або меблями
  function tryMove(to) {
    const s = st.current;
    const from = s.pos;
    const dir = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
    const dist = dir.length();
    if (dist < 0.05) return;
    dir.normalize();

    let allowed = dist;
    for (const h of [0.45, 1.3]) {
      raycaster.set(new THREE.Vector3(from.x, walk.floor + h, from.z), dir);
      raycaster.far = dist + 1.0;
      const hits = [];
      walls.forEach(m => THREE.Mesh.prototype.raycast.call(m, raycaster, hits));
      hits.forEach(hit => { allowed = Math.min(allowed, hit.distance - 0.6); });
    }
    allowed = Math.max(0, allowed);

    const b = walk.bounds;
    s.target.set(
      THREE.MathUtils.clamp(from.x + dir.x * allowed, b[0], b[2]),
      0,
      THREE.MathUtils.clamp(from.z + dir.z * allowed, b[1], b[3])
    );
  }

  function step(forward, right) {
    const s = st.current;
    const fwd = new THREE.Vector3(-Math.sin(s.tyaw), 0, -Math.cos(s.tyaw));
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
    tryMove(s.target.clone().addScaledVector(fwd, forward).addScaledVector(side, right));
  }

  function turn(angle) {
    st.current.tyaw += angle;
  }

  // Кнопки на екрані
  padRef.current = { step, turn };

  // Точка на підлозі під курсором
  function floorPoint(clientX, clientY) {
    const rect = gl.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);
    raycaster.far = 40;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -walk.floor);
    const p = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
    if (!p || p.distanceTo(camera.position) > 30) return null;
    return p;
  }

  // Миша і палець
  useEffect(() => {
    const el = gl.domElement;
    let down = null;

    function onDown(e) {
      down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
      el.setPointerCapture(e.pointerId);
    }
    function onMove(e) {
      if (down) {
        const dx = e.clientX - down.lx;
        const dy = e.clientY - down.ly;
        down.lx = e.clientX;
        down.ly = e.clientY;
        if (Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 6) down.moved = true;
        const s = st.current;
        s.tyaw += dx * 0.004;
        s.tpitch = THREE.MathUtils.clamp(s.tpitch + dy * 0.004, -1.0, 1.0);
        if (ring.current) ring.current.visible = false;
        return;
      }
      const p = floorPoint(e.clientX, e.clientY);
      if (ring.current) {
        ring.current.visible = !!p;
        if (p) ring.current.position.set(p.x, walk.floor + 0.03, p.z);
      }
    }
    function onUp(e) {
      if (down && !down.moved) {
        const p = floorPoint(e.clientX, e.clientY);
        if (p) tryMove(p);
      }
      down = null;
    }
    function onWheel(e) {
      e.preventDefault();
      step(e.deltaY < 0 ? 1 : -1, 0);
    }
    function onKey(e) {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') step(1.2, 0);
      else if (k === 's' || k === 'arrowdown') step(-1.2, 0);
      else if (k === 'a') step(0, -1);
      else if (k === 'd') step(0, 1);
      else if (k === 'arrowleft' || k === 'q') turn(Math.PI / 8);
      else if (k === 'arrowright' || k === 'e') turn(-Math.PI / 8);
      else return;
      e.preventDefault();
    }

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    el.style.touchAction = 'none';
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      el.style.touchAction = '';
    };
  });

  // Плавний рух і поворот камери
  useFrame((_, delta) => {
    const s = st.current;
    if (!s) return;
    const k = 1 - Math.exp(-6 * delta);
    s.pos.lerp(s.target, k);
    s.yaw += (s.tyaw - s.yaw) * k * 1.5;
    s.pitch += (s.tpitch - s.pitch) * k * 1.5;
    camera.position.set(s.pos.x, walk.floor + EYE, s.pos.z);
    camera.rotation.set(s.pitch, s.yaw, 0, 'YXZ');
  });

  // Кільце на підлозі: показує, куди підемо
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} renderOrder={10}>
      <ringGeometry args={[0.28, 0.4, 40]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} depthTest={false} />
    </mesh>
  );
}

// Піднімаємо або опускаємо шлагбаум (кут у радіанах)
const Z_AXIS = new THREE.Vector3(0, 0, 1);
function setBarrier(barriers, name, angle) {
  const part = barriers[name];
  if (!part) return;
  const pivot = BARRIER_PIVOT[name];
  // Вхідний шлагбаум дивиться вправо (+x), вихідний — вліво, тому крутимо в різні боки
  const q = new THREE.Quaternion().setFromAxisAngle(Z_AXIS, name.endsWith('_in') ? angle : -angle);
  part.node.position.copy(part.pos).sub(pivot).applyQuaternion(q).add(pivot);
  part.node.quaternion.copy(q).multiply(part.quat);
}

const ease = x => x * x * (3 - 2 * x);
const easeOut = x => 1 - Math.pow(1 - x, 3);
// Яка частина відрізка часу [a, b] минула (від 0 до 1)
const span = (t, a, b) => THREE.MathUtils.clamp((t - a) / (b - a), 0, 1);

// В'їзд на базу: під'їжджаємо до КПП, шлагбаум піднімається,
// проїжджаємо і камера злітає вгору до загального вигляду бази
function IntroCamera({ barriers, onDone }) {
  const { camera } = useThree();
  const time = useRef(0);
  const done = useRef(false);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    camera.fov = 45;
    camera.near = 0.3;
    camera.updateProjectionMatrix();
    return () => setBarrier(barriers, 'site_barrier_in', 0);
  }, [camera, barriers]);

  useFrame((_, delta) => {
    // Перші кадри бувають довгими (компіляція шейдерів) — не пропускаємо анімацію
    const t = (time.current += Math.min(delta, 1 / 30));

    // Шлагбаум: вгору, а коли проїхали — вниз
    const up = easeOut(span(t, 0.3, 1.5)) - ease(span(t, 3.4, 4.6));
    setBarrier(barriers, 'site_barrier_in', up * 1.45);

    const drive = ease(span(t, 0.2, 2.7));
    const fly = span(t, 2.6, INTRO_TIME);
    // Їдемо по смузі в'їзду до самих воріт і трохи за них
    pos.set(INTRO_START[0], INTRO_START[1] + drive * 0.4, INTRO_START[2] - drive * 26);
    look.set(...INTRO_LOOK);
    if (fly > 0) {
      // Злітаємо: висота набирається швидше, ніж камера відлітає назад
      const k = ease(fly);
      const h = easeOut(fly);
      pos.set(
        THREE.MathUtils.lerp(pos.x, OVERVIEW[0], k),
        THREE.MathUtils.lerp(pos.y, OVERVIEW[1], h),
        THREE.MathUtils.lerp(pos.z, OVERVIEW[2], k)
      );
      look.set(
        THREE.MathUtils.lerp(INTRO_LOOK[0], OVERVIEW[3], k),
        THREE.MathUtils.lerp(INTRO_LOOK[1], OVERVIEW[4], k),
        THREE.MathUtils.lerp(INTRO_LOOK[2], OVERVIEW[5], k)
      );
    }
    camera.position.copy(pos);
    camera.lookAt(look);

    if (t >= INTRO_TIME && !done.current) {
      done.current = true;
      onDone();
    }
  });

  return null;
}

// Екскурсія базою (~33 с): в'їзд через КПП -> ряд боксів -> склад зовні і всередині -> офіс -> огляд.
// Розділи для підписів на екрані: з якої секунди починаються
const TOUR_CHAPTERS = [0, 6, 16.5, 26, 30.5];
const TOUR_TIME = 33;

// Точки маршруту камери: час, де камера, куди дивиться. Рахуємо від розмірів будівель у моделі
function tourKeys(info) {
  const W = info.buildings.warehouse;
  const O = info.buildings.office;
  const p1 = info.plates.box_01;
  const p10 = info.plates.box_10;
  const xd = p1.box.max.x; // бік боксів з воротами
  const z1 = p1.center.z;
  const z10 = p10.center.z;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  return [
    [0, v(...INTRO_START), v(...INTRO_LOOK)],
    [1.5, v(3.5, 1.8, 33), v(...INTRO_LOOK)],
    [3.5, v(3.5, 2.2, 14), v(-8, 2, 0)],
    [6, v(-22, 9, z1 + 12), v(xd - 4, 1.5, z1)],
    [8, v(xd + 15, 7.5, z1 + 4), v(xd - 4, 1.5, z1 - 8)],
    [14, v(xd + 15, 7.5, z10 + 2), v(xd - 4, 1.5, z10 - 10)],
    [16.2, v(xd + 12, 20, z10 + 6), v(W.center.x, 2, W.center.z)],
    [17.8, v(W.box.min.x - 6, 15, W.box.max.z + 14), v(W.center.x + 6, 2, W.box.max.z)],
    [19, v(W.center.x + 24, 10, W.box.max.z + 24), v(W.center.x + 8, 2, W.box.max.z)],
    [21.5, v(W.center.x, 16, W.box.max.z + 3), v(W.center.x, 0, W.center.z - 2)],
    [24, v(W.box.max.x + 3, 14, W.center.z), v(W.center.x - 8, 0, W.center.z - 4)],
    [26.5, v(O.center.x - 6, 18, O.center.z - 22), v(O.center.x, 3, O.center.z)],
    [29, v(O.center.x + 16, 12, O.center.z + 16), v(O.center.x, 1.5, O.center.z)],
    [TOUR_TIME - 1.2, v(...OVERVIEW.slice(0, 3)), v(...OVERVIEW.slice(3))],
    [TOUR_TIME, v(...OVERVIEW.slice(0, 3)), v(...OVERVIEW.slice(3))]
  ];
}

// Що ховаємо під час екскурсії, щоб було видно всередині
function tourHidden(t, name, openBox) {
  if (name.startsWith('boxes_roof_')) return t > 6 && t < 16 && openBox(name);
  if (name === 'warehouse_roof') return t > 19.5 && t < 26;
  if (name === 'office_roof') return t > 25.5 && t < 31;
  if (name === 'office_upper') return t > 27.8 && t < 31;
  return false;
}

function TourCamera({ info, timeRef, onChapter, progressRef, onDone }) {
  const { camera } = useThree();
  const chapter = useRef(-1);
  const done = useRef(false);
  const keys = useMemo(() => tourKeys(info), [info]);
  const goalPos = useMemo(() => new THREE.Vector3(), []);
  const goalLook = useMemo(() => new THREE.Vector3(), []);
  const look = useRef(null);

  useEffect(() => {
    timeRef.current = 0;
    camera.fov = 45;
    camera.near = 0.3;
    camera.updateProjectionMatrix();
    return () => {
      setBarrier(info.barriers, 'site_barrier_in', 0);
      timeRef.current = null;
    };
  }, [camera, info, timeRef]);

  useFrame((_, delta) => {
    const t = (timeRef.current += Math.min(delta, 1 / 30));

    setBarrier(info.barriers, 'site_barrier_in', (easeOut(span(t, 0.3, 1.5)) - ease(span(t, 4.3, 5.5))) * 1.45);

    // Де камера мала б бути зараз: між двома точками маршруту
    let i = 0;
    while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
    const [t0, p0, l0] = keys[i];
    const [t1, p1, l1] = keys[i + 1];
    const f = THREE.MathUtils.clamp((t - t0) / (t1 - t0), 0, 1);
    goalPos.lerpVectors(p0, p1, f);
    goalLook.lerpVectors(l0, l1, f);

    // Камера плавно «доганяє» маршрут — так повороти виходять м'якими, без ривків
    if (!look.current) {
      look.current = goalLook.clone();
      camera.position.copy(goalPos);
    }
    const k = 1 - Math.exp(-2.6 * Math.min(delta, 1 / 30));
    camera.position.lerp(goalPos, k);
    look.current.lerp(goalLook, k);
    camera.lookAt(look.current);

    let c = 0;
    while (c < TOUR_CHAPTERS.length - 1 && t >= TOUR_CHAPTERS[c + 1]) c++;
    if (c !== chapter.current) {
      chapter.current = c;
      onChapter(c);
    }
    if (progressRef.current) progressRef.current.style.width = Math.min(100, (t / TOUR_TIME) * 100) + '%';

    if (t >= TOUR_TIME && !done.current) {
      done.current = true;
      onDone();
    }
  });

  return null;
}

// Вночі під ліхтарями і біля воріт на землі світлі плями
function NightPools({ plates }) {
  const spots = useMemo(() => {
    const list = POLES.map(([x, y, a]) => [x + 1.55 * Math.cos(a), -(y + 1.55 * Math.sin(a)), 9]);
    // Ліхтар над воротами кожного бокса
    for (const [key, plate] of Object.entries(plates)) {
      if (key.startsWith('box_')) list.push([plate.box.max.x + 1.2, plate.center.z, 5]);
    }
    return list.concat(NIGHT_SPOTS);
  }, [plates]);

  const material = useMemo(() => new THREE.MeshBasicMaterial({
    map: makeGlowTexture(),
    color: '#ffc58a',
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }), []);

  return spots.map(([x, z, r], i) => (
    <mesh key={i} position={[x, 0.09, z]} rotation-x={-Math.PI / 2} material={material} renderOrder={2}>
      <planeGeometry args={[r * 2, r * 2]} />
    </mesh>
  ));
}

function Scene({ base, units, focus, setFocus, selected, setSelected, floor, walk, padRef, intro, onIntroDone, night, tour, tourTime, onChapter, progressRef, onTourDone, onWheelHint }) {
  const { camera, gl } = useThree();
  const controls = useRef();
  const wasWalk = useRef(false);
  const [hover, setHover] = useState(null);
  const info = base;

  // Підлоги боксів фарбуємо за статусом, коли дивимось на бокси
  useEffect(() => {
    for (const [key, plate] of Object.entries(info.plates)) {
      const unit = units.find(u => u.model_key === key);
      const mat = plate.mesh.material;
      if (unit && focus === 'boxes' && !walk) {
        mat.color.copy(unit.status === 'free' ? FREE_COLOR : BUSY_COLOR);
        mat.emissive.copy(unit.id === selected?.id ? mat.color : new THREE.Color(0));
        mat.emissiveIntensity = 0.5;
      } else {
        mat.color.copy(plate.baseColor);
        mat.emissive.set(0);
      }
    }
  }, [info, units, focus, selected, walk]);

  // Коліщатко миші гортає сторінку, а карта наближається тільки з Ctrl (як у Google Maps на сайтах).
  // На телефоні: пальцем вгору-вниз гортаємо сторінку, вліво-вправо крутимо базу, двома пальцями — наближення.
  useEffect(() => {
    const c = controls.current;
    if (!c || walk || intro || tour) return;
    const A = c.constructor.ACTION;
    const canvas = gl.domElement;
    const box = canvas.parentElement;
    c.mouseButtons.wheel = A.NONE;
    canvas.style.touchAction = 'pan-y';

    // Спрацьовує раніше, ніж обробник камери, і вирішує, чи наближати
    function onWheel(e) {
      const zoom = e.ctrlKey || e.metaKey;
      c.mouseButtons.wheel = zoom ? A.DOLLY : A.NONE;
      if (!zoom) onWheelHint();
    }
    box.addEventListener('wheel', onWheel, { capture: true });
    return () => {
      box.removeEventListener('wheel', onWheel, { capture: true });
      c.mouseButtons.wheel = A.DOLLY;
      canvas.style.touchAction = 'none';
    };
  }, [walk, intro, tour, gl, onWheelHint]);

  // День / ніч: ліхтарі, вікна і відбиття неба
  useEffect(() => {
    for (const { mat, base: power, street } of info.lamps) {
      mat.emissiveIntensity = night ? power * 1.6 : street ? 0 : power;
    }
    for (const mat of info.glass) {
      mat.emissive.set(night ? '#ffbe73' : '#000000');
      mat.emissiveIntensity = night ? 2.2 : 0;
    }
  }, [night, info]);

  // Всередині ширший кут огляду
  useEffect(() => {
    camera.fov = walk ? 70 : 45;
    camera.near = walk ? 0.05 : 0.5;
    camera.updateProjectionMatrix();
  }, [walk, camera]);

  // Межі руху камери в огляді
  useEffect(() => {
    controls.current?.setBoundary(BOUNDARY);
  }, [walk, intro, tour]);

  // Політ камери: огляд бази / будівля / бокс
  useEffect(() => {
    const c = controls.current;
    if (walk || intro || tour || !c) return;
    // Після прогулянки ставимо камеру одразу, без прольоту крізь стіни
    const smooth = !wasWalk.current;
    wasWalk.current = false;

    if (!focus) {
      c.setLookAt(...OVERVIEW, smooth);
      return;
    }
    const plate = selected && info.plates[selected.model_key];
    if (plate) {
      // На бокс дивимось згори з боку воріт
      const p = plate.center;
      c.setLookAt(p.x + 7, p.y + 16, p.z + 2, p.x, p.y + 1, p.z, smooth);
      return;
    }
    const { center, size } = info.buildings[focus];
    const dist = Math.max(size.x, size.z) * 0.85 + 12;
    const dir = new THREE.Vector3(0.35, 1, 0.75).normalize();
    c.setLookAt(
      center.x + dir.x * dist, center.y + dir.y * dist, center.z + dir.z * dist,
      center.x, 1, center.z,
      smooth
    );
  }, [focus, selected, walk, intro, tour, info]);

  // Після прогулянки і після в'їзду камера вже на місці — ставимо без прольоту
  useEffect(() => {
    if (walk || intro || tour) wasWalk.current = true;
  }, [walk, intro, tour]);

  // Ближня площина відсікання залежить від відстані — так далеко нічого не мерехтить
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    if (!walk && !intro && !tour && controls.current) {
      controls.current.getTarget(target);
      const near = THREE.MathUtils.clamp(camera.position.distanceTo(target) * 0.02, 0.3, 4);
      if (Math.abs(near - camera.near) > 0.05) {
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    }

    // Плавно ховаємо дахи і 2 поверх
    for (const [name, part] of Object.entries(info.fades)) {
      let goal = 1;
      if (tour) {
        const openBox = n => {
          const unit = units.find(u => u.model_key === 'box_' + n.slice(-2));
          return unit && isOpen(unit);
        };
        if (tourTime.current !== null && tourHidden(tourTime.current, name, openBox)) goal = 0;
      } else if (!walk) {
        if (name === 'office_roof' && focus === 'office') goal = 0;
        if (name === 'office_upper' && focus === 'office' && floor === 1) goal = 0;
        if (name === 'warehouse_roof' && focus === 'warehouse') goal = 0;
        if (name.startsWith('boxes_roof_') && focus === 'boxes') {
          const unit = units.find(u => u.model_key === 'box_' + name.slice(-2));
          if (unit && isOpen(unit)) goal = 0;
        }
      }
      part.opacity = walk ? goal : THREE.MathUtils.damp(part.opacity, goal, tour ? 2.5 : 4, delta);
      part.mats.forEach(({ mat, base: alpha, glassy }) => {
        mat.opacity = alpha * part.opacity;
        mat.depthWrite = !glassy && part.opacity > 0.95;
      });
      part.node.visible = part.opacity > 0.02;
    }
  });

  function clickPlate(e) {
    e.stopPropagation();
    if (walk) return;
    const unit = units.find(u => u.model_key === e.object.name.slice(5));
    if (!unit) return;
    setFocus('boxes');
    setSelected(unit);
  }

  return (
    <>
      {intro ? (
        <IntroCamera barriers={info.barriers} onDone={onIntroDone} />
      ) : tour ? (
        <TourCamera info={info} timeRef={tourTime} onChapter={onChapter} progressRef={progressRef} onDone={onTourDone} />
      ) : walk ? (
        <WalkController walk={walk} walls={info.walls[walk.building]} padRef={padRef} />
      ) : (
        <CameraControls
          ref={controls}
          makeDefault
          minDistance={12}
          maxDistance={150}
          maxPolarAngle={Math.PI / 2.2}
          smoothTime={0.6}
        />
      )}

      {night ? (
        <>
          <color attach="background" args={['#0a101c']} />
          <Stars radius={320} depth={60} count={2500} factor={5} fade speed={0.4} />
          <fog attach="fog" args={['#0a101c', 140, 360]} />
          <NightPools plates={info.plates} />
          <EffectComposer multisampling={4}>
            <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.9} />
            <ToneMapping />
          </EffectComposer>
        </>
      ) : (
        <>
          <Sky sunPosition={[80, 60, 60]} turbidity={6} rayleigh={1.2} />
          <fog attach="fog" args={['#cbd5e1', 160, 380]} />
        </>
      )}
      {/* Відбиття для металу і скла (рахується локально, без завантаження картинок) */}
      <Environment resolution={256} frames={1} environmentIntensity={night ? 0.12 : 1}>
        <Lightformer intensity={1.5} position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
        <Lightformer intensity={0.8} color="#bfdbfe" position={[0, 15, -150]} scale={[300, 40, 1]} />
        <Lightformer intensity={0.8} color="#fde68a" position={[150, 15, 0]} rotation-y={-Math.PI / 2} scale={[300, 40, 1]} />
        <Lightformer intensity={0.5} position={[-150, 15, 0]} rotation-y={Math.PI / 2} scale={[300, 40, 1]} />
      </Environment>
      <hemisphereLight args={night ? ['#334155', '#0f172a', 0.25] : ['#dbeafe', '#4d7c0f', 0.6]} />
      {/* Всередині під дахом темно, тому додаємо рівне світло */}
      <ambientLight intensity={walk ? 1.6 : 0} />
      <directionalLight
        position={[80, 120, 60]}
        intensity={night ? 0.35 : 2.4}
        color={night ? '#a5b4fc' : '#ffffff'}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0008}
        shadow-normalBias={0.25}
        shadow-camera-left={-120}
        shadow-camera-right={120}
        shadow-camera-top={120}
        shadow-camera-bottom={-120}
        shadow-camera-near={10}
        shadow-camera-far={350}
      />

      <primitive object={info.scene} onClick={clickPlate} />

      {/* Трава до самого горизонту, щоб при віддаленні не було видно краю землі */}
      {info.grass && (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.08, 0]} material={info.grass} raycast={() => null}>
          <circleGeometry args={[2000, 48]} />
        </mesh>
      )}

      {/* Невидимі коробки навколо будівель: наведення і клік */}
      {!walk && !intro && !tour && Object.entries(info.buildings).map(([b, { center, size }]) => (
        <mesh
          key={b}
          position={[center.x, size.y / 2, center.z]}
          raycast={focus === b ? () => null : THREE.Mesh.prototype.raycast}
          onPointerOver={e => { e.stopPropagation(); setHover(b); document.body.style.cursor = 'pointer'; }}
          onPointerOut={() => { setHover(null); document.body.style.cursor = ''; }}
          onClick={e => { e.stopPropagation(); setSelected(null); setFocus(b); }}
        >
          <boxGeometry args={[size.x + 1, size.y + 0.5, size.z + 1]} />
          <meshBasicMaterial color="#f97316" transparent opacity={hover === b && focus !== b ? 0.18 : 0} depthWrite={false} />
        </mesh>
      ))}

      {/* Назви будівель над дахами */}
      {!walk && !intro && !tour && Object.entries(info.buildings).map(([b, { center, size }]) => (
        <Html key={b} position={[center.x, size.y + 3, center.z]} center zIndexRange={[20, 0]}>
          <button
            onPointerDown={stop}
            onPointerUp={stop}
            onClick={e => { stop(e); setSelected(null); setFocus(b); }}
            className={'px-3 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shadow ' +
              (focus === b ? 'bg-brand text-white' : 'bg-graphite/90 text-white hover:bg-graphite')}
          >
            {BUILDINGS[b]}
          </button>
        </Html>
      ))}

      {/* Номери боксів: великі кнопки, щоб легко натиснути пальцем */}
      {focus === 'boxes' && !walk && !tour && Object.entries(info.plates).map(([key, plate]) => {
        const unit = units.find(u => u.model_key === key);
        if (!unit) return null;
        return (
          <Html key={key} position={[plate.center.x + 2, plate.center.y + 3, plate.center.z]} center zIndexRange={[10, 0]}>
            <button
              onPointerDown={stop}
              onPointerUp={stop}
              onClick={e => { stop(e); setSelected(unit); }}
              className={'px-3 py-1.5 rounded-lg text-sm font-bold whitespace-nowrap shadow-lg ' +
                (unit.status === 'free' ? 'bg-green-500 text-white' : 'bg-red-500 text-white') +
                (selected?.id === unit.id ? ' ring-4 ring-white' : '')}
            >
              {key.slice(4)} · {unit.status === 'free' ? 'вільний' : 'зайнятий'}
            </button>
          </Html>
        );
      })}
    </>
  );
}

// Опис приміщення і кнопка оренди
function UnitInfo({ unit }) {
  const { user } = useAuth();
  const [showForm, setShowForm] = useState(false);
  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <h3 className="font-semibold text-lg">{unit.title}</h3>
        {unit.status === 'free' ? <Badge color="green">Вільне</Badge> : <Badge color="red">Зайняте</Badge>}
      </div>
      <p className="text-slate-600 text-sm mb-2">{unit.description}</p>
      <p className="text-sm">Площа: <b>{unit.area_m2} м²</b> · Ціна: <b>{unit.price_month} грн/міс</b></p>
      {unit.status === 'free' && user?.role !== 'admin' && (
        <Button className="w-full mt-3" onClick={() => setShowForm(true)}>Орендувати</Button>
      )}
      {showForm && <RequestForm unit={unit} onClose={() => setShowForm(false)} />}
    </div>
  );
}

// Панель: справа на комп'ютері, знизу на телефоні
function Panel({ units, focus, setFocus, selected, setSelected, floor, setFloor, walk, enter, exit, onTour }) {
  if (walk) {
    return (
      <Card className="p-4">
        <div className="flex items-center justify-between gap-3 mb-2">
          <h2 className="font-bold">{walk.title}</h2>
          <Button variant="dark" className="text-sm py-1 shrink-0" onClick={exit}>Вийти</Button>
        </div>
        <ul className="text-xs text-slate-600 space-y-0.5 mb-1">
          <li>🖱 Тягніть — роззирнутися</li>
          <li>👆 Натисніть на підлогу — перейти туди</li>
          <li>⬆⬇ або W/S — крок, ⬅➡ — поворот</li>
        </ul>
        {walk.key !== 'box' && (
          <div className="flex flex-wrap gap-2 mt-3">
            {WALK_LINKS[walk.building].map(([key, label]) => (
              <Button key={key} variant={walk.key === key ? 'dark' : 'outline'} className="text-sm py-1" onClick={() => enter(key)}>
                {label}
              </Button>
            ))}
          </div>
        )}
      </Card>
    );
  }

  if (!focus) {
    return (
      <Card className="p-4">
        <h2 className="font-bold text-lg mb-1">Наша база</h2>
        <p className="text-slate-500 text-sm mb-3">
          Натисніть на будівлю або на її назву, щоб зазирнути всередину. Тягніть мишкою, щоб покрутити, а Ctrl + коліщатко наближає.
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(BUILDINGS).map(([b, title]) => (
            <Button key={b} variant="outline" className="text-sm py-1" onClick={() => setFocus(b)}>{title}</Button>
          ))}
        </div>
        <Button className="w-full mt-3 md:hidden" onClick={onTour}>Облетіти базу</Button>
      </Card>
    );
  }

  const list = units
    .filter(u => buildingOf(u) === focus)
    .sort((a, b) => a.model_key.localeCompare(b.model_key));

  const header = (
    <div className="flex items-center justify-between mb-3">
      <h2 className="font-bold text-lg">{BUILDINGS[focus]}</h2>
      <Button variant="outline" className="text-sm py-1" onClick={() => { setSelected(null); setFocus(null); }}>← До бази</Button>
    </div>
  );

  // Офіс і склад здаються цілком — одразу показуємо опис
  if (focus === 'office' || focus === 'warehouse') {
    const unit = list[0];
    return (
      <Card className="p-4">
        {header}
        {unit && <UnitInfo unit={unit} />}
        {focus === 'office' && (
          <div className="flex gap-2 mt-3">
            <Button variant={floor === 1 ? 'dark' : 'outline'} className="text-sm py-1 flex-1" onClick={() => setFloor(1)}>1 поверх</Button>
            <Button variant={floor === 2 ? 'dark' : 'outline'} className="text-sm py-1 flex-1" onClick={() => setFloor(2)}>2 поверх</Button>
          </div>
        )}
        <Button variant="dark" className="w-full mt-3" onClick={() => enter(focus === 'office' ? 'office_' + floor : 'warehouse')}>
          Зайти всередину
        </Button>
      </Card>
    );
  }

  // Бокси
  return (
    <Card className="p-4">
      {header}
      {selected ? (
        <div>
          <button className="text-sm text-slate-500 hover:underline mb-2" onClick={() => setSelected(null)}>← Всі бокси</button>
          <UnitInfo unit={selected} />
          {isOpen(selected) ? (
            <Button variant="dark" className="w-full mt-2" onClick={() => enter('box')}>Зайти всередину</Button>
          ) : (
            <p className="text-sm text-slate-500 mt-3">Бокс зайнятий і зачинений — зазирнути всередину не можна.</p>
          )}
        </div>
      ) : (
        <>
          <p className="text-slate-500 text-sm mb-2">Натисніть на номер бокса на схемі або оберіть зі списку.</p>
          <div className="grid grid-cols-2 gap-2">
            {list.map(u => (
              <button
                key={u.id}
                onClick={() => setSelected(u)}
                className={'p-2 rounded-lg border text-left ' +
                  (u.status === 'free' ? 'border-green-300 bg-green-50 hover:bg-green-100' : 'border-red-200 bg-red-50 hover:bg-red-100')}
              >
                <span className="font-semibold block">{u.title}</span>
                <span className="text-xs text-slate-600">{u.status === 'free' ? 'вільний' : 'зайнятий'} · {u.area_m2} м²</span>
              </button>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

// Кнопки для руху всередині (зручно з телефону)
function WalkPad({ padRef }) {
  const btn = 'w-12 h-12 rounded-xl bg-slate-900/80 text-white text-xl hover:bg-slate-800 active:bg-brand select-none';
  return (
    <div className="grid grid-cols-3 gap-1">
      <span />
      <button className={btn} title="Вперед" onClick={() => padRef.current.step(1.2, 0)}>▲</button>
      <span />
      <button className={btn} title="Повернути ліворуч" onClick={() => padRef.current.turn(Math.PI / 8)}>⟲</button>
      <button className={btn} title="Назад" onClick={() => padRef.current.step(-1.2, 0)}>▼</button>
      <button className={btn} title="Повернути праворуч" onClick={() => padRef.current.turn(-Math.PI / 8)}>⟳</button>
    </div>
  );
}

function BaseScene(props) {
  const base = useBase();
  props.baseRef.current = base;
  return <Scene base={base} {...props} />;
}

// Підписи під час екскурсії: що зараз показуємо + смужка, скільки лишилось
function TourOverlay({ chapter, units, progressRef, onStop }) {
  const free = units.filter(u => (u.model_key || '').startsWith('box_') && u.status === 'free').length;
  const titles = [
    ['В’їзд на базу', 'Охорона на КПП і камери — цілодобово'],
    ['Бокси', free ? `10 боксів по 90 м², зараз вільно ${free}` : '10 боксів по 90 м², ворота 5 м'],
    ['Склад №1', '970 м², три доки для фур і офіс усередині'],
    ['Офіс', '640 м² на двох поверхах, 16 робочих місць'],
    ['Оберіть своє', 'Натисніть на будівлю, щоб зазирнути всередину']
  ];
  const [title, text] = titles[chapter];

  return (
    <>
      <div key={chapter} className="fade-up pointer-events-none absolute z-20 left-4 bottom-8 md:left-8 md:bottom-10 max-w-md">
        <div className="flex items-stretch gap-3">
          <span className="w-1.5 rounded-full bg-brand" />
          <div className="text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]">
            <p className="font-display text-3xl md:text-5xl font-bold leading-tight">{title}</p>
            <p className="mt-1 md:text-lg">{text}</p>
          </div>
        </div>
      </div>

      <button
        onClick={onStop}
        className="absolute z-30 right-4 top-4 px-4 py-2 rounded-md bg-graphite/80 text-white text-sm font-semibold hover:bg-graphite"
      >
        Зупинити
      </button>

      <div className="absolute z-30 inset-x-0 bottom-0 h-1.5 bg-black/30">
        <div ref={progressRef} className="h-full bg-brand" style={{ width: 0 }} />
      </div>
    </>
  );
}

// className — висота блоку; children — заголовок поверх 3D, з'являється після в'їзду
export default function Base3D({ className = 'h-[75vh] min-h-[520px]', children }) {
  const { night } = useTheme();
  const [intro, setIntro] = useState(() => !introSeen());
  const [units, setUnits] = useState([]);
  const [focus, setFocus] = useState(null);
  const [selected, setSelected] = useState(null);
  const [floor, setFloor] = useState(2);
  const [walk, setWalk] = useState(null);
  const [dark, setDark] = useState(false);
  const [tour, setTour] = useState(false);
  const [wheelHint, setWheelHint] = useState(false);
  const hintTimer = useRef(null);
  const [chapter, setChapter] = useState(0);
  const tourTime = useRef(null);
  const progressRef = useRef(null);
  const padRef = useRef({ step() {}, turn() {} });
  const baseRef = useRef(null);

  useEffect(() => {
    api('/units').then(setUnits).catch(() => setUnits([]));
  }, []);

  // Кнопки «Подивитися в 3D» на головній надсилають подію з назвою будівлі
  useEffect(() => {
    function onFocus(e) {
      endIntro();
      setTour(false);
      setWalk(null);
      setSelected(null);
      setFocus(e.detail);
    }
    window.addEventListener('base3d:focus', onFocus);
    return () => window.removeEventListener('base3d:focus', onFocus);
  }, []);

  // Esc пропускає в'їзд і зупиняє екскурсію
  useEffect(() => {
    if (!intro && !tour) return;
    const onKey = e => {
      if (e.key !== 'Escape') return;
      if (intro) endIntro();
      else stopTour();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [intro, tour]);

  // Підказка «Ctrl + коліщатко», коли людина гортає сторінку над картою
  const showWheelHint = useCallback(() => {
    setWheelHint(true);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setWheelHint(false), 1400);
  }, []);

  function startTour() {
    withFade(() => {
      setWalk(null);
      setSelected(null);
      setFocus(null);
      setChapter(0);
      setTour(true);
    });
  }

  function stopTour() {
    withFade(() => setTour(false));
  }

  function endIntro() {
    try { sessionStorage.setItem('intro', '1'); } catch { /* приватний режим */ }
    setIntro(false);
  }

  // Плавне затемнення екрана під час переходу всередину і назад
  function withFade(fn) {
    setDark(true);
    setTimeout(() => {
      fn();
      setTimeout(() => setDark(false), 200);
    }, 300);
  }

  function enter(key) {
    const base = baseRef.current;
    if (!base) return;
    let w;
    if (key === 'box') {
      const plate = base.plates[selected.model_key];
      const c = plate.center;
      const b = plate.box;
      w = {
        key, building: 'boxes', title: selected.title,
        at: [c.x + 6.5, c.z], look: [c.x - 5, c.z], floor: 0.17,
        bounds: [b.min.x + 0.5, b.min.z + 0.5, b.max.x - 0.3, b.max.z - 0.5]
      };
    } else {
      const p = WALK_POINTS[key];
      const box = base.buildings[p.building].box;
      w = {
        ...p, key,
        bounds: p.bounds || [box.min.x + 0.6, box.min.z + 0.6, box.max.x - 0.6, box.max.z - 0.6]
      };
    }
    withFade(() => setWalk(w));
  }

  function exit() {
    withFade(() => setWalk(null));
  }

  return (
    <div className={'relative w-full overflow-hidden ' + (night ? 'bg-[#0a101c] ' : 'bg-slate-300 ') + className}>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: OVERVIEW.slice(0, 3), fov: 45, near: 0.5, far: 1500 }}
        gl={{ toneMapping: THREE.AgXToneMapping, toneMappingExposure: 1.1 }}
      >
        <Suspense fallback={<Loader />}>
          <BaseScene
            baseRef={baseRef}
            units={units}
            focus={focus}
            setFocus={setFocus}
            selected={selected}
            setSelected={setSelected}
            floor={floor}
            walk={walk}
            padRef={padRef}
            intro={intro}
            onIntroDone={endIntro}
            night={night}
            tour={tour}
            tourTime={tourTime}
            onChapter={setChapter}
            progressRef={progressRef}
            onTourDone={() => setTour(false)}
            onWheelHint={showWheelHint}
          />
        </Suspense>
      </Canvas>

      <div className={'absolute inset-0 bg-slate-900 pointer-events-none transition-opacity duration-300 ' + (dark ? 'opacity-100' : 'opacity-0')} />

      {intro && (
        <button
          onClick={endIntro}
          className="absolute z-30 right-4 bottom-4 px-4 py-2 rounded-md bg-graphite/80 text-white text-sm font-semibold hover:bg-graphite"
        >
          Пропустити
        </button>
      )}

      {!intro && !walk && !tour && children}

      {/* Кнопка екскурсії внизу праворуч (на телефоні вона в панелі) */}
      {!intro && !walk && !tour && (
        <button
          onClick={startTour}
          className="group hidden md:flex absolute z-30 right-4 bottom-4 items-center gap-3 pl-3 pr-5 py-3 rounded-lg bg-graphite/90 text-left text-white shadow-xl hover:bg-graphite"
        >
          <span className="w-11 h-11 rounded-full bg-brand flex items-center justify-center transition-transform group-hover:scale-110">
            <svg viewBox="0 0 24 24" className="w-5 h-5 ml-0.5" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
          </span>
          <span>
            <span className="block font-display font-bold">Облетіти базу</span>
            <span className="block text-sm text-slate-300">Екскурсія на пів хвилини</span>
          </span>
        </button>
      )}

      {wheelHint && (
        <div className="pointer-events-none absolute z-40 inset-0 flex items-center justify-center bg-black/25">
          <p className="px-5 py-3 rounded-lg bg-graphite/90 text-white font-semibold">
            Щоб наблизити базу, утримуйте Ctrl і крутіть коліщатко
          </p>
        </div>
      )}

      {tour && <TourOverlay chapter={chapter} units={units} progressRef={progressRef} onStop={stopTour} />}

      {!intro && !tour && <div className="absolute z-30 inset-x-2 bottom-2 max-h-[48%] overflow-y-auto md:inset-x-auto md:bottom-auto md:top-4 md:right-4 md:w-80 md:max-h-[calc(100%-2rem)]">
        <Panel
          units={units}
          focus={focus}
          setFocus={setFocus}
          selected={selected}
          setSelected={setSelected}
          floor={floor}
          setFloor={setFloor}
          walk={walk}
          enter={enter}
          exit={exit}
          onTour={startTour}
        />
      </div>}

      {walk && (
        <div className="absolute z-30 left-4 top-4 md:top-auto md:bottom-6">
          <WalkPad padRef={padRef} />
        </div>
      )}
    </div>
  );
}

useGLTF.preload(MODEL);
