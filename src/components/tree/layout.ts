import type { Participant } from '../../types/archive';
import { buildLineage, isPlaceholder } from '../../lib/lineage';

export type Vec3 = [number, number, number];
export type BranchKind = 'trunk' | 'root' | 'decor' | 'family' | 'anak' | 'cucu';
export type NodeRole = 'eyang' | 'anak' | 'cucu' | 'waiting';

/** Warna simpul per peran (dipakai di adegan 3D dan legenda). */
export const ROLE_COLOR: Record<NodeRole, string> = {
  eyang: '#e4ff7a',
  anak: '#6ff3e4',
  cucu: '#c9a6ff',
  waiting: '#58747a',
};

export interface TreeFamily {
  id: string;
  name: string;
  members: Participant[];
}

export interface BranchSpec {
  key: string;
  kind: BranchKind;
  points: Vec3[];
  r0: number;
  r1: number;
  /** Kunci pertumbuhan: id anggota/keluarga yang membuat cabang ini muncul. */
  growKey: string;
  /** Jeda tambahan setelah growKey lahir (cabang induk tumbuh dulu). */
  delay: number;
}

export interface NodeSpec {
  key: string;
  role: NodeRole;
  name: string;
  familyId: string;
  familyName: string;
  /** Tampilkan nama keluarga di bawah label (hanya Eyang pertama / simpul menunggu). */
  showFamily: boolean;
  position: Vec3;
  stories: number;
  growKey: string;
  delay: number;
}

export interface FamilyAnchor {
  familyId: string;
  name: string;
  position: Vec3;
  eyangNames: string[];
  anakCount: number;
  cucuCount: number;
}

export interface TreeLayout {
  branches: BranchSpec[];
  nodes: NodeSpec[];
  anchors: FamilyAnchor[];
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** PRNG kecil yang dapat diulang, agar bentuk pohon stabil di setiap muat ulang. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/** Arah horizontal dari sudut azimut. */
const dirOf = (theta: number): Vec3 => [Math.cos(theta), 0, Math.sin(theta)];

/** Cabang melengkung dari a ke b, sedikit naik di tengah dengan goyangan acak. */
function bend(a: Vec3, b: Vec3, lift: number, rand: () => number, wobble = 0.35): Vec3[] {
  const j = () => (rand() - 0.5) * wobble;
  const m1 = add(lerp(a, b, 0.35), [j(), lift * 0.7 + j(), j()]);
  const m2 = add(lerp(a, b, 0.7), [j(), lift + j(), j()]);
  return [a, m1, m2, b];
}

export const TRUNK_TOP = 8.2;

function staticParts(): BranchSpec[] {
  const rand = seeded('tutur-trunk');
  const parts: BranchSpec[] = [
    {
      key: 'trunk',
      kind: 'trunk',
      points: [
        [0, -1.2, 0],
        [0.3, 1.2, 0.1],
        [-0.25, 3.6, -0.05],
        [0.15, 6.0, 0.1],
        [0, TRUNK_TOP, 0],
      ],
      r0: 1.15,
      r1: 0.32,
      growKey: 'tree',
      delay: 0,
    },
  ];

  // Akar gelap yang menjalar di dasar.
  for (let i = 0; i < 9; i++) {
    const theta = (i / 9) * Math.PI * 2 + rand() * 0.4;
    const d = dirOf(theta);
    const reach = 3 + rand() * 2.5;
    parts.push({
      key: `root-${i}`,
      kind: 'root',
      points: [
        add([0, -0.6, 0], scale(d, 0.4)),
        add([0, -1.5 - rand() * 0.4, 0], scale(d, reach * 0.35)),
        add([0, -2.2 - rand() * 0.5, 0], scale(d, reach * 0.7)),
        add([0, -2.6 - rand() * 0.6, 0], scale(d, reach)),
      ],
      r0: 0.42,
      r1: 0.03,
      growKey: 'tree',
      delay: 0.4 + rand() * 0.3,
    });
  }

  // Mahkota dekoratif agar pohon tetap rimbun walau baru ada sedikit keluarga.
  for (let i = 0; i < 8; i++) {
    const theta = i * GOLDEN_ANGLE + 0.7;
    const y = 5.6 + (i / 8) * 2.4;
    const d = dirOf(theta);
    const start = add([0, y, 0], scale(d, 0.25));
    const end = add([0, y + 2.2 + rand() * 1.5, 0], scale(d, 3 + rand() * 2));
    parts.push({ key: `decor-${i}`, kind: 'decor', points: bend(start, end, 0.6, rand), r0: 0.22, r1: 0.02, growKey: 'tree', delay: 0.9 + i * 0.08 });
    for (let k = 0; k < 2; k++) {
      const from = lerp(start, end, 0.55 + k * 0.2);
      const twigEnd = add(from, add(scale(dirOf(theta + (k ? 0.8 : -0.8)), 1.4 + rand()), [0, 0.9 + rand(), 0]));
      parts.push({ key: `decor-${i}-${k}`, kind: 'decor', points: bend(from, twigEnd, 0.3, rand, 0.2), r0: 0.07, r1: 0.01, growKey: 'tree', delay: 1.4 + i * 0.08 });
    }
  }
  return parts;
}

/**
 * Menata pohon: batang = Tutur, setiap keluarga = cabang besar yang melingkar naik (sudut emas),
 * Eyang di ujung cabang keluarga, anak bercabang dari Eyang, cucu dari anaknya.
 */
export function layoutTree(families: TreeFamily[], storyCounts: Map<string, number>): TreeLayout {
  const branches = staticParts();
  const nodes: NodeSpec[] = [];
  const anchors: FamilyAnchor[] = [];
  const reach = 4.2 + Math.min(families.length, 24) * 0.06;

  families.forEach((family, i) => {
    const rand = seeded(family.id);
    const lineage = buildLineage(family.members);
    const theta = i * GOLDEN_ANGLE;
    const out = dirOf(theta);
    const side = dirOf(theta + Math.PI / 2);
    const y = 3.4 + ((i * 0.618034) % 1) * 3.8;
    const growKey = `family-${family.id}`;

    const start = add([0, y, 0], scale(out, 0.35));
    const eyangPos = add([0, y + 1.6 + rand() * 0.6, 0], scale(out, reach));
    branches.push({ key: growKey, kind: 'family', points: bend(start, eyangPos, 0.9, rand), r0: 0.3, r1: 0.12, growKey, delay: 0 });

    // Eyang (atau pasangan Eyang berdampingan); tanpa Eyang nyata → simpul menunggu.
    if (lineage.eyang.length === 0) {
      nodes.push({
        key: `waiting-${family.id}`,
        role: 'waiting',
        name: 'Menunggu Eyang',
        familyId: family.id,
        familyName: family.name,
        showFamily: true,
        position: eyangPos,
        stories: 0,
        growKey,
        delay: 1.2,
      });
    }
    lineage.eyang.forEach((e, k) => {
      // Pasangan duduk di samping dan sedikit lebih rendah, agar labelnya tidak bertumpuk.
      const step = Math.ceil(k / 2);
      const pos = add(add(eyangPos, scale(side, k === 0 ? 0 : (k % 2 ? 1.15 : -1.15) * step)), [0, -0.75 * step, 0]);
      if (k > 0) {
        branches.push({ key: `couple-${e.id}`, kind: 'anak', points: bend(eyangPos, pos, 0.25, rand, 0.1), r0: 0.1, r1: 0.08, growKey: e.id, delay: 0 });
      }
      nodes.push({
        key: e.id,
        role: 'eyang',
        name: e.display_name,
        familyId: family.id,
        familyName: family.name,
        showFamily: k === 0,
        position: pos,
        stories: storyCounts.get(e.id) ?? 0,
        growKey: e.id,
        delay: k === 0 ? 1.2 : 0.6,
      });
    });

    // Anak menyebar seperti kipas dari Eyang, ke arah luar dan ke atas.
    const kids = lineage.anak;
    const anakPos = new Map<string, Vec3>();
    kids.forEach((a, j) => {
      const phi = theta + (j - (kids.length - 1) / 2) * 0.62 + (rand() - 0.5) * 0.15;
      const pos = add(eyangPos, add(scale(dirOf(phi), 2.1 + rand() * 0.5), [0, 1.0 + (j % 2) * 0.55 + rand() * 0.3, 0]));
      anakPos.set(a.id, pos);
      branches.push({ key: `b-${a.id}`, kind: 'anak', points: bend(eyangPos, pos, 0.45, rand), r0: 0.13, r1: 0.055, growKey: a.id, delay: 0 });
      nodes.push({
        key: a.id,
        role: 'anak',
        name: a.display_name,
        familyId: family.id,
        familyName: family.name,
        showFamily: false,
        position: pos,
        stories: storyCounts.get(a.id) ?? 0,
        growKey: a.id,
        delay: 0.9,
      });
    });

    // Cucu: ranting kecil dari anaknya, atau langsung dari Eyang.
    const placeCucu = (parentPos: Vec3, parentTheta: number, list: Participant[], fromEyang: boolean) => {
      list.forEach((c, k) => {
        const psi = parentTheta + (k - (list.length - 1) / 2) * 0.7 + (fromEyang ? Math.PI * 0.35 : 0);
        const pos = add(parentPos, add(scale(dirOf(psi), 1.25 + rand() * 0.35), [0, fromEyang ? -0.35 + rand() * 0.4 : 0.75 + rand() * 0.4, 0]));
        branches.push({ key: `b-${c.id}`, kind: 'cucu', points: bend(parentPos, pos, 0.3, rand, 0.2), r0: 0.06, r1: 0.025, growKey: c.id, delay: 0 });
        nodes.push({
          key: c.id,
          role: 'cucu',
          name: c.display_name,
          familyId: family.id,
          familyName: family.name,
          showFamily: false,
          position: pos,
          stories: storyCounts.get(c.id) ?? 0,
          growKey: c.id,
          delay: 0.8,
        });
      });
    };
    kids.forEach((a) => {
      const p = anakPos.get(a.id) as Vec3;
      placeCucu(p, Math.atan2(p[2], p[0]), lineage.childrenOf.get(a.id) ?? [], false);
    });
    placeCucu(eyangPos, theta, lineage.cucuOfEyang, true);

    anchors.push({
      familyId: family.id,
      name: family.name,
      position: eyangPos,
      eyangNames: lineage.eyang.map((e) => e.display_name),
      anakCount: kids.length,
      cucuCount: family.members.filter((m) => m.role === 'cucu').length,
    });
  });

  return { branches, nodes, anchors };
}

/** Anggota nyata (tanpa contoh arsip) untuk statistik. */
export function realMemberCount(families: TreeFamily[]): number {
  return families.reduce((sum, f) => sum + f.members.filter((m) => !isPlaceholder(m)).length, 0);
}
