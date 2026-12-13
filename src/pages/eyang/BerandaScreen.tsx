import { BookHeart, Mic, Users } from 'lucide-react';
import { greetingForNow } from '../../lib/tuturContent';
import { ListRow, Page, RecordButton, Screen } from '../../components/tutur/ui';

interface BerandaScreenProps {
  displayName: string;
  familyName: string;
  pendingCount: number;
  storyCount: number;
  onStartStory: () => void;
  onOpenQuestions: () => void;
  onOpenBuku: () => void;
  onOpenPohon: () => void;
}

export function BerandaScreen({
  displayName,
  familyName,
  pendingCount,
  storyCount,
  onStartStory,
  onOpenQuestions,
  onOpenBuku,
  onOpenPohon,
}: BerandaScreenProps) {
  return (
    <Screen>
      <p className="text-[16px] font-medium text-mist">Ruang {familyName}</p>
      <h1 className="mt-1 font-hand text-[46px] font-bold leading-[1] text-charcoal">
        {greetingForNow()}, {displayName}
      </h1>

      <Page tape className="mt-7 pt-7">
        <p className="font-hand text-[32px] leading-[1.1] text-charcoal">Ceritakan satu kenangan hari ini.</p>
        <p className="mt-2 text-[17px] text-mist">Cukup bicara. Tutur akan menyimpannya untuk anak dan cucu.</p>
        <RecordButton
          className="mt-5"
          size="lg"
          onClick={onStartStory}
          icon={<Mic className="h-6 w-6" strokeWidth={2.4} />}
        >
          Mulai bercerita
        </RecordButton>
      </Page>

      <button type="button" onClick={onOpenQuestions} className="mt-5 block w-full text-left">
        <Page className={`transition hover:border-pine/50 ${pendingCount > 0 ? 'border-terracotta/50' : ''}`}>
          <p className="text-[16px] font-medium text-mist">Dari anak & cucu</p>
          <p className="mt-2 text-[19px] leading-snug text-charcoal">
            {pendingCount > 0 ? (
              <>
                <strong className="text-terracotta">{pendingCount} pertanyaan</strong> menunggu. Jawab kapan pun
                Eyang siap.
              </>
            ) : (
              'Belum ada pertanyaan baru. Eyang bisa bercerita bebas kapan saja.'
            )}
          </p>
        </Page>
      </button>

      <nav aria-label="Ruang keluarga" className="mt-5">
        <ListRow
          icon={<BookHeart className="h-6 w-6" />}
          title="Buku Kenangan"
          subtitle={storyCount > 0 ? `${storyCount} cerita tersimpan` : 'Belum ada cerita'}
          onClick={onOpenBuku}
        />
        <ListRow
          icon={<Users className="h-6 w-6" />}
          title="Pohon Keluarga"
          subtitle="Siapa saja yang mendengarkan"
          onClick={onOpenPohon}
        />
      </nav>
    </Screen>
  );
}
