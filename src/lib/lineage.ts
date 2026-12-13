import type { Participant } from '../types/archive';

export const PLACEHOLDER_MARK = '(Contoh Arsip)';

export function isPlaceholder(member: Pick<Participant, 'display_name'>): boolean {
  return member.display_name.includes(PLACEHOLDER_MARK);
}

export interface Lineage {
  /** Eyang nyata (bukan contoh arsip), urut bergabung. */
  eyang: Participant[];
  /** Anak, urut bergabung. */
  anak: Participant[];
  /** Cucu per anak (id anak → cucu). */
  childrenOf: Map<string, Participant[]>;
  /** Cucu yang bergabung sebelum ada anak: tergantung langsung pada Eyang. */
  cucuOfEyang: Participant[];
  /** id cucu → id anak (null = langsung ke Eyang). */
  parentOf: Map<string, string | null>;
  /** Keluarga hanya punya Eyang contoh arsip. */
  hasPlaceholderEyang: boolean;
}

function byJoinOrder(a: Participant, b: Participant): number {
  const t = a.created_at.localeCompare(b.created_at);
  return t !== 0 ? t : a.id.localeCompare(b.id);
}

/**
 * Menetapkan setiap cucu ke seorang anak secara otomatis dan stabil:
 * cucu dipasangkan ke anak dengan cucu paling sedikit di antara anak yang bergabung
 * SEBELUM cucu itu (seri → anak yang lebih dulu). Tanpa anak → langsung ke Eyang.
 * Karena hanya anggota terdahulu yang dihitung, anggota baru tidak pernah memindahkan cabang lama.
 */
export function buildLineage(members: Participant[]): Lineage {
  const sorted = [...members].sort(byJoinOrder);
  const eyang: Participant[] = [];
  const anak: Participant[] = [];
  const childrenOf = new Map<string, Participant[]>();
  const cucuOfEyang: Participant[] = [];
  const parentOf = new Map<string, string | null>();
  let hasPlaceholderEyang = false;

  for (const m of sorted) {
    if (m.role === 'eyang') {
      if (isPlaceholder(m)) hasPlaceholderEyang = true;
      else eyang.push(m);
    } else if (m.role === 'anak') {
      anak.push(m);
      childrenOf.set(m.id, []);
    } else {
      let parent: Participant | null = null;
      for (const a of anak) {
        if (!parent || (childrenOf.get(a.id)?.length ?? 0) < (childrenOf.get(parent.id)?.length ?? 0)) {
          parent = a;
        }
      }
      if (parent) {
        childrenOf.get(parent.id)?.push(m);
        parentOf.set(m.id, parent.id);
      } else {
        cucuOfEyang.push(m);
        parentOf.set(m.id, null);
      }
    }
  }

  return {
    eyang,
    anak,
    childrenOf,
    cucuOfEyang,
    parentOf,
    hasPlaceholderEyang: hasPlaceholderEyang && eyang.length === 0,
  };
}
