import { lazy, Suspense, useEffect, useState, useCallback } from 'react';
import { supabase } from './lib/supabaseClient';
import type { Participant, VoiceStory } from './types/archive';
import { WelcomeRole, type EntryRole } from './pages/WelcomeRole';
import { EyangHome } from './pages/EyangHome';
import { FamilyFeed } from './pages/FamilyFeed';
import { PresentationQR } from './pages/PresentationQR';
import { SplashTutur } from './components/tutur/SplashTutur';

// Pohon 3D hanya diunduh di layar proyektor, bukan di ponsel peserta.
const TreeView = lazy(() => import('./pages/TreeView'));

function isTreeView(): boolean {
  return typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('view') === 'pohon';
}

interface SavedSession {
  participant: Participant;
  familyName: string;
}

const SESSION_KEY = 'tutur_session_v1';

/** QR "Eyang" → ?role=eyang, QR "Keluarga" → ?role=keluarga (tautan lama anak/cucu tetap jalan). */
function parseRoleFromUrl(): EntryRole | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('role');
  if (param === 'eyang') return 'eyang';
  if (param === 'keluarga' || param === 'anak' || param === 'cucu') return 'keluarga';
  return null;
}

export function App() {
  if (isTreeView()) {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 flex items-center justify-center bg-[#04121b] font-hand text-[40px] text-[#eaffd2]">
            Menumbuhkan pohon…
          </div>
        }
      >
        <TreeView />
      </Suspense>
    );
  }
  return <RoleApp />;
}

function RoleApp() {
  const [urlRole, setUrlRole] = useState<EntryRole | null>(() => parseRoleFromUrl());
  const [showQRBoard, setShowQRBoard] = useState<boolean>(() => !parseRoleFromUrl());
  const [session, setSession] = useState<SavedSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as SavedSession) : null;
    } catch {
      return null;
    }
  });
  // Splash tulisan tangan setiap kali ponsel membuka Tutur (scan QR / muat ulang),
  // tetapi tidak di layar presentasi.
  const [showSplash, setShowSplash] = useState<boolean>(() => Boolean(parseRoleFromUrl() || session));
  const finishSplash = useCallback(() => setShowSplash(false), []);

  const [members, setMembers] = useState<Participant[]>([]);
  const [stories, setStories] = useState<VoiceStory[]>([]);

  const fetchFamilyData = useCallback(async (familyId: string, participantId?: string) => {
    const [membersRes, storiesRes] = await Promise.all([
      supabase
        .from('participants')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: true }),
      supabase
        .from('voice_stories')
        .select('*')
        .eq('family_id', familyId)
        .order('created_at', { ascending: false }),
    ]);

    // Keluarga ini sudah dihapus admin (reset demo): kembali ke layar masuk.
    if (membersRes.data && participantId && !membersRes.data.some((m) => m.id === participantId)) {
      sessionStorage.removeItem(SESSION_KEY);
      setSession(null);
      setMembers([]);
      setStories([]);
      return;
    }
    if (membersRes.data) setMembers(membersRes.data as Participant[]);
    if (storiesRes.data) setStories(storiesRes.data as VoiceStory[]);
  }, []);

  useEffect(() => {
    if (!session) return;
    const familyId = session.participant.family_id;
    const participantId = session.participant.id;
    fetchFamilyData(familyId, participantId);

    // Dengarkan perubahan cerita suara & anggota baru secara real-time
    const channel = supabase
      .channel(`family-room-${familyId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'voice_stories',
          filter: `family_id=eq.${familyId}`,
        },
        () => {
          fetchFamilyData(familyId, participantId);
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'participants',
          filter: `family_id=eq.${familyId}`,
        },
        () => {
          fetchFamilyData(familyId, participantId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session, fetchFamilyData]);

  const handleJoined = (participant: Participant, familyName: string) => {
    const nextSession = { participant, familyName };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    setSession(nextSession);
    setShowQRBoard(false);
  };

  const handleLeave = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setMembers([]);
    setStories([]);
  };

  if (showSplash) {
    return <SplashTutur onDone={finishSplash} />;
  }

  // 1. Jika user sudah bergabung ke ruang keluarga
  if (session) {
    if (session.participant.role === 'eyang') {
      return (
        <EyangHome
          participant={session.participant}
          familyName={session.familyName}
          members={members}
          stories={stories}
          onLeave={handleLeave}
          onStorySaved={() => fetchFamilyData(session.participant.family_id, session.participant.id)}
        />
      );
    }

    return (
      <FamilyFeed
        participant={session.participant}
        familyName={session.familyName}
        members={members}
        stories={stories}
        onLeave={handleLeave}
        onStorySaved={() => fetchFamilyData(session.participant.family_id, session.participant.id)}
      />
    );
  }

  // 2. Jika dibuka dari layar proyektor tanpa parameter ?role=
  if (showQRBoard) {
    return (
      <PresentationQR
        onSelectRoleDirect={(selectedRole) => {
          setUrlRole(selectedRole);
          setShowQRBoard(false);
          setShowSplash(true);
        }}
      />
    );
  }

  // 3. Layar masuk cepat setelah scan QR (?role=eyang / anak / cucu)
  return (
    <WelcomeRole
      initialRole={urlRole}
      onJoined={handleJoined}
      onOpenQRBoard={() => setShowQRBoard(true)}
    />
  );
}

export default App;