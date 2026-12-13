import type { ReactNode } from 'react';
import { Check, Clock3, MessageCircleQuestion, Pause, Play } from 'lucide-react';
import type { FamilyRole, VoiceStory } from '../../types/archive';
import { useAudioPlayer } from '../../hooks/useAudioPlayer';
import { greetingForNow, ROLE_NOUN } from '../../lib/tuturContent';
import { StoryCard } from '../../components/tutur/StoryCard';
import { EmptyNote, Page, PrimaryButton, Screen, SectionLabel } from '../../components/tutur/ui';

interface MyQuestion {
  question: VoiceStory;
  answer: VoiceStory | null;
}

interface BerandaKeluargaProps {
  displayName: string;
  role: FamilyRole;
  familyName: string;
  eyangName: string;
  myQuestions: MyQuestion[];
  latestStories: VoiceStory[];
  contextFor: (story: VoiceStory) => string | undefined;
  onAsk: () => void;
  renderAction: (story: VoiceStory) => ReactNode;
  renderFooter: (story: VoiceStory) => ReactNode;
}

export function BerandaKeluarga({
  displayName,
  role,
  familyName,
  eyangName,
  myQuestions,
  latestStories,
  contextFor,
  onAsk,
  renderAction,
  renderFooter,
}: BerandaKeluargaProps) {
  const { playingId, toggle } = useAudioPlayer();

  return (
    <Screen>
      <p className="text-[16px] font-medium text-mist">
        Ruang {familyName} · {ROLE_NOUN[role]}
      </p>
      <h1 className="mt-1 font-hand text-[46px] font-bold leading-[1] text-charcoal">
        {greetingForNow()}, {displayName}
      </h1>

      <Page tape className="mt-7 pt-7">
        <p className="font-hand text-[32px] leading-[1.1] text-charcoal">
          Ada yang ingin kamu tanyakan ke {eyangName}?
        </p>
        <p className="mt-2 text-[17px] text-mist">
          Tulis pertanyaannya, lalu rekam suaramu. {eyangName} bisa menjawab kapan pun siap.
        </p>
        <PrimaryButton
          className="mt-5"
          onClick={onAsk}
          icon={<MessageCircleQuestion className="h-5 w-5" strokeWidth={2.4} />}
        >
          Tanya {eyangName}
        </PrimaryButton>
      </Page>

      {myQuestions.length > 0 && (
        <section className="mt-8">
          <SectionLabel>Pertanyaanmu</SectionLabel>
          <ul className="mt-3 space-y-3">
            {myQuestions.map(({ question, answer }) => {
              const Icon = answer && playingId === answer.id ? Pause : Play;
              return (
                <li key={question.id} className="rounded-[14px] border border-line bg-card p-4 shadow-page">
                  <p className="font-hand text-[26px] leading-[1.1] text-charcoal">{question.question_prompt}</p>
                  {answer ? (
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-sage">
                        <Check className="h-4 w-4" strokeWidth={3} /> Sudah dijawab
                      </span>
                      <button
                        type="button"
                        onClick={() => toggle(answer.id, answer.audio_url)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border-2 border-charcoal/80 px-3.5 text-[15px] font-bold text-charcoal"
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.6} />
                        {playingId === answer.id ? 'Jeda' : 'Dengar jawaban'}
                      </button>
                    </div>
                  ) : (
                    <p className="mt-2 inline-flex items-center gap-1 text-[15px] text-mist">
                      <Clock3 className="h-4 w-4" /> Menunggu jawaban {eyangName}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <SectionLabel>Cerita terbaru dari {eyangName}</SectionLabel>
        <div className="mt-3">
          {latestStories.length === 0 ? (
            <EmptyNote>Belum ada cerita. Kirim pertanyaan pertama untuk {eyangName}!</EmptyNote>
          ) : (
            <ul className="space-y-5">
              {latestStories.map((story) => (
                <li key={story.id}>
                  <StoryCard
                    story={story}
                    playing={playingId === story.id}
                    onListen={() => toggle(story.id, story.audio_url)}
                    action={renderAction(story)}
                    footer={renderFooter(story)}
                    context={contextFor(story)}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Screen>
  );
}
