import type { ReactNode } from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import type { VoiceStory } from '../../types/archive';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { DECADES, decadeOf, formatYear, labelForTag, storyTitle } from '../../lib/tuturContent';
import { HandTitle, Screen } from './ui';

interface TimelineScreenProps {
  /** Rekaman Eyang (lihat `eyangJournalStories`). */
  stories: VoiceStory[];
  subtitle: string;
  /** Label tautan untuk dekade kosong, mis. "Ceritakan masa ini". */
  emptyDecadeLabel: string;
  onEmptyDecade: (decade: number) => void;
  /** Konten tambahan per cerita (mis. editor tahun untuk keluarga). */
  renderFooter?: (story: VoiceStory) => ReactNode;
}

function TimelineEntry({
  story,
  playing,
  onListen,
  footer,
}: {
  story: VoiceStory;
  playing: boolean;
  onListen: () => void;
  footer?: ReactNode;
}) {
  const Icon = playing ? Pause : Play;
  const tag = labelForTag(story.tag);
  const meta = [story.event_year ? formatYear(story.event_year) : null, tag].filter(Boolean).join(' · ');

  return (
    <li className="rounded-[14px] border border-line bg-card p-4 shadow-page">
      {meta && <p className="text-[14px] text-mist">{meta}</p>}
      <p className="text-[19px] font-semibold leading-snug text-charcoal">{storyTitle(story)}</p>
      <button
        type="button"
        onClick={onListen}
        aria-pressed={playing}
        className="mt-3 inline-flex min-h-[48px] items-center gap-1.5 rounded-full border-2 border-charcoal/80 px-4 text-[16px] font-bold text-charcoal transition hover:bg-charcoal/5"
      >
        <Icon className="h-4 w-4" strokeWidth={2.6} />
        {playing ? 'Jeda' : 'Dengar'}
      </button>
      {footer && <div>{footer}</div>}
    </li>
  );
}

/** Linimasa nyata: cerita Eyang dikelompokkan per dekade, dari yang terlama. */
export function TimelineScreen({
  stories,
  subtitle,
  emptyDecadeLabel,
  onEmptyDecade,
  renderFooter,
}: TimelineScreenProps) {
  const { playingId, toggle } = useAudioPlayer();

  const dated = stories
    .filter((s) => s.event_year != null)
    .sort((a, b) => (a.event_year ?? 0) - (b.event_year ?? 0));
  const undated = stories.filter((s) => s.event_year == null);

  const decades = Array.from(
    new Set([...DECADES, ...dated.map((s) => decadeOf(s.event_year as number))])
  ).sort((a, b) => a - b);

  const entry = (story: VoiceStory) => (
    <TimelineEntry
      key={story.id}
      story={story}
      playing={playingId === story.id}
      onListen={() => toggle(story.id, story.audio_url)}
      footer={renderFooter?.(story)}
    />
  );

  return (
    <Screen>
      <HandTitle title="Linimasa Eyang" subtitle={subtitle} />

      <ol className="mt-7">
        {decades.map((decade, i) => {
          const inDecade = dated.filter((s) => decadeOf(s.event_year as number) === decade);
          const isLast = i === decades.length - 1;
          const filled = inDecade.length > 0;
          return (
            <li key={decade} className="relative pb-6 pl-10">
              {!isLast && (
                <span aria-hidden="true" className="absolute bottom-0 left-[11px] top-5 w-[2px] bg-line" />
              )}
              <span
                aria-hidden="true"
                className={`absolute left-[4px] top-[12px] h-4 w-4 rounded-full border-[3px] ${
                  filled ? 'border-pine bg-pine' : 'border-line bg-cream'
                }`}
              />
              <div className="flex items-baseline gap-2">
                <h2 className={`font-hand font-bold leading-none ${filled ? 'text-[36px] text-charcoal' : 'text-[30px] text-mist'}`}>
                  {decade}an
                </h2>
                {filled && <span className="text-[16px] text-mist">· {inDecade.length} cerita</span>}
              </div>

              {filled ? (
                <ul className="mt-3 space-y-3">{inDecade.map(entry)}</ul>
              ) : (
                <button
                  type="button"
                  onClick={() => onEmptyDecade(decade)}
                  className="mt-1 inline-flex min-h-[44px] items-center gap-1 text-[16px] font-semibold text-pine"
                >
                  {emptyDecadeLabel}
                  <ChevronRight className="h-4 w-4" strokeWidth={2.6} />
                </button>
              )}
            </li>
          );
        })}
      </ol>

      {undated.length > 0 && (
        <section className="mt-4">
          <h2 className="font-hand text-[30px] font-bold text-mist">Tahun belum diisi</h2>
          <ul className="mt-3 space-y-3">{undated.map(entry)}</ul>
        </section>
      )}
    </Screen>
  );
}
