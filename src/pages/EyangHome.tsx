import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { BookOpen, CircleQuestionMark, Clock, House, MessageCircle } from 'lucide-react';
import type { Participant, VoiceStory } from '../types/archive';
import { uploadAndSaveVoiceStory } from '../lib/matchmaker';
import { decadePrompt, eyangJournalStories } from '../lib/tuturContent';
import { TuturNavbar, type NavItem } from '../components/tutur/TuturNavbar';
import { RecordScreen, type RecordRequest, type RecordResult } from '../components/tutur/RecordScreen';
import { TimelineScreen } from '../components/tutur/TimelineScreen';
import { LessonsScreen } from '../components/tutur/LessonsScreen';
import { FamilyTreeScreen } from '../components/tutur/FamilyTreeScreen';
import { StoryListScreen } from '../components/tutur/StoryListScreen';
import { PrimaryButton, Toast } from '../components/tutur/ui';
import { BerandaScreen } from './eyang/BerandaScreen';
import { TanyaScreen } from './eyang/TanyaScreen';

interface EyangHomeProps {
  participant: Participant;
  familyName: string;
  members: Participant[];
  stories: VoiceStory[];
  onLeave: () => void;
  onStorySaved: () => void;
}

type Tab = 'beranda' | 'linimasa' | 'pelajaran' | 'tanya';

type SubScreen =
  | { name: 'buku' }
  | { name: 'pohon' }
  | { name: 'anggota'; member: Participant }
  | { name: 'balasan' };

export function EyangHome({
  participant,
  familyName,
  members,
  stories,
  onLeave,
  onStorySaved,
}: EyangHomeProps) {
  const [tab, setTab] = useState<Tab>('beranda');
  const [sub, setSub] = useState<SubScreen | null>(null);
  const [record, setRecord] = useState<RecordRequest | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab, sub, record]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleMembers = useMemo(
    () => members.filter((m) => !m.display_name.includes('(Contoh Arsip)')),
    [members]
  );

  /** Penerima bawaan cerita Eyang: anggota muda yang paling baru bergabung. */
  const featuredYounger = useMemo(() => {
    const younger = visibleMembers.filter((m) => m.role !== 'eyang');
    return younger.length > 0 ? younger[younger.length - 1] : null;
  }, [visibleMembers]);

  const journal = useMemo(() => eyangJournalStories(stories), [stories]);

  /** Pertanyaan dari anak/cucu yang belum dijawab Eyang, terlama lebih dulu. */
  const pendingQuestions = useMemo(() => {
    const answered = new Set(
      stories.filter((s) => s.sender_role === 'eyang' && s.parent_story_id).map((s) => s.parent_story_id)
    );
    return stories
      .filter((s) => !s.parent_story_id && s.sender_role !== 'eyang' && s.topic === 'Tanya Eyang' && !answered.has(s.id))
      .reverse();
  }, [stories]);

  const familyReplies = useMemo(
    () => stories.filter((s) => s.parent_story_id && s.sender_role !== 'eyang'),
    [stories]
  );

  const storyById = useMemo(() => new Map(stories.map((s) => [s.id, s])), [stories]);

  const changeTab = (next: Tab) => {
    setTab(next);
    setSub(null);
  };

  const handleSave = async (result: RecordResult) => {
    if (!record) return;
    await uploadAndSaveVoiceStory({
      familyId: participant.family_id,
      senderId: participant.id,
      senderName: participant.display_name,
      senderRole: 'eyang',
      targetName: record.targetName !== undefined ? record.targetName : featuredYounger?.display_name ?? null,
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
    setToast('Cerita tersimpan. Terima kasih, Eyang.');
  };

  const startStory = () =>
    setRecord({ title: 'Pilih topik, atau bercerita bebas', chips: 'topics', askYear: true });

  const answerQuestion = (text: string, story: VoiceStory | null) =>
    setRecord({
      title: 'Jawab pertanyaan',
      prompt: text,
      promptLabel: story ? `Pertanyaan dari ${story.sender_name}` : 'Pertanyaan pembuka',
      topic: story ? 'Balasan' : 'Tanya Eyang',
      parentStoryId: story?.id ?? null,
      targetName: story?.sender_name ?? 'Anak & Cucu',
      // Jawaban mewarisi nilai & tahun dari pertanyaan (mis. "Minta Eyang bercerita tentang sabar").
      tag: story?.tag ?? null,
      eventYear: story?.event_year ?? null,
      askYear: true,
    });

  const respondToReply = (story: VoiceStory) =>
    setRecord({
      title: 'Tanggapi balasan',
      prompt: `Tanggapan untuk ${story.sender_name}`,
      promptLabel: story.question_prompt ? `“${story.question_prompt}”` : 'Balasan keluarga',
      topic: 'Balasan',
      parentStoryId: story.parent_story_id ?? story.id,
      targetName: story.sender_name,
    });

  const respondButton = (story: VoiceStory) => (
    <PrimaryButton
      size="sm"
      fit
      onClick={() => respondToReply(story)}
      icon={<MessageCircle className="h-5 w-5" strokeWidth={2.4} />}
    >
      Tanggapi
    </PrimaryButton>
  );

  const navItems: NavItem<Tab>[] = [
    { id: 'beranda', label: 'Beranda', icon: House },
    { id: 'linimasa', label: 'Linimasa', icon: Clock },
    { id: 'pelajaran', label: 'Pelajaran', icon: BookOpen },
    { id: 'tanya', label: 'Tanya', icon: CircleQuestionMark, badge: pendingQuestions.length },
  ];

  let screen: ReactNode;

  if (record) {
    screen = <RecordScreen request={record} onBack={() => setRecord(null)} onSave={handleSave} />;
  } else if (sub?.name === 'buku') {
    screen = (
      <StoryListScreen
        title="Buku Kenangan"
        subtitle="Semua cerita yang sudah Eyang rekam."
        stories={journal}
        emptyText="Belum ada rekaman. Ketuk Mulai bercerita di Beranda."
        onBack={() => setSub(null)}
      />
    );
  } else if (sub?.name === 'pohon') {
    screen = (
      <FamilyTreeScreen
        participant={participant}
        members={visibleMembers}
        stories={stories}
        familyName={familyName}
        onBack={() => setSub(null)}
        onOpenMember={(member) => setSub({ name: 'anggota', member })}
        onLeave={onLeave}
      />
    );
  } else if (sub?.name === 'anggota') {
    const member = sub.member;
    screen = (
      <StoryListScreen
        title={member.display_name}
        subtitle="Rekaman yang pernah dikirim."
        stories={stories.filter((s) => s.sender_id === member.id)}
        emptyText={`${member.display_name} belum mengirim rekaman.`}
        onBack={() => setSub({ name: 'pohon' })}
        renderAction={member.role === 'eyang' ? undefined : respondButton}
      />
    );
  } else if (sub?.name === 'balasan') {
    screen = (
      <StoryListScreen
        title="Balasan keluarga"
        subtitle="Tanggapan anak & cucu atas cerita Eyang."
        stories={familyReplies}
        emptyText="Belum ada balasan dari anak & cucu."
        onBack={() => setSub(null)}
        renderAction={respondButton}
        renderContext={(s) => {
          const parent = s.parent_story_id ? storyById.get(s.parent_story_id) : undefined;
          return parent?.question_prompt ? `Untuk cerita: ${parent.question_prompt}` : undefined;
        }}
      />
    );
  } else if (tab === 'linimasa') {
    screen = (
      <TimelineScreen
        stories={journal}
        subtitle="Semua cerita Eyang, tersusun menurut tahun."
        emptyDecadeLabel="Ceritakan masa ini"
        onEmptyDecade={(decade) =>
          setRecord({
            title: `Tahun ${decade}an`,
            prompt: decadePrompt(decade),
            topic: 'Perjalanan Eyang',
            eventYear: decade,
          })
        }
      />
    );
  } else if (tab === 'pelajaran') {
    screen = (
      <LessonsScreen
        mode="eyang"
        stories={journal}
        onChanged={onStorySaved}
        onRecordValue={(value) =>
          setRecord({
            title: `Cerita tentang ${value.label.toLowerCase()}`,
            prompt: value.prompt,
            topic: 'Pelajaran Hidup',
            tag: value.id,
            askYear: true,
          })
        }
        onCorrect={(story) =>
          setRecord({
            title: 'Perbaiki pelajaran',
            prompt: 'Bagaimana seharusnya pelajaran ini dituliskan?',
            promptLabel: story.summary ? `“${story.summary}”` : 'Pelajaran',
            topic: 'Balasan',
            parentStoryId: story.id,
            targetName: null,
          })
        }
      />
    );
  } else if (tab === 'tanya') {
    screen = (
      <TanyaScreen
        questions={pendingQuestions}
        replyCount={familyReplies.length}
        onAnswer={answerQuestion}
        onOpenReplies={() => setSub({ name: 'balasan' })}
      />
    );
  } else {
    screen = (
      <BerandaScreen
        displayName={participant.display_name}
        familyName={familyName}
        pendingCount={pendingQuestions.length}
        storyCount={journal.length}
        onStartStory={startStory}
        onOpenQuestions={() => changeTab('tanya')}
        onOpenBuku={() => setSub({ name: 'buku' })}
        onOpenPohon={() => setSub({ name: 'pohon' })}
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
