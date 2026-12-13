import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BookOpen, Clock, House, MessageCircle, Users } from 'lucide-react';
import type { Participant, VoiceStory } from '../types/archive';
import { uploadAndSaveVoiceStory } from '../lib/matchmaker';
import { decadePrompt, eyangJournalStories, storyTitle } from '../lib/tuturContent';
import { TuturNavbar, type NavItem } from '../components/tutur/TuturNavbar';
import { RecordScreen, type RecordRequest, type RecordResult } from '../components/tutur/RecordScreen';
import { TimelineScreen } from '../components/tutur/TimelineScreen';
import { LessonsScreen } from '../components/tutur/LessonsScreen';
import { FamilyTreeScreen } from '../components/tutur/FamilyTreeScreen';
import { StoryListScreen } from '../components/tutur/StoryListScreen';
import { YearEditor } from '../components/tutur/StoryCard';
import { PrimaryButton, Toast } from '../components/tutur/ui';
import { BerandaKeluarga } from './keluarga/BerandaKeluarga';

interface FamilyFeedProps {
  participant: Participant;
  familyName: string;
  members: Participant[];
  stories: VoiceStory[];
  onLeave: () => void;
  onStorySaved: () => void;
}

type Tab = 'beranda' | 'linimasa' | 'pelajaran' | 'keluarga';

/** Aplikasi untuk anak & cucu (QR "Keluarga"). */
export function FamilyFeed({ participant, familyName, members, stories, onLeave, onStorySaved }: FamilyFeedProps) {
  const [tab, setTab] = useState<Tab>('beranda');
  const [member, setMember] = useState<Participant | null>(null);
  const [record, setRecord] = useState<RecordRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, member, record]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleMembers = useMemo(
    () => members.filter((m) => !m.display_name.includes('(Contoh Arsip)')),
    [members]
  );
  const eyangName =
    visibleMembers.find((m) => m.role === 'eyang')?.display_name ??
    stories.find((s) => s.sender_role === 'eyang')?.sender_name ??
    'Eyang';

  const journal = useMemo(() => eyangJournalStories(stories), [stories]);
  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const myQuestions = useMemo(
    () =>
      stories
        .filter((s) => s.sender_id === participant.id && s.topic === 'Tanya Eyang' && !s.parent_story_id)
        .map((question) => ({
          question,
          answer: stories.find((s) => s.parent_story_id === question.id && s.sender_role === 'eyang') ?? null,
        })),
    [stories, participant.id]
  );

  const changeTab = (next: Tab) => {
    setTab(next);
    setMember(null);
  };

  const handleSave = async (result: RecordResult) => {
    if (!record) return;
    await uploadAndSaveVoiceStory({
      familyId: participant.family_id,
      senderId: participant.id,
      senderName: participant.display_name,
      senderRole: participant.role,
      targetName: record.targetName !== undefined ? record.targetName : eyangName,
      topic: result.topic,
      questionPrompt: result.prompt,
      audioBlob: result.audioBlob,
      durationSec: result.durationSec,
      parentStoryId: record.parentStoryId ?? null,
      eventYear: result.eventYear,
      tag: result.tag,
    });
    onStorySaved();
    setRecord(null);
    setToast(record.topic === 'Tanya Eyang' ? `Pertanyaan terkirim ke ${eyangName}.` : 'Balasan terkirim.');
  };

  const ask = (prefill = '', extra: Partial<RecordRequest> = {}) =>
    setRecord({
      title: `Tanya ${eyangName}`,
      editablePrompt: true,
      prompt: prefill,
      promptLabel: `Pertanyaanmu untuk ${eyangName}`,
      topic: 'Tanya Eyang',
      ...extra,
    });

  const reply = (story: VoiceStory) =>
    setRecord({
      title: 'Balas cerita',
      editablePrompt: true,
      prompt: '',
      promptLabel: `Pesan untuk cerita “${storyTitle(story)}”`,
      promptPlaceholder: `Terima kasih sudah bercerita, ${eyangName}…`,
      topic: 'Balasan',
      parentStoryId: story.id,
      targetName: story.sender_name,
    });

  const replyButton = (story: VoiceStory) => (
    <PrimaryButton
      size="sm"
      fit
      onClick={() => reply(story)}
      icon={<MessageCircle className="h-5 w-5" strokeWidth={2.4} />}
    >
      Balas
    </PrimaryButton>
  );

  const yearEditor = (story: VoiceStory) => <YearEditor story={story} onSaved={onStorySaved} />;

  const contextFor = (story: VoiceStory) => {
    const parent = story.parent_story_id ? storyById.get(story.parent_story_id) : undefined;
    return parent && parent.sender_role !== 'eyang' ? `Menjawab pertanyaan ${parent.sender_name}` : undefined;
  };

  const navItems: NavItem<Tab>[] = [
    { id: 'beranda', label: 'Beranda', icon: House },
    { id: 'linimasa', label: 'Linimasa', icon: Clock },
    { id: 'pelajaran', label: 'Pelajaran', icon: BookOpen },
    { id: 'keluarga', label: 'Keluarga', icon: Users },
  ];

  let screen: ReactNode;

  if (record) {
    screen = <RecordScreen request={record} onBack={() => setRecord(null)} onSave={handleSave} />;
  } else if (member) {
    screen = (
      <StoryListScreen
        title={member.display_name}
        subtitle="Rekaman yang pernah dikirim."
        stories={stories.filter((s) => s.sender_id === member.id)}
        emptyText={`${member.display_name} belum mengirim rekaman.`}
        onBack={() => setMember(null)}
        renderAction={member.role === 'eyang' ? replyButton : undefined}
      />
    );
  } else if (tab === 'linimasa') {
    screen = (
      <TimelineScreen
        stories={journal}
        subtitle={`Cerita ${eyangName} menurut tahun. Bantu lengkapi tahunnya.`}
        emptyDecadeLabel={`Minta ${eyangName} bercerita`}
        onEmptyDecade={(decade) => ask(decadePrompt(decade), { eventYear: decade })}
        renderFooter={yearEditor}
      />
    );
  } else if (tab === 'pelajaran') {
    screen = (
      <LessonsScreen
        mode="keluarga"
        stories={journal}
        onChanged={onStorySaved}
        onRecordValue={(value) => ask(value.prompt, { tag: value.id })}
        correctionsFor={(story) =>
          stories.filter((s) => s.parent_story_id === story.id && s.sender_role === 'eyang')
        }
      />
    );
  } else if (tab === 'keluarga') {
    screen = (
      <FamilyTreeScreen
        participant={participant}
        members={visibleMembers}
        stories={stories}
        familyName={familyName}
        onOpenMember={setMember}
        onLeave={onLeave}
      />
    );
  } else {
    screen = (
      <BerandaKeluarga
        displayName={participant.display_name}
        role={participant.role}
        familyName={familyName}
        eyangName={eyangName}
        myQuestions={myQuestions}
        latestStories={journal.slice(0, 5)}
        contextFor={contextFor}
        onAsk={() => ask()}
        renderAction={replyButton}
        renderFooter={yearEditor}
      />
    );
  }

  return (
    <div className="min-h-screen">
      {screen}
      {!record && <TuturNavbar items={navItems} active={tab} onChange={changeTab} />}
      <Toast message={toast} />
    </div>
  );
}
