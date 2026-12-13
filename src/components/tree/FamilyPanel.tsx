import { useMemo } from 'react';
import { ArrowLeft, Pause, Play, X } from 'lucide-react';
import type { Participant, VoiceStory } from '../../types/archive';
import { buildLineage, isPlaceholder } from '../../lib/lineage';
import { formatDuration, formatYear, ROLE_NOUN, storyTitle, timeAgo } from '../../lib/tuturContent';
import { ROLE_COLOR, type TreeFamily } from './layout';

interface FamilyPanelProps {
  family: TreeFamily;
  /** Cerita keluarga ini, terbaru dulu. */
  stories: VoiceStory[];
  /** Id cerita yang masuk setelah layar pohon dibuka. */
  fresh: Set<string>;
  selectedMemberId: string | null;
  onSelectMember: (id: string | null) => void;
  onClose: () => void;
  playingId: string | null;
  onToggle: (story: VoiceStory) => void;
}

interface MemberRowProps {
  member: Participant;
  depth: 0 | 1 | 2;
  note?: string;
  count: number;
  selected: boolean;
  onSelect: () => void;
}

function MemberRow({ member, depth, note, count, selected, onSelect }: MemberRowProps) {
  const sample = isPlaceholder(member);
  const color = sample ? ROLE_COLOR.waiting : ROLE_COLOR[member.role];
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={`flex w-full items-center gap-2.5 rounded-[10px] py-1.5 pr-2 text-left transition ${
          selected ? 'bg-white/15' : 'hover:bg-white/10'
        }`}
        style={{ paddingLeft: 8 + depth * 20 }}
      >
        {depth > 0 && <span className="-ml-2 text-[#5f8f88]">└</span>}
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-hand text-[22px] font-bold leading-none text-[#f4fff9]">
            {sample ? 'Eyang contoh' : member.display_name}
          </span>
          <span className="ml-2 text-[13px] text-[#8fc9bd]">{note ?? (sample ? 'arsip contoh' : ROLE_NOUN[member.role])}</span>
        </span>
        {count > 0 && <span className="shrink-0 text-[13px] text-[#bfe9dc]">{count} rekaman</span>}
      </button>
    </li>
  );
}

/** Isi satu keluarga di Pohon Tutur: silsilah dan semua rekamannya, bisa langsung didengar. */
export function FamilyPanel({
  family,
  stories,
  fresh,
  selectedMemberId,
  onSelectMember,
  onClose,
  playingId,
  onToggle,
}: FamilyPanelProps) {
  const lineage = useMemo(() => buildLineage(family.members), [family.members]);
  const samples = useMemo(() => family.members.filter(isPlaceholder), [family.members]);
  const countOf = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of stories) map.set(s.sender_id, (map.get(s.sender_id) ?? 0) + 1);
    return map;
  }, [stories]);
  const byId = useMemo(() => new Map(family.members.map((m) => [m.id, m])), [family.members]);
  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const selected = selectedMemberId ? byId.get(selectedMemberId) : undefined;
  const shown = selected ? stories.filter((s) => s.sender_id === selected.id) : stories;
  const freshCount = stories.filter((s) => fresh.has(s.id)).length;
  const realCount = family.members.length - samples.length;

  const row = (m: Participant, depth: 0 | 1 | 2, note?: string) => (
    <MemberRow
      key={m.id}
      member={m}
      depth={depth}
      note={note}
      count={countOf.get(m.id) ?? 0}
      selected={m.id === selectedMemberId}
      onSelect={() => onSelectMember(m.id === selectedMemberId ? null : m.id)}
    />
  );

  return (
    <aside
      aria-label={`Isi ${family.name}`}
      className="absolute right-6 top-6 z-10 flex max-h-[calc(100vh-232px)] w-[400px] flex-col rounded-[18px] border border-white/10 bg-[#04121b]/75 backdrop-blur-md"
    >
      <header className="border-b border-white/10 p-4 pb-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="-ml-1 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] text-[#8fc9bd] transition hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Semua keluarga
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-full p-1.5 text-[#8fc9bd] transition hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <h2
          className="mt-1 font-hand text-[38px] font-bold leading-none text-[#eaffd2]"
          style={{ textShadow: '0 0 14px #9cff5e66' }}
        >
          {family.name}
        </h2>
        <p className="mt-1 text-[14px] text-[#bfe9dc]">
          {realCount} anggota · {stories.length} rekaman
          {freshCount > 0 && <span className="ml-2 font-semibold text-[#e4ff7a]">· {freshCount} baru</span>}
        </p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-3">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#8fc9bd]">Silsilah</h3>
        <ul className="mt-1.5">
          {lineage.eyang.map((m) => row(m, 0))}
          {samples.map((m) => row(m, 0))}
          {lineage.eyang.length === 0 && samples.length === 0 && (
            <li className="px-2 py-1 text-[14px] text-[#9fb4b8]">Menunggu Eyang bergabung</li>
          )}
          {lineage.cucuOfEyang.map((m) => row(m, 1, 'cucu · langsung dari Eyang'))}
          {lineage.anak.flatMap((a) => [row(a, 1), ...(lineage.childrenOf.get(a.id) ?? []).map((c) => row(c, 2, `cucu · anak ${a.display_name}`))])}
        </ul>

        <div className="mt-4 flex items-center justify-between gap-2">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#8fc9bd]">Rekaman</h3>
          {selected && (
            <button
              type="button"
              onClick={() => onSelectMember(null)}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-0.5 text-[12px] text-[#d8f3ec] transition hover:bg-white/10"
            >
              hanya {isPlaceholder(selected) ? 'Eyang contoh' : selected.display_name} <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {shown.length === 0 ? (
          <p className="mt-2 rounded-[12px] border border-dashed border-white/15 px-3 py-4 text-center text-[14px] text-[#9fb4b8]">
            {selected ? 'Belum ada rekaman dari anggota ini.' : 'Belum ada rekaman di keluarga ini.'}
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {shown.map((s) => {
              const sender = byId.get(s.sender_id);
              const sample = sender ? isPlaceholder(sender) : false;
              const color = sample ? ROLE_COLOR.waiting : ROLE_COLOR[s.sender_role];
              const parent = s.parent_story_id ? storyById.get(s.parent_story_id) : undefined;
              const playing = playingId === s.id;
              const isFresh = fresh.has(s.id);
              const meta = [
                s.topic,
                s.event_year != null ? formatYear(s.event_year) : null,
                formatDuration(s.duration_sec),
                timeAgo(s.created_at),
              ].filter(Boolean);
              return (
                <li
                  key={s.id}
                  className={`flex gap-3 rounded-[14px] border p-2.5 transition ${
                    isFresh ? 'border-[#e4ff7a]/50 bg-[#e4ff7a]/[0.07]' : 'border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onToggle(s)}
                    aria-label={playing ? 'Hentikan' : `Putar ${storyTitle(s)}`}
                    className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition hover:brightness-110"
                    style={{ background: color, boxShadow: playing ? `0 0 18px ${color}` : 'none' }}
                  >
                    {playing ? (
                      <Pause className="h-5 w-5 fill-[#04121b] text-[#04121b]" />
                    ) : (
                      <Play className="ml-0.5 h-5 w-5 fill-[#04121b] text-[#04121b]" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-start gap-2">
                      <span className="min-w-0 flex-1 font-hand text-[22px] font-bold leading-tight text-[#f4fff9]">
                        {storyTitle(s)}
                      </span>
                      {isFresh && (
                        <span className="mt-0.5 shrink-0 rounded-full bg-[#e4ff7a] px-2 py-0.5 text-[11px] font-bold uppercase text-[#04121b]">
                          Baru
                        </span>
                      )}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[#d8f3ec]">
                      <span style={{ color }}>●</span> {sample ? 'Eyang contoh' : s.sender_name}
                      {s.target_name && <span className="text-[#8fc9bd]"> → {s.target_name}</span>}
                    </p>
                    {parent && (
                      <p className="mt-0.5 truncate text-[12px] text-[#8fc9bd]">↳ menanggapi “{storyTitle(parent)}”</p>
                    )}
                    <p className="mt-0.5 text-[12px] text-[#8fc9bd]">{meta.join(' · ')}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
