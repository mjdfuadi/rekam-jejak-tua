import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Users, Mic, Smartphone, RefreshCw } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import type { FamilyRole } from '../types/archive';

interface PresentationQRProps {
  onSelectRoleDirect: (role: FamilyRole) => void;
}

const QR_ROLES: {
  role: FamilyRole;
  gen: string;
  title: string;
  desc: string;
  accent: string;
}[] = [
  {
    role: 'eyang',
    gen: 'Generasi 1',
    title: 'Peran Eyang / Nenek',
    desc: 'Rekam cerita masa muda & jawab pertanyaan cucu dengan antarmuka ramah lansia.',
    accent: 'border-terracotta/40 bg-terracotta/5',
  },
  {
    role: 'anak',
    gen: 'Generasi 2',
    title: 'Peran Anak',
    desc: 'Dengarkan kisah Eyang, ajukan pertanyaan, dan bantu melengkapi koreksi sejarah.',
    accent: 'border-sage/40 bg-sage/5',
  },
  {
    role: 'cucu',
    gen: 'Generasi 3',
    title: 'Peran Cucu',
    desc: 'Nikmati arsip suara keluarga tanpa algoritma viral & kirim balasan suara.',
    accent: 'border-charcoal/20 bg-paper',
  },
];

export function PresentationQR({ onSelectRoleDirect }: PresentationQRProps) {
  const [stats, setStats] = useState({ families: 0, participants: 0, stories: 0 });
  const origin = typeof window !== 'undefined' ? window.location.origin : '';

  const fetchStats = async () => {
    const [famRes, partRes, storyRes] = await Promise.all([
      supabase.from('families').select('id', { count: 'exact', head: true }),
      supabase.from('participants').select('id', { count: 'exact', head: true }),
      supabase.from('voice_stories').select('id', { count: 'exact', head: true }),
    ]);

    setStats({
      families: famRes.count || 0,
      participants: partRes.count || 0,
      stories: storyRes.count || 0,
    });
  };

  useEffect(() => {
    fetchStats();
    const interval = window.setInterval(fetchStats, 5000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      {/* Header Presentasi */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-charcoal/10 pb-6 md:flex-row md:items-center">
        <div>
          <span className="rounded-full bg-terracotta/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-terracotta">
            Live Prototype Demo • Human Experience 2030
          </span>
          <h1 className="mt-2 text-3xl font-bold text-charcoal">
            Rekam Jejak Tetua — Arsip Memori Lintas Generasi
          </h1>
          <p className="mt-1 text-sm text-charcoal/75">
            Pindai salah satu QR Code di bawah menggunakan kamera ponsel untuk bergabung ke ruang
            keluarga secara acak.
          </p>
        </div>

        {/* Statistik Live Demo */}
        <div className="flex items-center gap-3 rounded-2xl border border-charcoal/10 bg-paper px-4 py-3">
          <div className="text-center">
            <p className="text-lg font-bold text-charcoal">{stats.families}</p>
            <p className="text-[11px] text-charcoal/60">Keluarga</p>
          </div>
          <div className="h-7 w-px bg-charcoal/10" />
          <div className="text-center">
            <p className="flex items-center justify-center gap-1 text-lg font-bold text-sage">
              <Users className="h-4 w-4" />
              {stats.participants}
            </p>
            <p className="text-[11px] text-charcoal/60">Peserta</p>
          </div>
          <div className="h-7 w-px bg-charcoal/10" />
          <div className="text-center">
            <p className="flex items-center justify-center gap-1 text-lg font-bold text-terracotta">
              <Mic className="h-4 w-4" />
              {stats.stories}
            </p>
            <p className="text-[11px] text-charcoal/60">Cerita Suara</p>
          </div>
          <button
            onClick={fetchStats}
            className="ml-1 rounded-full p-1.5 text-charcoal/50 hover:bg-cream hover:text-charcoal"
            title="Segarkan data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Grid 3 QR Code */}
      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {QR_ROLES.map((item) => {
          const targetUrl = `${origin}/?role=${item.role}`;
          return (
            <div
              key={item.role}
              className={`flex flex-col items-center justify-between rounded-3xl border-2 p-6 text-center shadow-xs ${item.accent}`}
            >
              <div>
                <span className="inline-block rounded-full bg-charcoal px-3 py-1 text-xs font-bold text-cream">
                  {item.gen}
                </span>
                <h2 className="mt-3 text-xl font-bold text-charcoal">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-charcoal/70">{item.desc}</p>
              </div>

              <div className="my-6 rounded-2xl bg-white p-4 shadow-sm border border-charcoal/10">
                <QRCodeSVG value={targetUrl} size={180} fgColor="#2C2825" bgColor="#FFFFFF" />
              </div>

              <div className="w-full space-y-2">
                <p className="truncate font-mono text-[11px] text-charcoal/50">{targetUrl}</p>
                <button
                  type="button"
                  onClick={() => onSelectRoleDirect(item.role)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-charcoal py-3 text-xs font-bold text-cream transition hover:bg-charcoal/85"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Coba Langsung ({item.gen})</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}