// 3D-база на головній сторінці.
// Модель: client/public/models/base.glb (експорт з Blender, файл 3d/base.blend).
// Вузли в моделі:
//   office_main / office_upper (2 поверх) / office_roof
//   warehouse_main / warehouse_roof (дах складу + стеля офісу всередині складу)
//   boxes_main / boxes_roof_01..10 (дах над кожним боксом окремо)
//   site_main (територія), unit_box_01..10 (підлоги боксів)
// Режими: огляд бази -> будівля (дах зникає) -> «Зайти всередину» (як у Google Maps).

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useGLTF, CameraControls, Html, Sky, Environment, Lightformer, useProgress } from '@react-three/drei';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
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
          obj.material = obj.material.clone();
          obj.material.transparent = true;
          mats.push(obj.material);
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

    return { scene, fades, plates, buildings, walls };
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
      hits.forEach(hit => { allowed = Math.min(allowed, hit.distance - 0.9); });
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

function Scene({ base, units, focus, setFocus, selected, setSelected, floor, walk, padRef }) {
  const { camera } = useThree();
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

  // Всередині ширший кут огляду
  useEffect(() => {
    camera.fov = walk ? 70 : 45;
    camera.near = walk ? 0.05 : 0.5;
    camera.updateProjectionMatrix();
  }, [walk, camera]);

  // Межі руху камери в огляді
  useEffect(() => {
    controls.current?.setBoundary(BOUNDARY);
  }, [walk]);

  // Політ камери: огляд бази / будівля / бокс
  useEffect(() => {
    const c = controls.current;
    if (walk || !c) return;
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
  }, [focus, selected, walk, info]);

  useEffect(() => {
    if (walk) wasWalk.current = true;
  }, [walk]);

  // Ближня площина відсікання залежить від відстані — так далеко нічого не мерехтить
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((_, delta) => {
    if (!walk && controls.current) {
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
      if (!walk) {
        if (name === 'office_roof' && focus === 'office') goal = 0;
        if (name === 'office_upper' && focus === 'office' && floor === 1) goal = 0;
        if (name === 'warehouse_roof' && focus === 'warehouse') goal = 0;
        if (name.startsWith('boxes_roof_') && focus === 'boxes') {
          const unit = units.find(u => u.model_key === 'box_' + name.slice(-2));
          if (unit && isOpen(unit)) goal = 0;
        }
      }
      part.opacity = walk ? goal : THREE.MathUtils.damp(part.opacity, goal, 4, delta);
      part.mats.forEach(m => {
        m.opacity = part.opacity;
        m.depthWrite = part.opacity > 0.95;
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
      {walk ? (
        <WalkController walk={walk} walls={info.walls[walk.building]} padRef={padRef} />
      ) : (
        <CameraControls
          ref={controls}
          makeDefault
          minDistance={12}
          maxDistance={260}
          maxPolarAngle={Math.PI / 2.2}
          smoothTime={0.6}
        />
      )}

      <Sky sunPosition={[80, 60, 60]} turbidity={6} rayleigh={1.2} />
      <fog attach="fog" args={['#cbd5e1', 200, 450]} />
      {/* Відбиття для металу і скла (рахується локально, без завантаження картинок) */}
      <Environment resolution={256} frames={1}>
        <Lightformer intensity={1.5} position={[0, 60, 0]} rotation-x={Math.PI / 2} scale={[300, 300, 1]} />
        <Lightformer intensity={0.8} color="#bfdbfe" position={[0, 15, -150]} scale={[300, 40, 1]} />
        <Lightformer intensity={0.8} color="#fde68a" position={[150, 15, 0]} rotation-y={-Math.PI / 2} scale={[300, 40, 1]} />
        <Lightformer intensity={0.5} position={[-150, 15, 0]} rotation-y={Math.PI / 2} scale={[300, 40, 1]} />
      </Environment>
      <hemisphereLight args={['#dbeafe', '#4d7c0f', 0.6]} />
      {/* Всередині під дахом темно, тому додаємо рівне світло */}
      <ambientLight intensity={walk ? 1.6 : 0} />
      <directionalLight
        position={[80, 120, 60]}
        intensity={2.4}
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

      {/* Невидимі коробки навколо будівель: наведення і клік */}
      {!walk && Object.entries(info.buildings).map(([b, { center, size }]) => (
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
      {!walk && Object.entries(info.buildings).map(([b, { center, size }]) => (
        <Html key={b} position={[center.x, size.y + 3, center.z]} center zIndexRange={[20, 0]}>
          <button
            onPointerDown={stop}
            onPointerUp={stop}
            onClick={e => { stop(e); setSelected(null); setFocus(b); }}
            className={'px-3 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap shadow ' +
              (focus === b ? 'bg-brand text-slate-900' : 'bg-slate-900/85 text-white hover:bg-slate-800')}
          >
            {BUILDINGS[b]}
          </button>
        </Html>
      ))}

      {/* Номери боксів: великі кнопки, щоб легко натиснути пальцем */}
      {focus === 'boxes' && !walk && Object.entries(info.plates).map(([key, plate]) => {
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
function Panel({ units, focus, setFocus, selected, setSelected, floor, setFloor, walk, enter, exit }) {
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
          Натисніть на будівлю або на її назву, щоб зазирнути всередину. Крутіть мишкою або пальцем.
        </p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(BUILDINGS).map(([b, title]) => (
            <Button key={b} variant="outline" className="text-sm py-1" onClick={() => setFocus(b)}>{title}</Button>
          ))}
        </div>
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

export default function Base3D() {
  const [units, setUnits] = useState([]);
  const [focus, setFocus] = useState(null);
  const [selected, setSelected] = useState(null);
  const [floor, setFloor] = useState(2);
  const [walk, setWalk] = useState(null);
  const [dark, setDark] = useState(false);
  const padRef = useRef({ step() {}, turn() {} });
  const baseRef = useRef(null);

  useEffect(() => {
    api('/units').then(setUnits).catch(() => setUnits([]));
  }, []);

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
    <div className="relative w-full h-[75vh] min-h-[520px] bg-slate-200 overflow-hidden">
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
          />
        </Suspense>
      </Canvas>

      <div className={'absolute inset-0 bg-slate-900 pointer-events-none transition-opacity duration-300 ' + (dark ? 'opacity-100' : 'opacity-0')} />

      <div className="absolute z-30 inset-x-2 bottom-2 max-h-[48%] overflow-y-auto md:inset-x-auto md:bottom-auto md:top-4 md:right-4 md:w-80 md:max-h-[calc(100%-2rem)]">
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
        />
      </div>

      {walk && (
        <div className="absolute z-30 left-4 top-4 md:top-auto md:bottom-6">
          <WalkPad padRef={padRef} />
        </div>
      )}
    </div>
  );
}

useGLTF.preload(MODEL);
