import { CanvasTexture, CatmullRomCurve3, Color, Float32BufferAttribute, SRGBColorSpace, TubeGeometry, Vector3 } from 'three';
import type { BranchKind, Vec3 } from './layout';

export const TUBULAR = 40;
export const RADIAL = 8;

/** Tabung yang mengecil dari r0 ke r1, dengan warna per-verteks untuk cahaya batang. */
export function taperedTube(points: Vec3[], r0: number, r1: number, kind: BranchKind): TubeGeometry {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)), false, 'catmullrom', 0.5);
  const geo = new TubeGeometry(curve, TUBULAR, 1, RADIAL, false);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const v = new Vector3();
  const c = new Vector3();
  const col = new Color();

  for (let i = 0; i <= TUBULAR; i++) {
    const t = i / TUBULAR;
    curve.getPointAt(t, c);
    const r = r0 + (r1 - r0) * Math.pow(t, 0.85);
    for (let j = 0; j <= RADIAL; j++) {
      const idx = i * (RADIAL + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
      branchColor(kind, t, j, col);
      colors.set([col.r, col.g, col.b], idx * 3);
    }
  }
  pos.needsUpdate = true;
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const BARK = new Color('#04120f');
const CORE = new Color('#b9ff5c');
const LIFE = new Color('#2fe0a8');
const CYAN = new Color('#3fd6e6');
const VIOLET = new Color('#a27bff');

/** Batang menyala dari dalam (paling terang di bawah-tengah), cabang menjadi siluet gelap. */
function branchColor(kind: BranchKind, t: number, j: number, out: Color) {
  out.copy(BARK);
  switch (kind) {
    case 'trunk': {
      const glow = Math.exp(-Math.pow((t - 0.3) / 0.26, 2));
      const streak = 0.5 + 0.5 * Math.sin(j * 2.3 + t * 21 + Math.sin(t * 9) * 2);
      out.lerp(CORE, Math.min(1, glow * (0.35 + 0.75 * streak))).multiplyScalar(1 + glow * 0.9 * streak);
      break;
    }
    case 'root':
      out.lerp(CORE, 0.55 * Math.pow(1 - t, 4));
      break;
    case 'family':
      out.lerp(LIFE, 0.12 + 0.55 * Math.pow(1 - t, 3));
      break;
    case 'anak':
      out.lerp(CYAN, 0.16);
      break;
    case 'cucu':
      out.lerp(VIOLET, 0.18);
      break;
    default:
      out.lerp(LIFE, 0.05 * (1 - t));
  }
}

let glowTexture: CanvasTexture | null = null;
let cloudTexture: CanvasTexture | null = null;

/** Titik cahaya lembut untuk halo simpul dan cahaya di balik batang. */
export function getGlowTexture(): CanvasTexture {
  if (glowTexture) return glowTexture;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  glowTexture = new CanvasTexture(canvas);
  glowTexture.colorSpace = SRGBColorSpace;
  return glowTexture;
}

/** Gumpalan kabut berbulu, digambar sekali di kanvas (tanpa unduhan aset). */
export function getCloudTexture(): CanvasTexture {
  if (cloudTexture) return cloudTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const x = size * (0.25 + rand() * 0.5);
    const y = size * (0.25 + rand() * 0.5);
    const r = size * (0.12 + rand() * 0.22);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(255,255,255,${0.16 + rand() * 0.14})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  cloudTexture = new CanvasTexture(canvas);
  cloudTexture.colorSpace = SRGBColorSpace;
  return cloudTexture;
}

/** Kemajuan tumbuh 0..1 dengan easing, dari waktu lahir (detik, performance.now). */
export function growthProgress(bornAt: number | undefined, delay: number, duration: number, nowSec: number): number {
  if (bornAt === undefined) return 0;
  const t = (nowSec - bornAt - delay) / duration;
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(1 - t, 3);
}

export const nowSeconds = () => performance.now() / 1000;

const CLOUD_TINTS = ['#1b5d78', '#256f86', '#2c4f9e', '#1f7f6b', '#3d6fb8', '#143f5c', '#2a8a7e'];

export interface CloudSpec {
  key: number;
  position: [number, number, number];
  scale: number;
  color: string;
  opacity: number;
  rotation: number;
}

/** Posisi gumpalan kabut di cangkang di sekitar pohon (dapat diulang). */
export function makeClouds(count: number): CloudSpec[] {
  let s = 42;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: count }, (_, i) => {
    const angle = rand() * Math.PI * 2;
    const r = 8 + rand() * 13;
    return {
      key: i,
      position: [Math.cos(angle) * r, -4 + rand() * 20, Math.sin(angle) * r],
      scale: 7 + rand() * 10,
      color: CLOUD_TINTS[i % CLOUD_TINTS.length],
      opacity: 0.22 + rand() * 0.3,
      rotation: rand() * Math.PI * 2,
    };
  });
}
