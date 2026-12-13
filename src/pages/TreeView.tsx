import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Hand } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { Participant } from '../types/archive';
import { isPlaceholder } from '../lib/lineage';
import { APP_NAME } from '../lib/tuturContent';
import { ROLE_COLOR, layoutTree, realMemberCount, type TreeFamily, type Vec3 } from '../components/tree/layout';
import { TreeScene } from '../components/tree/TreeScene';
import { nowSeconds } from '../components/tree/geometry';

interface JoinToast {
  id: string;
  text: string;
}

interface FamilyRow {
  id: string;
  family_name: string;
  participants: Participant[] | null;
}

const ROLE_WORD: Record<Participant['role'], string> = { eyang: 'Eyang', anak: 'anak', cucu: 'cucu' };
const POLL_MS = 10000;

/** "Pohon Tutur": pohon kehidupan 3D semua keluarga, untuk layar proyektor. */
export function TreeView() {
  const [families, setFamilies] = useState<TreeFamily[]>([]);
  const [storyCounts, setStoryCounts] = useState<Map<string, number>>(() => new Map());
  const [loaded, setLoaded] = useState(false);
  const [focus, setFocus] = useState<Vec3 | null>(null);
  const [toasts, setToasts] = useState<JoinToast[]>([]);
  /** growKey → waktu lahir (detik). Kunci yang belum ada = anggota baru → animasi tumbuh. */
  const births = useRef<Map<string, number>>(new Map());
  const firstLoad = useRef(true);

  const load = useCallback(async () => {
    const [famRes, storyRes] = await Promise.all([
      supabase.from('families').select('id, family_name, participants(id, family_id, role, display_name, created_at)'),
      supabase.from('voice_stories').select('sender_id'),
    ]);
    if (famRes.error || !famRes.data) return;

    const rows = (famRes.data as FamilyRow[])
      .map((f) => ({ id: f.id, name: f.family_name, members: f.participants ?? [] }))
      .filter((f) => f.members.length > 0);
    // Urutan stabil: keluarga lama tetap di posisinya, keluarga baru menyusul.
    const firstJoin = (f: TreeFamily) => f.members.reduce((min, m) => (m.created_at < min ? m.created_at : min), '￿');
    rows.sort((a, b) => firstJoin(a).localeCompare(firstJoin(b)) || a.id.localeCompare(b.id));

    const counts = new Map<string, number>();
    for (const s of (storyRes.data ?? []) as { sender_id: string }[]) {
      counts.set(s.sender_id, (counts.get(s.sender_id) ?? 0) + 1);
    }

    const now = nowSeconds();
    const map = births.current;
    if (firstLoad.current) {
      // Pertama kali: seluruh pohon tumbuh dari akar, keluarga menyusul satu per satu.
      map.set('tree', now);
      rows.forEach((f, i) => {
        const base = now + 1.6 + i * 0.35;
        map.set(`family-${f.id}`, base);
        f.members.forEach((m) => map.set(m.id, base + 0.9 + (m.role === 'cucu' ? 0.9 : m.role === 'anak' ? 0.45 : 0)));
      });
      firstLoad.current = false;
    } else {
      const joined: JoinToast[] = [];
      rows.forEach((f) => {
        const famKey = `family-${f.id}`;
        let famBorn = map.get(famKey);
        if (famBorn === undefined) {
          famBorn = now;
          map.set(famKey, now);
        }
        f.members.forEach((m) => {
          if (map.has(m.id)) return;
          map.set(m.id, Math.max(now, famBorn + 1.2));
          if (!isPlaceholder(m)) {
            joined.push({ id: m.id, text: `${m.display_name} (${ROLE_WORD[m.role]}) bergabung di ${f.name}` });
          }
        });
      });
      if (joined.length) setToasts((t) => [...t, ...joined].slice(-4));
    }

    setFamilies(rows);
    setStoryCounts(counts);
    setLoaded(true);
  }, []);

  // Data awal, langganan realtime untuk anggota baru, dan polling cadangan.
  useEffect(() => {
    let debounce: number | undefined;
    const schedule = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(load, 400);
    };
    const first = window.setTimeout(load, 0);
    const channel = supabase
      .channel('tutur-pohon')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'participants' }, schedule)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'voice_stories' }, schedule)
      .subscribe();
    const poll = window.setInterval(load, POLL_MS);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(debounce);
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [load]);

  // Notifikasi bergabung hilang sendiri.
  useEffect(() => {
    if (toasts.length === 0) return;
    const t = window.setTimeout(() => setToasts((list) => list.slice(1)), 6000);
    return () => window.clearTimeout(t);
  }, [toasts]);

  const layout = useMemo(() => layoutTree(families, storyCounts), [families, storyCounts]);
  const memberCount = realMemberCount(families);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#04121b] font-body text-white">
      <TreeScene layout={layout} births={births} focus={focus} onFocus={setFocus} />

      {/* Judul & statistik */}
      <div className="pointer-events-none absolute left-8 top-6 z-10">
        <h1
          className="font-hand text-[72px] font-bold leading-none text-[#eaffd2]"
          style={{ textShadow: '0 0 18px #9cff5e88, 0 0 40px #3fd6e655' }}
        >
          Pohon {APP_NAME}
        </h1>
        <p className="mt-2 text-[20px] text-[#bfe9dc]">
          {loaded ? (
            <>
              <strong className="text-white">{families.length}</strong> keluarga ·{' '}
              <strong className="text-white">{memberCount}</strong> anggota
            </>
          ) : (
            'Menumbuhkan pohon…'
          )}
        </p>
        <ul className="mt-4 space-y-1.5 text-[16px] text-[#d8f3ec]">
          {(['eyang', 'anak', 'cucu'] as const).map((role) => (
            <li key={role} className="flex items-center gap-2.5">
              <span
                className="h-3.5 w-3.5 rounded-full"
                style={{ background: ROLE_COLOR[role], boxShadow: `0 0 10px ${ROLE_COLOR[role]}` }}
              />
              {role === 'eyang' ? 'Eyang' : role === 'anak' ? 'Anak' : 'Cucu'}
            </li>
          ))}
        </ul>
      </div>

      {/* Daftar keluarga: klik untuk terbang ke cabangnya */}
      <nav
        aria-label="Keluarga"
        className="absolute right-6 top-6 z-10 max-h-[calc(100vh-260px)] w-[290px] overflow-y-auto rounded-[18px] border border-white/10 bg-[#04121b]/55 p-4 backdrop-blur-md"
      >
        <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[#8fc9bd]">Keluarga</h2>
        {layout.anchors.length === 0 && loaded && (
          <p className="mt-2 text-[15px] text-[#bfe9dc]">Belum ada keluarga. Pindai QR untuk menanam cabang pertama.</p>
        )}
        <ul className="mt-2 space-y-1">
          {layout.anchors.map((a) => (
            <li key={a.familyId}>
              <button
                type="button"
                onClick={() => setFocus(a.position)}
                className="w-full rounded-[12px] px-3 py-2 text-left transition hover:bg-white/10"
              >
                <span className="block font-hand text-[24px] font-bold leading-none text-[#eaffd2]">{a.name}</span>
                <span className="mt-1 block text-[13px] text-[#a9d6cc]">
                  {a.eyangNames.length ? a.eyangNames.join(' & ') : 'Menunggu Eyang'} · {a.anakCount} anak ·{' '}
                  {a.cucuCount} cucu
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Notifikasi anggota baru */}
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-6 z-20 flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <p
            key={t.id}
            className="animate-fade-up rounded-full border border-[#9cff5e]/40 bg-[#04121b]/70 px-5 py-2.5 font-hand text-[26px] text-[#eaffd2] backdrop-blur"
            style={{ textShadow: '0 0 12px #9cff5e88' }}
          >
            {t.text}
          </p>
        ))}
      </div>

      {/* Bawah: petunjuk, kembali, QR kecil */}
      <div className="absolute bottom-6 left-8 z-10 flex items-center gap-4">
        <a
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/15 bg-[#04121b]/60 px-4 text-[15px] text-[#d8f3ec] backdrop-blur transition hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" /> Layar QR
        </a>
        <p className="flex items-center gap-2 text-[15px] text-[#8fc9bd]">
          <Hand className="h-4 w-4" /> Seret untuk memutar · gulir untuk memperbesar · klik nama untuk mendekat
        </p>
      </div>

      <div className="absolute bottom-6 right-6 z-10 flex gap-3">
        {(['eyang', 'keluarga'] as const).map((role) => (
          <div key={role} className="rounded-[14px] border border-white/10 bg-[#04121b]/60 p-2.5 text-center backdrop-blur">
            <div className="rounded-[8px] bg-white p-1.5">
              <QRCodeSVG value={`${origin}/?role=${role}`} size={104} fgColor="#04121b" />
            </div>
            <p className="mt-1.5 font-hand text-[22px] font-bold leading-none text-[#eaffd2]">
              {role === 'eyang' ? 'Eyang' : 'Keluarga'}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default TreeView;
