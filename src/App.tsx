import { useEffect, useState, useCallback } from 'react';
import { supabase } from './lib/supabaseClient';
import type { FamilyRole, Participant, VoiceStory } from './types/archive';
import { WelcomeRole } from './pages/WelcomeRole';
import { EyangHome } from './pages/EyangHome';
import { FamilyFeed } from './pages/FamilyFeed';
import { PresentationQR } from './pages/PresentationQR';

interface SavedSession {
  participant: Participant;
  familyName: string;
}

const SESSION_KEY = 'rjt_active_session_v1';

function parseRoleFromUrl(): FamilyRole | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('role');
  if (param === 'eyang' || param === 'anak' || param === 'cucu') return param;
  return null;
}

export function App() {
  const [urlRole, setUrlRole] = useState<FamilyRole | null>(() => parseRoleFromUrl());
  const [showQRBoard, setShowQRBoard] = useState<boolean>(() => !parseRoleFromUrl());
  const [session, setSession] = useState<SavedSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as SavedSession) : null;
    } catch {
      return null;
    }
  });

  const [members, setMembers] = useState<Participant[]>([]);
  const [stories, setStories] = useState<VoiceStory[]>([]);

  const fetchFamilyData = useCallback(async (familyId: string) => {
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

    if (membersRes.data) setMembers(membersRes.data as Participant[]);
    if (storiesRes.data) setStories(storiesRes.data as VoiceStory[]);
  }, []);

  useEffect(() => {
    if (!session) return;
    const familyId = session.participant.family_id;
    fetchFamilyData(familyId);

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
          fetchFamilyData(familyId);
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
          fetchFamilyData(familyId);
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
          onStorySaved={() => fetchFamilyData(session.participant.family_id)}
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
        onStorySaved={() => fetchFamilyData(session.participant.family_id)}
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