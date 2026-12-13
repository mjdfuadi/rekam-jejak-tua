import { useState } from 'react';
import { ArrowRight, Check, Mic, RotateCcw, Sparkles, Square } from 'lucide-react';
import { useVoiceRecorder } from '../../hooks/useVoiceRecorder';
import type { StoryTopic } from '../../types/archive';
import { DECADES, FREE_STORY_PROMPT, STORY_TOPIC_CHIPS } from '../../lib/tuturContent';
import {
  BackLink,
  Chip,
  ErrorNote,
  HandTitle,
  OutlineButton,
  Page,
  PrimaryButton,
  Screen,
} from './ui';

export interface RecordRequest {
  title: string;
  /** Pertanyaan pemandu tetap. Jika kosong dan `chips` = 'topics', Eyang memilih topik. */
  prompt?: string;
  promptLabel?: string;
  /** Keluarga mengetik pertanyaannya sendiri. */
  editablePrompt?: boolean;
  promptPlaceholder?: string;
  chips?: 'topics' | 'none';
  /** Chip awal; null berarti bercerita bebas. */
  initialChipId?: string | null;
  topic?: StoryTopic;
  tag?: string | null;
  /** Tanyakan "kira-kira tahun berapa?" setelah merekam. */
  askYear?: boolean;
  /** Tahun yang sudah diketahui (mis. dari Linimasa); langkah tahun dilewati. */
  eventYear?: number | null;
  parentStoryId?: string | null;
  targetName?: string | null;
}

export interface RecordResult {
  audioBlob: Blob;
  durationSec: number;
  prompt: string;
  topic: StoryTopic;
  tag: string | null;
  eventYear: number | null;
}

interface RecordScreenProps {
  request: RecordRequest;
  onBack: () => void;
  onSave: (result: RecordResult) => Promise<void>;
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export function RecordScreen({ request, onBack, onSave }: RecordScreenProps) {
  const {
    isRecording,
    durationSec,
    audioBlob,
    previewUrl,
    error,
    startRecording,
    stopRecording,
    useSimulatedVoice,
    resetRecording,
  } = useVoiceRecorder();

  const showChips = request.chips === 'topics' && !request.prompt;
  const [chipId, setChipId] = useState<string | null>(() =>
    showChips ? (request.initialChipId === undefined ? STORY_TOPIC_CHIPS[0].id : request.initialChipId) : null
  );
  const [typedPrompt, setTypedPrompt] = useState(request.prompt ?? '');
  const [step, setStep] = useState<'record' | 'year'>('record');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const chip = STORY_TOPIC_CHIPS.find((c) => c.id === chipId) ?? null;
  const prompt = request.editablePrompt
    ? typedPrompt.trim()
    : request.prompt ?? chip?.prompt ?? FREE_STORY_PROMPT;
  const topic: StoryTopic = request.topic ?? chip?.topic ?? 'Cerita Bebas';
  const tag = request.tag ?? chip?.id ?? null;
  const hasRecording = Boolean(audioBlob && previewUrl);
  const promptMissing = request.editablePrompt && prompt.length === 0;

  const handleBack = () => {
    if (step === 'year') {
      setStep('record');
      return;
    }
    if (isRecording) stopRecording();
    resetRecording();
    onBack();
  };

  const save = async (eventYear: number | null) => {
    if (!audioBlob || isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await onSave({ audioBlob, durationSec, prompt, topic, tag, eventYear });
      resetRecording();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Gagal menyimpan cerita. Coba lagi.');
    } finally {
      setIsSaving(false);
    }
  };

  if (step === 'year') {
    return (
      <Screen hasNav={false}>
        <BackLink onClick={handleBack} />
        <HandTitle
          className="mt-6"
          title="Kira-kira tahun berapa?"
          subtitle="Pilih masa terjadinya cerita ini. Keluarga bisa melengkapi tahun pastinya nanti."
        />
        <div className="mt-6 grid grid-cols-3 gap-3">
          {DECADES.map((decade) => (
            <button
              key={decade}
              type="button"
              disabled={isSaving}
              onClick={() => save(decade)}
              className="min-h-[64px] rounded-[16px] border-2 border-line bg-card text-[19px] font-bold text-charcoal shadow-page transition hover:border-pine active:scale-95 disabled:opacity-50"
            >
              {decade}an
            </button>
          ))}
        </div>
        <OutlineButton className="mt-4" disabled={isSaving} onClick={() => save(null)}>
          Tidak ingat
        </OutlineButton>
        {isSaving && (
          <p className="mt-5 text-center text-[17px] text-mist" role="status">
            Menyimpan cerita…
          </p>
        )}
        {saveError && (
          <div className="mt-4">
            <ErrorNote>{saveError}</ErrorNote>
          </div>
        )}
      </Screen>
    );
  }

  const status = isRecording
    ? 'Sedang mendengarkan… ketuk lagi untuk berhenti.'
    : hasRecording
      ? 'Rekaman siap. Dengarkan dulu, lalu simpan.'
      : promptMissing
        ? 'Tulis pesannya dulu, lalu ketuk untuk merekam.'
        : 'Ketuk untuk mulai bercerita';

  return (
    <Screen hasNav={false}>
      <BackLink onClick={handleBack} />
      <HandTitle className="mt-6" title={request.title} />

      {showChips && (
        <div className="mt-5 flex flex-wrap gap-2.5" role="group" aria-label="Pilih topik">
          {STORY_TOPIC_CHIPS.map((c) => (
            <Chip
              key={c.id}
              active={chipId === c.id}
              disabled={isRecording}
              onClick={() => setChipId((prev) => (prev === c.id ? null : c.id))}
            >
              {c.label}
            </Chip>
          ))}
        </div>
      )}

      <Page className="mt-5">
        <p className="text-[16px] font-medium text-mist">{request.promptLabel ?? 'Pertanyaan pemandu'}</p>
        {request.editablePrompt ? (
          <textarea
            rows={3}
            value={typedPrompt}
            onChange={(e) => setTypedPrompt(e.target.value)}
            placeholder={request.promptPlaceholder ?? 'Tulis pertanyaan untuk Eyang…'}
            className="lined-paper mt-2 w-full resize-none rounded-[10px] px-1 font-hand text-[28px] leading-[40px] text-charcoal placeholder:text-mist/60 focus:outline-none"
          />
        ) : (
          <p className="mt-2 font-hand text-[30px] leading-[1.15] text-charcoal">{prompt}</p>
        )}
      </Page>

      <div className="mt-8 flex flex-col items-center text-center">
        {hasRecording && previewUrl ? (
          <audio controls src={previewUrl} className="w-full" />
        ) : (
          <button
            type="button"
            onClick={() => (isRecording ? stopRecording() : void startRecording())}
            disabled={promptMissing}
            aria-label={isRecording ? 'Berhenti merekam' : 'Mulai merekam'}
            className="relative flex h-32 w-32 items-center justify-center rounded-full bg-terracotta text-white shadow-[0_14px_30px_-12px_rgba(194,86,47,0.8)] transition active:scale-95 disabled:opacity-40"
          >
            {isRecording && (
              <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-terracotta/30" />
            )}
            {isRecording ? (
              <Square className="relative h-10 w-10 fill-current" />
            ) : (
              <Mic className="relative h-12 w-12" strokeWidth={1.8} />
            )}
          </button>
        )}

        <p className="mt-6 text-[32px] font-extrabold tabular-nums tracking-[0.08em] text-charcoal" aria-live="polite">
          {formatTimer(durationSec)}
        </p>
        <p className="mt-1 text-[17px] text-mist">{status}</p>

        {error && (
          <div className="mt-4 w-full">
            <ErrorNote>{error}</ErrorNote>
          </div>
        )}

        {!isRecording && !hasRecording && (
          <button
            type="button"
            onClick={useSimulatedVoice}
            disabled={promptMissing}
            className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] text-mist underline underline-offset-4 hover:text-charcoal disabled:opacity-40"
          >
            <Sparkles className="h-4 w-4" />
            Gunakan simulasi suara (demo)
          </button>
        )}
      </div>

      {hasRecording && (
        <div className="mt-6 grid grid-cols-2 gap-3">
          <OutlineButton
            onClick={resetRecording}
            disabled={isSaving}
            icon={<RotateCcw className="h-5 w-5" strokeWidth={2.4} />}
          >
            Ulangi
          </OutlineButton>
          {request.askYear && request.eventYear == null ? (
            <PrimaryButton
              onClick={() => setStep('year')}
              icon={<ArrowRight className="h-5 w-5" strokeWidth={2.6} />}
            >
              Lanjut
            </PrimaryButton>
          ) : (
            <PrimaryButton
              onClick={() => save(request.eventYear ?? null)}
              disabled={isSaving}
              icon={<Check className="h-5 w-5" strokeWidth={2.8} />}
            >
              {isSaving ? 'Menyimpan…' : 'Simpan'}
            </PrimaryButton>
          )}
        </div>
      )}

      {saveError && (
        <div className="mt-4">
          <ErrorNote>{saveError}</ErrorNote>
        </div>
      )}
    </Screen>
  );
}
