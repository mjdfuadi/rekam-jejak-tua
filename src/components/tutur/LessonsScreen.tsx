import { useState, type FormEvent } from 'react';
import { Check, Mic, MessageCircleQuestion, Pause, PencilLine, Play } from 'lucide-react';
import type { VoiceStory } from '../../types/archive';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { confirmLessonSummary, saveLessonSummary } from '../../lib/matchmaker';
import { VALUE_CHIPS, formatYear, storyTitle, type ValueChip } from '../../lib/tuturContent';
import {
  Chip,
  EmptyNote,
  ErrorNote,
  HandTitle,
  OutlineButton,
  PrimaryButton,
  RecordButton,
  Screen,
} from './ui';

type Mode = 'eyang' | 'keluarga';

interface LessonsScreenProps {
  mode: Mode;
  stories: VoiceStory[];
  /** Eyang: rekam cerita bernilai ini. Keluarga: minta Eyang bercerita. */
  onRecordValue: (value: ValueChip) => void;
  /** Eyang: rekam koreksi suara. */
  onCorrect?: (story: VoiceStory) => void;
  /** Koreksi suara Eyang untuk sebuah rekaman (ditampilkan ke keluarga). */
  correctionsFor?: (story: VoiceStory) => VoiceStory[];
  onChanged: () => void;
}

function SummaryEditor({
  story,
  onSaved,
  onCancel,
}: {
  story: VoiceStory;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [text, setText] = useState(story.summary ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await saveLessonSummary(story.id, text);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pelajaran.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-3">
      <label htmlFor={`summary-${story.id}`} className="text-[15px] font-medium text-mist">
        Pelajaran dalam satu kalimat
      </label>
      <textarea
        id={`summary-${story.id}`}
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Sabar bukan menunggu, melainkan terus berusaha dengan tenang."
        className="lined-paper mt-1 w-full resize-none rounded-[10px] border border-line px-2 font-hand text-[26px] leading-[40px] text-charcoal placeholder:text-mist/50 focus:border-sage focus:outline-none"
      />
      <div className="mt-2 flex gap-2">
        <PrimaryButton type="submit" disabled={saving || !text.trim()} size="sm" fit>
          {saving ? 'Menyimpan…' : 'Simpan pelajaran'}
        </PrimaryButton>
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-3 text-[15px] text-mist">
            Batal
          </button>
        )}
      </div>
      {error && (
        <div className="mt-2">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </form>
  );
}

function LessonCard({
  mode,
  story,
  playingId,
  onToggle,
  onCorrect,
  corrections,
  onChanged,
}: {
  mode: Mode;
  story: VoiceStory;
  playingId: string | null;
  onToggle: (id: string, url: string) => void;
  onCorrect?: (story: VoiceStory) => void;
  corrections: VoiceStory[];
  onChanged: () => void;
}) {
  const playing = playingId === story.id;
  const onListen = () => onToggle(story.id, story.audio_url);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const PlayIcon = playing ? Pause : Play;

  const confirm = async () => {
    setConfirming(true);
    setError(null);
    try {
      await confirmLessonSummary(story.id);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konfirmasi.');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <article className="tape relative rounded-[18px] border border-line bg-card px-5 pb-5 pt-6 shadow-page">
      <p className="text-[15px] text-mist">
        Dari cerita: <span className="font-semibold text-charcoal">{storyTitle(story)}</span>
        {story.event_year ? ` · ${formatYear(story.event_year)}` : ''}
      </p>

      {story.summary && !editing ? (
        <blockquote className="lined-paper mt-3 rounded-[10px] px-2 font-hand text-[30px] leading-[40px] text-charcoal">
          “{story.summary}”
        </blockquote>
      ) : mode === 'keluarga' ? (
        <SummaryEditor
          story={story}
          onSaved={() => {
            setEditing(false);
            onChanged();
          }}
          onCancel={story.summary ? () => setEditing(false) : undefined}
        />
      ) : (
        <p className="mt-3 rounded-[12px] bg-paper px-4 py-3 text-[17px] text-mist">
          Menunggu keluarga menuliskan pelajarannya.
        </p>
      )}

      <button
        type="button"
        onClick={onListen}
        aria-pressed={playing}
        className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border-2 border-charcoal/80 text-[17px] font-bold text-charcoal transition hover:bg-charcoal/5"
      >
        <PlayIcon className="h-5 w-5" strokeWidth={2.5} />
        {playing ? 'Jeda rekaman' : 'Dengar rekaman asli'}
      </button>

      {mode === 'keluarga' && corrections.length > 0 && (
        <div className="mt-4 rounded-[14px] bg-terracotta/10 p-3">
          <p className="text-[15px] font-semibold text-terracotta">Eyang mengirim koreksi suara</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {corrections.map((c, i) => {
              const Icon = playingId === c.id ? Pause : Play;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onToggle(c.id, c.audio_url)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-card px-3.5 text-[15px] font-bold text-charcoal"
                >
                  <Icon className="h-4 w-4" strokeWidth={2.6} />
                  {playingId === c.id ? 'Jeda' : `Dengar koreksi ${corrections.length > 1 ? i + 1 : ''}`.trim()}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {story.summary && !editing && (
        <div className="mt-4">
          {story.summary_confirmed ? (
            <p className="flex items-center gap-2 text-[16px] font-semibold text-sage">
              <Check className="h-5 w-5" strokeWidth={3} /> Sudah diperiksa Eyang
            </p>
          ) : mode === 'eyang' ? (
            <>
              <p className="text-[16px] text-mist">Ditulis keluarga dari cerita Eyang. Mohon Eyang periksa.</p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <PrimaryButton onClick={confirm} disabled={confirming}>
                  {confirming ? 'Menyimpan…' : 'Sudah benar'}
                </PrimaryButton>
                <OutlineButton onClick={() => onCorrect?.(story)}>Perbaiki</OutlineButton>
              </div>
            </>
          ) : (
            <p className="text-[16px] text-mist">Menunggu Eyang memeriksa.</p>
          )}

          {mode === 'keluarga' && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-sage underline underline-offset-4"
            >
              <PencilLine className="h-4 w-4" /> Ubah kalimat
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}
    </article>
  );
}

/** Pelajaran hidup dari rekaman Eyang, dikelompokkan per nilai (tag). */
export function LessonsScreen({
  mode,
  stories,
  onRecordValue,
  onCorrect,
  correctionsFor,
  onChanged,
}: LessonsScreenProps) {
  const [valueId, setValueId] = useState(VALUE_CHIPS[0].id);
  const { playingId, toggle } = useAudioPlayer();

  const value = VALUE_CHIPS.find((v) => v.id === valueId) ?? VALUE_CHIPS[0];
  const lessons = stories.filter((s) => s.tag === value.id);

  const recordAction =
    mode === 'eyang' ? (
      <RecordButton onClick={() => onRecordValue(value)} icon={<Mic className="h-5 w-5" strokeWidth={2.4} />}>
        Rekam cerita tentang {value.label.toLowerCase()}
      </RecordButton>
    ) : (
      <PrimaryButton
        onClick={() => onRecordValue(value)}
        icon={<MessageCircleQuestion className="h-5 w-5" strokeWidth={2.4} />}
      >
        Minta cerita tentang {value.label.toLowerCase()}
      </PrimaryButton>
    );

  return (
    <Screen>
      <HandTitle
        title="Pelajaran hidup"
        subtitle={
          mode === 'eyang'
            ? 'Dirangkum keluarga dari cerita Eyang.'
            : 'Dengarkan cerita Eyang, lalu tuliskan pelajarannya dalam satu kalimat.'
        }
      />

      <div className="mt-5 flex flex-wrap gap-2.5" role="group" aria-label="Pilih nilai hidup">
        {VALUE_CHIPS.map((v) => (
          <Chip key={v.id} active={v.id === valueId} onClick={() => setValueId(v.id)}>
            {v.label}
          </Chip>
        ))}
      </div>

      <div className="mt-7 space-y-7">
        {lessons.length === 0 ? (
          <EmptyNote>Belum ada cerita tentang {value.label.toLowerCase()}.</EmptyNote>
        ) : (
          lessons.map((story) => (
            <LessonCard
              key={story.id}
              mode={mode}
              story={story}
              playingId={playingId}
              onToggle={toggle}
              onCorrect={onCorrect}
              corrections={correctionsFor?.(story) ?? []}
              onChanged={onChanged}
            />
          ))
        )}
        {recordAction}
      </div>
    </Screen>
  );
}
