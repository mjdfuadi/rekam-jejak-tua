import type { ReactNode } from 'react';
import type { VoiceStory } from '../../types/archive';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { StoryCard } from './StoryCard';
import { BackLink, EmptyNote, HandTitle, Screen } from './ui';

interface StoryListScreenProps {
  title: string;
  subtitle?: string;
  stories: VoiceStory[];
  emptyText: string;
  onBack?: () => void;
  /** Konten di atas daftar (mis. tombol rekam). */
  header?: ReactNode;
  renderAction?: (story: VoiceStory) => ReactNode;
  renderFooter?: (story: VoiceStory) => ReactNode;
  renderContext?: (story: VoiceStory) => string | undefined;
}

/** Daftar halaman jurnal: Buku Kenangan, cerita per anggota, balasan keluarga. */
export function StoryListScreen({
  title,
  subtitle,
  stories,
  emptyText,
  onBack,
  header,
  renderAction,
  renderFooter,
  renderContext,
}: StoryListScreenProps) {
  const { playingId, toggle } = useAudioPlayer();

  return (
    <Screen>
      {onBack && <BackLink onClick={onBack} />}
      <HandTitle className={onBack ? 'mt-6' : ''} title={title} subtitle={subtitle} />
      {header && <div className="mt-5">{header}</div>}

      <div className="mt-6">
        {stories.length === 0 ? (
          <EmptyNote>{emptyText}</EmptyNote>
        ) : (
          <ul className="space-y-5">
            {stories.map((story) => (
              <li key={story.id}>
                <StoryCard
                  story={story}
                  playing={playingId === story.id}
                  onListen={() => toggle(story.id, story.audio_url)}
                  action={renderAction?.(story)}
                  footer={renderFooter?.(story)}
                  context={renderContext?.(story)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Screen>
  );
}
