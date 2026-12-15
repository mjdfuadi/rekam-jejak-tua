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

/** Layar proyektor punya alamat sendiri: ?view=layar (dua QR) dan ?view=pohon. Alamat lain = layar peserta. */
function parseViewFromUrl(): string | null {
  return typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('view');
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
  const view = parseViewFromUrl();
  if (view === 'layar') return <PresentationQR />;
  if (view === 'pohon') {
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
  const [session, setSession] = useState<SavedSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as SavedSession) : null;
    } catch {
      return null;
    }
  });
  // Splash tulisan tangan setiap kali ponsel membuka Tutur (scan QR / muat ulang).
  const [showSplash, setShowSplash] = useState<boolean>(true);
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
  };

  const handleLeave = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setSession(null);
    setUrlRole(null); // "Ganti peran": tawarkan semua peran, bukan hanya peran dari QR.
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

  // 2. Layar masuk: langsung sesuai QR (?role=), atau pilih peran bila dibuka tanpa QR
  return (
    <WelcomeRole
      initialRole={urlRole}
      onJoined={handleJoined}
    />
  );
}

export default App;