import { useState, type FormEvent, type ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import type { VoiceStory } from '../../types/archive';
import { updateStoryYear } from '../../lib/matchmaker';
import { formatDuration, formatYear, labelForTag, storyTitle } from '../../lib/tuturContent';
import { ListenButton, Page } from './ui';

interface StoryCardProps {
  story: VoiceStory;
  playing: boolean;
  onListen: () => void;
  /** Tombol tambahan di samping "Dengar". */
  action?: ReactNode;
  /** Konten tambahan di bawah kartu (mis. editor tahun). */
  footer?: ReactNode;
  /** Kalimat pembuka, mis. "Menjawab Rina". */
  context?: string;
}

export function StoryCard({ story, playing, onListen, action, footer, context }: StoryCardProps) {
  const tagLabel = labelForTag(story.tag);
  const meta = [
    story.sender_name,
    story.event_year ? formatYear(story.event_year) : null,
    formatDuration(story.duration_sec),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Page>
      <div className="flex flex-wrap items-center gap-2">
        {tagLabel && (
          <span className="rounded-full bg-paper px-3 py-1 text-[14px] font-semibold text-charcoal">{tagLabel}</span>
        )}
        <span className="text-[15px] text-mist">{meta}</span>
      </div>
      {context && <p className="mt-2 text-[15px] text-mist">{context}</p>}
      <p className="mt-2 font-hand text-[28px] leading-[1.15] text-charcoal">{storyTitle(story)}</p>

      {story.summary && (
        <p className="mt-3 border-l-4 border-sage/50 pl-3 text-[17px] italic leading-snug text-charcoal">
          “{story.summary}”
          {story.summary_confirmed && (
            <span className="ml-1 not-italic text-[14px] font-semibold text-sage"> ✓ diperiksa Eyang</span>
          )}
        </p>
      )}

      {story.correction_note && (
        <p className="mt-3 rounded-[12px] bg-paper px-3 py-2 text-[15px] text-charcoal">
          Catatan keluarga: {story.correction_note}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        <ListenButton compact playing={playing} onClick={onListen} />
        {action}
      </div>
      {footer}
    </Page>
  );
}

const maxYear = new Date().getFullYear();

/** Keluarga melengkapi atau memperbaiki tahun kejadian cerita. */
export function YearEditor({ story, onSaved }: { story: VoiceStory; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(story.event_year ? String(story.event_year) : '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const year = Number(value);
    if (!Number.isInteger(year) || year < 1900 || year > maxYear) {
      setError(`Isi tahun antara 1900 dan ${maxYear}.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await updateStoryYear(story.id, year);
      setOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan tahun.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-sage underline underline-offset-4"
      >
        <CalendarDays className="h-4 w-4" />
        {story.event_year ? 'Ubah tahun' : 'Isi tahun'}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 rounded-[14px] bg-paper p-3">
      <label htmlFor={`year-${story.id}`} className="block text-[15px] font-medium text-charcoal">
        Tahun kejadian
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id={`year-${story.id}`}
          type="number"
          inputMode="numeric"
          min={1900}
          max={maxYear}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="1972"
          className="w-28 rounded-[10px] border border-line bg-card px-3 py-2 text-[17px] focus:border-sage focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-[10px] bg-sage px-4 text-[16px] font-bold text-white disabled:opacity-50"
        >
          {saving ? 'Menyimpan…' : 'Simpan'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="px-2 text-[15px] text-mist">
          Batal
        </button>
      </div>
      {error && <p className="mt-2 text-[14px] text-terracotta">{error}</p>}
    </form>
  );
}
