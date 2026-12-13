import { useState } from 'react';
import { ChevronRight, Mic, Pause, Play } from 'lucide-react';
import type { VoiceStory } from '../../types/archive';
import { TOPIC_PROMPTS } from '../../lib/matchmaker';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { HandTitle, OutlineButton, Page, RecordButton, Screen } from '../../components/tutur/ui';

interface QuestionItem {
  key: string;
  fromLabel: string;
  text: string;
  story: VoiceStory | null;
}

interface TanyaScreenProps {
  /** Pertanyaan dari anak/cucu yang belum dijawab, terlama lebih dulu. */
  questions: VoiceStory[];
  replyCount: number;
  onAnswer: (text: string, story: VoiceStory | null) => void;
  onOpenReplies: () => void;
}

function toItems(questions: VoiceStory[]): QuestionItem[] {
  if (questions.length > 0) {
    return questions.map((q) => ({
      key: q.id,
      fromLabel: `Dari ${q.sender_role === 'anak' ? 'anak' : 'cucu'} · ${q.sender_name}`,
      text: q.question_prompt?.trim() || `Pertanyaan suara dari ${q.sender_name}`,
      story: q,
    }));
  }
  // Belum ada pertanyaan dari keluarga: tampilkan pertanyaan pembuka.
  return TOPIC_PROMPTS['Tanya Eyang'].map((text, i) => ({
    key: `pembuka-${i}`,
    fromLabel: 'Pertanyaan pembuka',
    text,
    story: null,
  }));
}

export function TanyaScreen({ questions, replyCount, onAnswer, onOpenReplies }: TanyaScreenProps) {
  const [offset, setOffset] = useState(0);
  const { playingId, toggle } = useAudioPlayer();

  const items = toItems(questions);
  const current = items[offset % items.length];
  const next = items.length > 1 ? items[(offset + 1) % items.length] : null;
  const isPlaying = current.story !== null && playingId === current.story.id;
  const PlayIcon = isPlaying ? Pause : Play;

  return (
    <Screen>
      <HandTitle title="Tanya Eyang" subtitle="Jawab kapan pun siap. Tidak ada batas waktu." />

      <Page tape className="mt-7 pt-7">
        <p className="text-[16px] font-medium text-mist">{current.fromLabel}</p>
        <p className="mt-2 font-hand text-[34px] leading-[1.1] text-charcoal">{current.text}</p>

        {current.story && (
          <button
            type="button"
            onClick={() => current.story && toggle(current.story.id, current.story.audio_url)}
            aria-pressed={isPlaying}
            className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-paper px-4 text-[16px] font-semibold text-charcoal transition hover:bg-line"
          >
            <PlayIcon className="h-4 w-4" strokeWidth={2.6} />
            {isPlaying ? 'Jeda' : `Dengar suara ${current.story.sender_name}`}
          </button>
        )}

        <RecordButton
          className="mt-5"
          onClick={() => onAnswer(current.text, current.story)}
          icon={<Mic className="h-5 w-5" strokeWidth={2.4} />}
        >
          Jawab dengan suara
        </RecordButton>
        {next && (
          <OutlineButton className="mt-3" onClick={() => setOffset((o) => o + 1)}>
            Nanti saja
          </OutlineButton>
        )}
      </Page>

      {next && (
        <div className="mt-6 rounded-[18px] border-2 border-dashed border-line px-5 py-4">
          <p className="text-[15px] font-medium text-mist">Berikutnya</p>
          <p className="mt-1 text-[18px] leading-snug text-charcoal">{next.text}</p>
        </div>
      )}

      <button
        type="button"
        onClick={onOpenReplies}
        className="mt-6 flex min-h-[64px] w-full items-center justify-between gap-4 border-b border-dashed border-line py-4 text-left"
      >
        <span>
          <span className="block text-[19px] font-semibold text-charcoal">Balasan dari anak & cucu</span>
          <span className="block text-[16px] text-mist">
            {replyCount > 0 ? `${replyCount} balasan suara` : 'Belum ada balasan'}
          </span>
        </span>
        <ChevronRight className="h-5 w-5 text-charcoal" strokeWidth={2.5} />
      </button>
    </Screen>
  );
}
