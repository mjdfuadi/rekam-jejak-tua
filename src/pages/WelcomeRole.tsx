import { useState, type FormEvent } from 'react';
import { ArrowRight, Shuffle } from 'lucide-react';
import type { FamilyRole, Participant } from '../types/archive';
import { getRandomDefaultName, joinRandomFamilyPod } from '../lib/matchmaker';
import { APP_NAME, APP_TAGLINE } from '../lib/tuturContent';
import { ErrorNote, Page, PrimaryButton } from '../components/tutur/ui';

/** Peran dari QR: Eyang, atau Keluarga (yang lalu memilih anak/cucu). */
export type EntryRole = 'eyang' | 'keluarga';

interface WelcomeRoleProps {
  /** null = dibuka tanpa QR: pengguna memilih sendiri di antara semua peran. */
  initialRole: EntryRole | null;
  onJoined: (participant: Participant, familyName: string) => void;
}

interface RoleChoice {
  role: FamilyRole;
  title: string;
  desc: string;
}

const FAMILY_CHOICES: RoleChoice[] = [
  { role: 'anak', title: 'Saya anak', desc: 'Generasi kedua' },
  { role: 'cucu', title: 'Saya cucu', desc: 'Generasi ketiga' },
];
const ALL_CHOICES: RoleChoice[] = [
  { role: 'eyang', title: 'Saya Eyang', desc: 'Berbagi kisah hidup dengan suara' },
  ...FAMILY_CHOICES,
];

const QUESTION: Record<FamilyRole, string> = {
  eyang: 'Eyang ingin dipanggil apa?',
  anak: 'Bapak / Ibu ingin dipanggil apa?',
  cucu: 'Kamu ingin dipanggil apa?',
};

export function WelcomeRole({ initialRole, onJoined }: WelcomeRoleProps) {
  const choices = initialRole === null ? ALL_CHOICES : FAMILY_CHOICES;
  const [role, setRole] = useState<FamilyRole>(initialRole === 'eyang' ? 'eyang' : 'cucu');
  const [displayName, setDisplayName] = useState<string>(() => getRandomDefaultName(role));
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chooseRole = (next: FamilyRole) => {
    setRole(next);
    setDisplayName(getRandomDefaultName(next));
  };

  const handleJoin = async (e: FormEvent) => {
    e.preventDefault();
    setIsJoining(true);
    setError(null);
    try {
      const { participant, familyName } = await joinRandomFamilyPod(role, displayName);
      onJoined(participant, familyName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke ruang keluarga');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 pb-8 pt-10">
      <div>
        <p className="font-hand text-[56px] font-bold leading-none text-charcoal">{APP_NAME}</p>
        <p className="font-hand text-[24px] text-mist">{APP_TAGLINE}</p>
      </div>

      <div className="mt-8 animate-fade-up">
        {initialRole === 'eyang' ? (
          <>
            <h1 className="text-[26px] font-bold leading-tight text-charcoal">Selamat datang, Eyang.</h1>
            <p className="mt-2 text-[18px] leading-relaxed text-mist">
              Bagikan kisah hidup untuk anak dan cucu. Cukup bicara, tidak perlu mengetik.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-[26px] font-bold leading-tight text-charcoal">Selamat datang di ruang keluarga.</h1>
            <p className="mt-2 text-[18px] leading-relaxed text-mist">
              {initialRole === null
                ? 'Pilih peranmu untuk mulai berbagi dan mendengarkan cerita.'
                : 'Dengarkan cerita Eyang, kirim pertanyaan, dan bantu melengkapi kenangannya.'}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Saya adalah">
              {choices.map((choice) => {
                const active = role === choice.role;
                return (
                  <button
                    key={choice.role}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => chooseRole(choice.role)}
                    className={`${choice.role === 'eyang' ? 'col-span-2 ' : ''}min-h-[88px] rounded-[18px] border-2 px-4 py-3 text-left transition ${
                      active ? 'border-charcoal bg-charcoal text-cream' : 'border-line bg-card text-charcoal hover:border-charcoal/40'
                    }`}
                  >
                    <span className="block font-hand text-[30px] font-bold leading-none">{choice.title}</span>
                    <span className={`mt-1 block text-[15px] ${active ? 'text-cream/80' : 'text-mist'}`}>{choice.desc}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        <form onSubmit={handleJoin} className="mt-6">
          <Page>
            <label htmlFor="display-name" className="block text-[18px] font-bold text-charcoal">
              {QUESTION[role]}
            </label>
            <div className="mt-3 flex gap-2">
              <input
                id="display-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="min-h-[56px] w-full rounded-[14px] border-2 border-line bg-cream px-4 text-[19px] font-semibold text-charcoal focus:border-pine focus:outline-none"
                placeholder="Nama panggilan"
              />
              <button
                type="button"
                onClick={() => setDisplayName(getRandomDefaultName(role))}
                className="flex min-h-[56px] min-w-[56px] items-center justify-center rounded-[14px] border-2 border-line bg-cream text-mist hover:text-charcoal"
                aria-label="Acak nama lain"
                title="Acak nama lain"
              >
                <Shuffle className="h-5 w-5" />
              </button>
            </div>
            <PrimaryButton
              type="submit"
              disabled={isJoining}
              className="mt-5"
              size="lg"
            >
              {isJoining ? (
                'Menyiapkan ruang keluarga…'
              ) : (
                <>
                  Masuk <ArrowRight className="h-5 w-5" strokeWidth={2.6} />
                </>
              )}
            </PrimaryButton>
          </Page>
        </form>

        {error && (
          <div className="mt-4">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}
      </div>

      <p className="mt-auto pt-8 text-center text-[14px] text-mist">
        Tanpa akun dan kata sandi. Kamu akan dipasangkan otomatis ke ruang keluarga yang aktif.
      </p>
    </div>
  );
}
