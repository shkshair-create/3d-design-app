// 3D Design App: build simple shapes and figures by hand in the browser.
// Everything runs locally. three.js lives in ./vendor/three.

import * as THREE from 'three';
import { OrbitControls } from './vendor/three/jsm/controls/OrbitControls.js';
import { TransformControls } from './vendor/three/jsm/controls/TransformControls.js';
import { GLTFExporter } from './vendor/three/jsm/exporters/GLTFExporter.js';

const FORMAT = '3d-design-app';
const VERSION = 1;

let selected = null;

const PALETTE = ['#e07a5f', '#3d85c6', '#81b29a', '#f2cc8f', '#9d79bc', '#f28482', '#8d99ae'];

const SHAPES = {
  cube: { label: 'Cube', make: () => new THREE.BoxGeometry(1, 1, 1) },
  sphere: { label: 'Sphere', make: () => new THREE.SphereGeometry(0.5, 32, 16) },
  cylinder: { label: 'Cylinder', make: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 32) },
  cone: { label: 'Cone', make: () => new THREE.ConeGeometry(0.5, 1, 32) },
};

// Parts of the simple figure. Positions and sizes are in the figure's own space (feet at y = 0).
const FIGURE_PARTS = [
  { name: 'Body', shape: 'cube', color: '#3d85c6', pos: [0, 0.95, 0], scale: [0.7, 0.9, 0.4] },
  { name: 'Head', shape: 'sphere', color: '#f2cc8f', pos: [0, 1.6, 0], scale: [0.5, 0.5, 0.5] },
  { name: 'Left arm', shape: 'cylinder', color: '#3d85c6', pos: [-0.5, 0.95, 0], scale: [0.2, 0.8, 0.2] },
  { name: 'Right arm', shape: 'cylinder', color: '#3d85c6', pos: [0.5, 0.95, 0], scale: [0.2, 0.8, 0.2] },
  { name: 'Left leg', shape: 'cylinder', color: '#2f4858', pos: [-0.2, 0.4, 0], scale: [0.25, 0.8, 0.25] },
  { name: 'Right leg', shape: 'cylinder', color: '#2f4858', pos: [0.2, 0.4, 0], scale: [0.25, 0.8, 0.25] },
];

// ---------- Renderer, scene, camera ----------

const viewport = document.getElementById('viewport');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setClearColor(0xe9edf2, 1);
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camera.position.set(0, 3, 9);

scene.add(new THREE.HemisphereLight(0xffffff, 0x667788, 1.0));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(5, 10, 7);
scene.add(sun);
scene.add(new THREE.GridHelper(20, 20, 0x9aa5b1, 0xc9d1da));

// Everything the member makes lives under designRoot. Helpers stay outside it.
const designRoot = new THREE.Group();
designRoot.name = 'design';
scene.add(designRoot);

const orbit = new OrbitControls(camera, renderer.domElement);
orbit.target.set(0, 1, 0);
orbit.enableDamping = true;
orbit.update();

const transform = new TransformControls(camera, renderer.domElement);
scene.add(transform);
transform.addEventListener('mouseDown', () => { orbit.enabled = false; });
transform.addEventListener('mouseUp', () => { orbit.enabled = true; });
transform.addEventListener('objectChange', () => refreshPanel());

const selectionBox = new THREE.BoxHelper(designRoot, 0xff9900);
selectionBox.visible = false;
scene.add(selectionBox);

function resize() {
  const w = Math.max(1, viewport.clientWidth);
  const h = Math.max(1, viewport.clientHeight);
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewport);
resize();

function animate() {
  requestAnimationFrame(animate);
  orbit.update();
  if (selected && selectionBox.visible) selectionBox.update();
  renderer.render(scene, camera);
}
animate();

// ---------- Panel elements ----------

const el = {
  list: document.getElementById('object-list'),
  selInfo: document.getElementById('sel-info'),
  name: document.getElementById('name-input'),
  colour: document.getElementById('colour-input'),
  scaleInputs: ['x', 'y', 'z'].map((axis) => document.getElementById(`scale-${axis}`)),
  selectFigure: document.getElementById('select-figure'),
  deleteBtn: document.getElementById('delete-btn'),
  status: document.getElementById('status'),
  modeButtons: [...document.querySelectorAll('[data-mode]')],
  loadInput: document.getElementById('load-input'),
};

const editableControls = [el.name, el.colour, el.deleteBtn, ...el.scaleInputs];

function setStatus(message) {
  el.status.textContent = message;
}

// ---------- Building objects ----------

const nameCounts = {};
let colourIndex = 0;

function nextName(base) {
  nameCounts[base] = (nameCounts[base] || 0) + 1;
  return `${base} ${nameCounts[base]}`;
}

function nextColour() {
  const colour = PALETTE[colourIndex % PALETTE.length];
  colourIndex += 1;
  return colour;
}

function makeMesh(shape, colour, name) {
  const material = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.6, metalness: 0.05 });
  const mesh = new THREE.Mesh(SHAPES[shape].make(), material);
  mesh.name = name;
  mesh.userData.shape = shape;
  return mesh;
}

// Spread new objects out on a grid so they do not land on top of each other.
const SPAWN_X = [0, -1.7, 1.7, -3.4, 3.4];
function spawnPosition(lift) {
  const n = designRoot.children.length;
  return new THREE.Vector3(SPAWN_X[n % SPAWN_X.length], lift, Math.floor(n / SPAWN_X.length) * 1.7);
}

function addShape(shape) {
  const mesh = makeMesh(shape, nextColour(), nextName(SHAPES[shape].label));
  mesh.position.copy(spawnPosition(0.5));
  designRoot.add(mesh);
  select(mesh);
  setStatus(`Added ${mesh.name}.`);
}

function addFigure() {
  const figure = new THREE.Group();
  figure.name = nextName('Figure');
  for (const part of FIGURE_PARTS) {
    const mesh = makeMesh(part.shape, part.color, part.name);
    mesh.position.fromArray(part.pos);
    mesh.scale.fromArray(part.scale);
    figure.add(mesh);
  }
  figure.position.copy(spawnPosition(0));
  designRoot.add(figure);
  select(figure);
  setStatus(`Added ${figure.name}. Select a part to change it.`);
}

// ---------- Selection ----------

function select(obj) {
  selected = obj || null;
  if (selected) {
    transform.attach(selected);
    selectionBox.setFromObject(selected);
    selectionBox.visible = true;
  } else {
    transform.detach();
    selectionBox.visible = false;
  }
  renderList();
  refreshPanel();
}

function firstMesh(obj) {
  let found = null;
  obj.traverse((o) => { if (!found && o.isMesh) found = o; });
  return found;
}

function setColour(obj, hex) {
  obj.traverse((o) => { if (o.isMesh) o.material.color.set(hex); });
}

function refreshPanel() {
  const has = Boolean(selected);
  editableControls.forEach((c) => { c.disabled = !has; });
  el.selectFigure.disabled = !(has && selected.parent && selected.parent !== designRoot);

  if (!has) {
    el.selInfo.textContent = 'Nothing selected. Click a part in the view or in the list.';
    el.name.value = '';
    return;
  }

  if (selected.isGroup) {
    el.selInfo.textContent = 'Whole figure. Colour and size changes apply to all its parts.';
  } else if (selected.parent !== designRoot) {
    el.selInfo.textContent = `Part of a figure (${SHAPES[selected.userData.shape].label.toLowerCase()}).`;
  } else {
    el.selInfo.textContent = `${SHAPES[selected.userData.shape].label}.`;
  }

  el.name.value = selected.name;
  const mesh = firstMesh(selected);
  el.colour.value = mesh ? `#${mesh.material.color.getHexString()}` : '#888888';
  el.scaleInputs.forEach((input, i) => {
    input.value = Number(selected.scale.getComponent(i).toFixed(2));
  });
}

function renderList() {
  el.list.innerHTML = '';
  if (!designRoot.children.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = 'Nothing here yet. Add a shape or a figure above.';
    el.list.appendChild(li);
    return;
  }
  const walk = (parent, depth) => {
    for (const child of parent.children) {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.className = 'list-item' + (child === selected ? ' active' : '');
      btn.style.paddingLeft = `${8 + depth * 16}px`;
      btn.textContent = child.isGroup ? `${child.name} (figure)` : child.name;
      btn.addEventListener('click', () => select(child));
      li.appendChild(btn);
      el.list.appendChild(li);
      if (child.isGroup) walk(child, depth + 1);
    }
  };
  walk(designRoot, 0);
}

// ---------- Editing actions ----------

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
}

function deleteSelected() {
  if (!selected) return;
  const obj = selected;
  const parent = obj.parent;
  const label = obj.name;
  select(null);
  obj.removeFromParent();
  disposeTree(obj);
  // A figure with no parts left is removed too.
  if (parent && parent !== designRoot && parent.children.length === 0) {
    parent.removeFromParent();
  }
  renderList();
  setStatus(`Deleted ${label}.`);
}

function clearScene() {
  select(null);
  for (const child of [...designRoot.children]) {
    child.removeFromParent();
    disposeTree(child);
  }
  renderList();
}

function setMode(mode) {
  transform.setMode(mode);
  el.modeButtons.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
}

// ---------- Save, load, export ----------

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function serializeNode(obj) {
  const node = {
    type: obj.isMesh ? 'mesh' : 'group',
    name: obj.name,
    position: obj.position.toArray(),
    rotation: [obj.rotation.x, obj.rotation.y, obj.rotation.z],
    scale: obj.scale.toArray(),
  };
  if (obj.isMesh) {
    node.shape = obj.userData.shape;
    node.color = `#${obj.material.color.getHexString()}`;
  } else {
    node.children = obj.children.map(serializeNode);
  }
  return node;
}

function saveScene() {
  const data = {
    format: FORMAT,
    version: VERSION,
    objects: designRoot.children.map(serializeNode),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'design-scene.json');
  setStatus(`Saved ${designRoot.children.length} top-level object(s) to design-scene.json.`);
}

const isVec3 = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n));

function buildNode(n) {
  if (!n || typeof n !== 'object') throw new Error('bad object');
  let obj;
  if (n.type === 'mesh') {
    if (!SHAPES[n.shape]) throw new Error('unknown shape');
    const colour = /^#[0-9a-fA-F]{6}$/.test(n.color) ? n.color : '#888888';
    obj = makeMesh(n.shape, colour, String(n.name || SHAPES[n.shape].label).slice(0, 40));
  } else if (n.type === 'group') {
    obj = new THREE.Group();
    obj.name = String(n.name || 'Figure').slice(0, 40);
    for (const child of Array.isArray(n.children) ? n.children : []) obj.add(buildNode(child));
  } else {
    throw new Error('unknown object type');
  }
  if (isVec3(n.position)) obj.position.fromArray(n.position);
  if (isVec3(n.rotation)) obj.rotation.set(n.rotation[0], n.rotation[1], n.rotation[2]);
  if (isVec3(n.scale)) obj.scale.fromArray(n.scale);
  return obj;
}

async function loadScene(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    setStatus('That file could not be read as a scene.');
    return;
  }
  if (!data || data.format !== FORMAT || !Array.isArray(data.objects)) {
    setStatus('That file is not a scene saved from this app.');
    return;
  }
  let built;
  try {
    built = data.objects.map(buildNode);
  } catch {
    setStatus('That scene file has parts this app cannot read. The current scene was kept.');
    return;
  }
  clearScene();
  built.forEach((obj) => designRoot.add(obj));
  select(null);
  renderList();
  setStatus(`Loaded ${built.length} top-level object(s).`);
}

function exportGLB() {
  if (!designRoot.children.length) {
    setStatus('The scene is empty, so there is nothing to export.');
    return;
  }
  setStatus('Making the 3D file...');
  new GLTFExporter().parse(
    designRoot,
    (result) => {
      downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), 'design.glb');
      setStatus('Exported design.glb.');
    },
    () => setStatus('Could not make the 3D file.'),
    { binary: true },
  );
}

// ---------- Wiring ----------

document.querySelectorAll('[data-add]').forEach((btn) => {
  btn.addEventListener('click', () => addShape(btn.dataset.add));
});
document.getElementById('add-figure').addEventListener('click', addFigure);
el.modeButtons.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
el.deleteBtn.addEventListener('click', deleteSelected);
el.selectFigure.addEventListener('click', () => {
  if (selected && selected.parent && selected.parent !== designRoot) select(selected.parent);
});

el.name.addEventListener('input', () => {
  if (!selected) return;
  selected.name = el.name.value.slice(0, 40);
  renderList();
});
el.colour.addEventListener('input', () => {
  if (selected) setColour(selected, el.colour.value);
});
el.scaleInputs.forEach((input, i) => {
  input.addEventListener('input', () => {
    const v = parseFloat(input.value);
    if (!selected || !Number.isFinite(v) || v < 0.05) return;
    selected.scale.setComponent(i, v);
    selectionBox.setFromObject(selected);
  });
});

document.getElementById('save-btn').addEventListener('click', saveScene);
document.getElementById('load-btn').addEventListener('click', () => el.loadInput.click());
el.loadInput.addEventListener('change', () => {
  const file = el.loadInput.files[0];
  el.loadInput.value = '';
  if (file) loadScene(file);
});
document.getElementById('export-btn').addEventListener('click', exportGLB);
document.getElementById('new-btn').addEventListener('click', () => {
  if (designRoot.children.length && !confirm('Clear the whole scene? Anything not saved will be lost.')) return;
  clearScene();
  setStatus('Started a new empty scene.');
});

// Click or tap picks what is under the pointer; a drag (orbit or gizmo) does not.
const dom = renderer.domElement;
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
dom.addEventListener('pointerdown', (e) => { downAt = { x: e.clientX, y: e.clientY }; });
dom.addEventListener('pointerup', (e) => {
  if (!downAt || transform.dragging) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  downAt = null;
  if (moved > 5) return;
  const rect = dom.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(designRoot.children, true);
  select(hits.length ? hits[0].object : null);
});

window.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
  const key = e.key.toLowerCase();
  if (key === 'w') setMode('translate');
  else if (key === 'e') setMode('rotate');
  else if (key === 'r') setMode('scale');
  else if (key === 'escape') select(null);
  else if ((e.key === 'Delete' || e.key === 'Backspace') && selected) {
    e.preventDefault();
    deleteSelected();
  }
});

setMode('translate');
refreshPanel();
renderList();

// Exposed for automated checks only.
window.designApp = { designRoot, camera, select, get selected() { return selected; } };
