import { useCallback, useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Mic, Smartphone, Users, House, TreeDeciduous } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { VoiceStory } from '../types/archive';
import type { EntryRole } from './WelcomeRole';
import { APP_NAME, APP_TAGLINE, formatYear, storyTitle, timeAgo } from '../lib/tuturContent';

interface PresentationQRProps {
  onSelectRoleDirect: (role: EntryRole) => void;
}

const QR_CARDS: { role: EntryRole; title: string; desc: string; accent: string }[] = [
  {
    role: 'eyang',
    title: 'Eyang',
    desc: 'Rekam kisah hidup dengan suara dan jawab pertanyaan cucu. Huruf besar, satu tombol utama.',
    accent: '#C2562F',
  },
  {
    role: 'keluarga',
    title: 'Keluarga',
    desc: 'Anak & cucu: dengarkan cerita Eyang, kirim pertanyaan, dan lengkapi linimasa keluarga.',
    accent: '#4A6B5D',
  },
];

type FeedStory = Pick<
  VoiceStory,
  'id' | 'sender_name' | 'sender_role' | 'topic' | 'question_prompt' | 'tag' | 'event_year' | 'created_at' | 'parent_story_id'
>;

function feedVerb(s: FeedStory): string {
  if (s.sender_role === 'eyang') return s.topic === 'Balasan' ? 'menjawab' : 'bercerita';
  return s.topic === 'Tanya Eyang' ? 'bertanya ke Eyang' : 'membalas cerita';
}

export function PresentationQR({ onSelectRoleDirect }: PresentationQRProps) {
  const [stats, setStats] = useState({ families: 0, participants: 0, stories: 0 });
  const [feed, setFeed] = useState<FeedStory[]>([]);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const fetchStats = useCallback(async () => {
    const [famRes, partRes, storyRes, feedRes] = await Promise.all([
      supabase.from('families').select('id', { count: 'exact', head: true }),
      supabase.from('participants').select('id', { count: 'exact', head: true }),
      supabase.from('voice_stories').select('id', { count: 'exact', head: true }),
      supabase.from('voice_stories').select('*').order('created_at', { ascending: false }).limit(6),
    ]);

    setStats({
      families: famRes.count || 0,
      participants: partRes.count || 0,
      stories: storyRes.count || 0,
    });
    if (feedRes.data) setFeed(feedRes.data as FeedStory[]);
  }, []);

  useEffect(() => {
    const first = window.setTimeout(fetchStats, 0);
    const interval = window.setInterval(fetchStats, 5000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [fetchStats]);

  const statItems = [
    { label: 'Keluarga', value: stats.families, icon: House },
    { label: 'Peserta', value: stats.participants, icon: Users },
    { label: 'Rekaman suara', value: stats.stories, icon: Mic },
  ];

  return (
    <div className="mx-auto min-h-screen max-w-6xl px-8 py-6">
      <header className="flex flex-col gap-5 border-b-2 border-dashed border-line pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="flex items-end gap-5">
            <h1 className="animate-ink-reveal font-hand text-[88px] font-bold leading-[0.85] text-charcoal">{APP_NAME}</h1>
            <p className="pb-1 font-hand text-[34px] text-mist">{APP_TAGLINE}</p>
          </div>
          <p className="mt-3 max-w-xl text-[18px] leading-relaxed text-charcoal/80">
            Arsip suara lintas generasi. Pindai salah satu kode dengan kamera ponsel untuk bergabung ke ruang
            keluarga.
          </p>
        </div>

        <div className="flex flex-col items-end gap-3">
        <a
          href="/?view=pohon"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-charcoal px-5 text-[16px] font-bold text-cream shadow-page transition hover:bg-charcoal/85"
        >
          <TreeDeciduous className="h-5 w-5" /> Lihat Pohon Tutur
        </a>
        <dl className="flex gap-3">
          {statItems.map(({ label, value, icon: Icon }) => (
            <div key={label} className="min-w-[120px] rounded-[18px] border border-line bg-card px-5 py-4 shadow-page">
              <dt className="flex items-center gap-1.5 text-[14px] text-mist">
                <Icon className="h-4 w-4" /> {label}
              </dt>
              <dd className="mt-1 text-[36px] font-extrabold tabular-nums text-charcoal">{value}</dd>
            </div>
          ))}
        </dl>
        </div>
      </header>

      <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_1fr_1.1fr]">
        {QR_CARDS.map((card) => {
          const url = `${origin}/?role=${card.role}`;
          return (
            <section
              key={card.role}
              className="tape relative flex flex-col items-center self-start rounded-[22px] border border-line bg-card px-6 pb-5 pt-7 text-center shadow-page"
            >
              <h2 className="font-hand text-[60px] font-bold leading-none" style={{ color: card.accent }}>
                {card.title}
              </h2>
              <p className="mt-2 min-h-[72px] text-[16px] leading-relaxed text-mist">{card.desc}</p>
              <div className="my-4 rounded-[18px] border-2 bg-white p-4" style={{ borderColor: card.accent }}>
                <QRCodeSVG value={url} size={230} fgColor="#2C2825" bgColor="#FFFFFF" />
              </div>
              <p className="w-full truncate font-mono text-[12px] text-mist">{url}</p>
              <button
                type="button"
                onClick={() => onSelectRoleDirect(card.role)}
                className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-semibold text-charcoal transition hover:bg-paper"
              >
                <Smartphone className="h-4 w-4" />
                Coba di layar ini
              </button>
            </section>
          );
        })}

        <section aria-live="polite" className="rounded-[22px] border-2 border-dashed border-line px-6 py-6">
          <h2 className="font-hand text-[40px] font-bold leading-none text-charcoal">Baru saja masuk</h2>
          <p className="mt-1 text-[15px] text-mist">Diperbarui otomatis setiap 5 detik.</p>
          {feed.length === 0 ? (
            <p className="mt-8 text-center text-[17px] text-mist">Belum ada cerita. Jadilah yang pertama!</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {feed.map((s) => (
                <li key={s.id} className="animate-fade-up border-b border-dashed border-line pb-3 last:border-0">
                  <p className="text-[15px] text-mist">
                    <span className="font-semibold text-charcoal">{s.sender_name}</span> {feedVerb(s)} ·{' '}
                    {timeAgo(s.created_at)}
                  </p>
                  <p className="mt-0.5 font-hand text-[26px] leading-[1.1] text-charcoal">
                    {storyTitle(s as VoiceStory)}
                    {s.event_year ? <span className="text-mist"> · {formatYear(s.event_year)}</span> : null}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
