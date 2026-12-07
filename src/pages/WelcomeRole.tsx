import { useState } from 'react';
import { HeartHandshake, ArrowRight, Shuffle, QrCode } from 'lucide-react';
import type { FamilyRole, Participant } from '../types/archive';
import { getRandomDefaultName, joinRandomFamilyPod } from '../lib/matchmaker';

interface WelcomeRoleProps {
  initialRole: FamilyRole | null;
  onJoined: (participant: Participant, familyName: string) => void;
  onOpenQRBoard: () => void;
}

const ROLE_INFO: Record<
  FamilyRole,
  { title: string; subtitle: string; question: string; badge: string }
> = {
  eyang: {
    title: 'Generasi 1 • Eyang / Nenek',
    subtitle: 'Bagikan kisah hidup dan petuah untuk anak cucu tanpa perlu mengetik rumit.',
    question: 'Eyang ingin dipanggil apa?',
    badge: 'Penutur Sejarah Keluarga',
  },
  anak: {
    title: 'Generasi 2 • Anak',
    subtitle: 'Dengarkan kisah Eyang, ajukan pertanyaan, dan bantu melengkapi arsip keluarga.',
    question: 'Bapak / Ibu ingin dipanggil apa?',
    badge: 'Penjaga Jembatan Generasi',
  },
  cucu: {
    title: 'Generasi 3 • Cucu',
    subtitle: 'Simak rekaman suara Eyang dalam ruang tenang tanpa gangguan metrik media sosial.',
    question: 'Kamu ingin dipanggil apa?',
    badge: 'Penerus Memori Keluarga',
  },
};

export function WelcomeRole({ initialRole, onJoined, onOpenQRBoard }: WelcomeRoleProps) {
  const defaultRole: FamilyRole = initialRole || 'eyang';
  const [role, setRole] = useState<FamilyRole>(defaultRole);
  const [displayName, setDisplayName] = useState<string>(() => getRandomDefaultName(defaultRole));
  const [isJoining, setIsJoining] = useState(false);

  const handleRoleSwitch = (nextRole: FamilyRole) => {
    setRole(nextRole);
    setDisplayName(getRandomDefaultName(nextRole));
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsJoining(true);
    try {
      const { participant, familyName } = await joinRandomFamilyPod(role, displayName);
      onJoined(participant, familyName);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal masuk ke ruang keluarga');
    } finally {
      setIsJoining(false);
    }
  };

  const info = ROLE_INFO[role];

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-between px-5 py-8">
      <div>
        {/* Baris Atas */}
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full bg-sage/15 px-3.5 py-1.5 text-xs font-semibold text-sage">
            <HeartHandshake className="h-4 w-4" />
            <span>Rekam Jejak Tetua</span>
          </div>
          <button
            type="button"
            onClick={onOpenQRBoard}
            className="inline-flex items-center gap-1 rounded-full border border-charcoal/15 bg-paper px-3 py-1.5 text-xs font-medium text-charcoal/70 hover:text-charcoal"
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Layar QR</span>
          </button>
        </div>

        {/* Judul Utama */}
        <div className="mt-7">
          <span className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {info.badge}
          </span>
          <h1 className="mt-1 text-2xl font-bold leading-tight text-charcoal">{info.title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-charcoal/75">{info.subtitle}</p>
        </div>

        {/* Pilihan Ganti Generasi (Jika dibuka tanpa parameter QR) */}
        {!initialRole && (
          <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-paper p-1.5">
            {(['eyang', 'anak', 'cucu'] as FamilyRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRoleSwitch(r)}
                className={`rounded-xl py-2 text-xs font-semibold capitalize transition ${
                  role === r
                    ? 'bg-charcoal text-cream shadow-sm'
                    : 'text-charcoal/70 hover:text-charcoal'
                }`}
              >
                {r === 'eyang' ? 'Gen 1: Eyang' : r === 'anak' ? 'Gen 2: Anak' : 'Gen 3: Cucu'}
              </button>
            ))}
          </div>
        )}

        {/* Form Nama Panggilan */}
        <form onSubmit={handleJoin} className="mt-6 rounded-3xl border border-charcoal/10 bg-paper p-6 shadow-sm">
          <label className="block text-base font-bold text-charcoal">{info.question}</label>
          <p className="mt-1 text-xs text-charcoal/60">
            Nama sudah diisi otomatis agar bisa langsung masuk, atau silakan ubah sesuai nama Anda.
          </p>

          <div className="mt-4 flex gap-2">
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-2xl border border-charcoal/20 bg-cream px-4 py-3.5 text-base font-semibold text-charcoal focus:border-terracotta focus:outline-none"
              placeholder="Masukkan nama panggilan..."
            />
            <button
              type="button"
              onClick={() => setDisplayName(getRandomDefaultName(role))}
              className="flex shrink-0 items-center justify-center rounded-2xl border border-charcoal/20 bg-cream px-3.5 text-charcoal/70 hover:text-charcoal"
              title="Acak nama lain"
            >
              <Shuffle className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={isJoining}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta py-4 text-base font-bold text-white shadow-md transition hover:bg-terracotta/90 disabled:opacity-50"
          >
            <span>{isJoining ? 'Menyiapkan Ruang Keluarga...' : 'Masuk Ruang Keluarga'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </form>
      </div>

      <p className="mt-8 text-center text-xs text-charcoal/50">
        Sistem otomatis memasangkan Anda ke ruang keluarga aktif tanpa perlu akun atau kata sandi.
      </p>
    </div>
  );
}