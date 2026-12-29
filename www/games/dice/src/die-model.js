import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Mesh, MeshLambertMaterial, SRGBColorSpace } from 'three';
import { faceLabel, getKind } from './kinds.js';
import { getSolid } from './solids.js';

const FONT = '"Lilita One", "Nunito", sans-serif';
const RED_PIP = '#c8102e';
const EDGE_SHADE = 0.35;

// Height of the number against the distance from the centre of the face to its farthest corner.
const NUMBER_SIZES = { d4: 0.46, d8: 0.7, d10: 0.56, d12: 0.8, d20: 0.62, d100: 0.5 };

const PIPS = {
  1: [[0, 0]],
  2: [[-1, 1], [1, -1]],
  3: [[-1, 1], [0, 0], [1, -1]],
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]],
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]],
  6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]],
};

const chooseCellSize = (faceCount) => (faceCount <= 8 ? 256 : 192);

// Where each face goes in the picture shared by the whole die: one square cell per face.
function createAtlas(faceCount) {
  const columns = Math.ceil(Math.sqrt(faceCount));
  return { columns, rows: Math.ceil(faceCount / columns), cell: chooseCellSize(faceCount) };
}

const measureReach = (face, vertices) => Math.max(...face.corners.map((corner) => vertices[corner].distanceTo(face.center)));

// Corners of a face seen from outside, from -1 to 1, with its number upright.
function flatten(face, vertices) {
  const reach = measureReach(face, vertices);
  return face.corners.map((corner) => {
    const arm = vertices[corner].clone().sub(face.center).divideScalar(reach);
    return { x: arm.dot(face.right), y: arm.dot(face.up) };
  });
}

function drawEdges(pen, corners, color) {
  pen.beginPath();
  for (const { x, y } of corners) pen.lineTo(x, -y);
  pen.closePath();
  pen.lineWidth = 0.05;
  pen.lineJoin = 'round';
  pen.strokeStyle = color;
  pen.stroke();
}

function drawPips(pen, value, ink) {
  const isOne = value === 1;
  pen.fillStyle = isOne ? RED_PIP : ink;
  for (const [x, y] of PIPS[value]) {
    pen.beginPath();
    pen.arc(x * 0.36, -y * 0.36, isOne ? 0.21 : 0.125, 0, 2 * Math.PI);
    pen.fill();
  }
}

// Upside down, a 6 is a 9: a line below tells them apart.
const needsLine = (id, value) => (value === 6 || value === 9) && getKind(id).sides > 8 && !getKind(id).valueStep;

function drawNumber(pen, id, value, size) {
  pen.font = `${size}px ${FONT}`;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(faceLabel(value), 0, size * 0.06);
  if (needsLine(id, value)) pen.fillRect(-size * 0.24, size * 0.48, size * 0.48, size * 0.1);
}

// A D4 has a number by each corner: the one that ends up on top is the result.
function drawCornerNumbers(pen, face, corners) {
  corners.forEach(({ x, y }, index) => {
    pen.save();
    pen.rotate(Math.atan2(x, y));
    pen.translate(0, -0.4);
    drawNumber(pen, 'd4', face.cornerValues[index], NUMBER_SIZES.d4);
    pen.restore();
  });
}

function drawFace(pen, id, face, vertices) {
  const { color, ink } = getKind(id);
  const corners = flatten(face, vertices);
  drawEdges(pen, corners, `#${new Color(color).multiplyScalar(EDGE_SHADE).getHexString()}`);
  pen.fillStyle = ink;
  if (id === 'd6') drawPips(pen, face.value, ink);
  else if (id === 'd4') drawCornerNumbers(pen, face, corners);
  else drawNumber(pen, id, face.value, NUMBER_SIZES[id]);
}

function createTexture(id, { faces, vertices }, { columns, rows, cell }) {
  const canvas = document.createElement('canvas');
  canvas.width = columns * cell;
  canvas.height = rows * cell;
  const pen = canvas.getContext('2d');
  pen.fillStyle = getKind(id).color;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  faces.forEach((face, index) => {
    pen.save();
    pen.translate(((index % columns) + 0.5) * cell, (Math.floor(index / columns) + 0.5) * cell);
    pen.scale(cell / 2, cell / 2);
    drawFace(pen, id, face, vertices);
    pen.restore();
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createGeometry({ faces, vertices }, { columns, rows }) {
  const [positions, normals, places] = [[], [], []];
  faces.forEach((face, index) => {
    const corners = flatten(face, vertices);
    const addCorner = (corner) => {
      positions.push(...vertices[face.corners[corner]]);
      normals.push(...face.normal);
      const { x, y } = corners[corner];
      places.push(((index % columns) + 0.5 + x / 2) / columns, 1 - (Math.floor(index / columns) + 0.5 - y / 2) / rows);
    };
    for (let corner = 2; corner < corners.length; corner += 1) [0, corner - 1, corner].forEach(addCorner);
  });
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('normal', new Float32BufferAttribute(normals, 3))
    .setAttribute('uv', new Float32BufferAttribute(places, 2));
}

const models = new Map();

// Every die of a kind shares one shape and one picture.
function getModel(id) {
  if (!models.has(id)) {
    const solid = getSolid(id);
    const atlas = createAtlas(solid.faces.length);
    const map = createTexture(id, solid, atlas);
    // A D4 is all slopes and catches little light, so it gives off some of its own.
    const glow = id === 'd4' ? { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.35 } : {};
    models.set(id, { geometry: createGeometry(solid, atlas), material: new MeshLambertMaterial({ map, ...glow }) });
  }
  return models.get(id);
}

export function createDieMesh(id) {
  const { geometry, material } = getModel(id);
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  return mesh;
}
