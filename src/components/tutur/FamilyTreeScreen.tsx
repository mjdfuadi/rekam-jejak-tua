import { useState } from 'react';
import { LogOut, UserPlus } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Participant, VoiceStory } from '../../types/archive';
import { buildLineage } from '../../lib/lineage';
import { BackLink, Chip, EmptyNote, HandTitle, ListRow, Page, PrimaryButton, Screen, SectionLabel } from './ui';

type InviteRole = 'eyang' | 'keluarga';

interface FamilyTreeScreenProps {
  participant: Participant;
  members: Participant[];
  stories: VoiceStory[];
  familyName: string;
  onBack?: () => void;
  onOpenMember: (member: Participant) => void;
  onLeave: () => void;
}

const ORDINALS = ['pertama', 'kedua', 'ketiga', 'keempat', 'kelima', 'keenam'];

export function FamilyTreeScreen({
  participant,
  members,
  stories,
  familyName,
  onBack,
  onOpenMember,
  onLeave,
}: FamilyTreeScreenProps) {
  const [showInvite, setShowInvite] = useState(false);
  const [inviteRole, setInviteRole] = useState<InviteRole>(
    participant.role === 'eyang' ? 'keluarga' : 'eyang'
  );

  const countFor = (m: Participant) => stories.filter((s) => s.sender_id === m.id).length;
  const lineage = buildLineage(members);
  const nameById = new Map(members.map((m) => [m.id, m.display_name]));
  const cucuLabel = (m: Participant) => {
    const parentId = lineage.parentOf.get(m.id);
    const parentName = parentId ? nameById.get(parentId) : undefined;
    return parentName ? `Cucu · anak dari ${parentName}` : 'Cucu';
  };
  const you = (m: Participant) => (m.id === participant.id ? ' (Anda)' : '');

  const groups: { label: string; people: Participant[]; describe: (i: number, m: Participant) => string }[] = [
    {
      label: participant.role === 'eyang' ? 'Pasangan' : 'Eyang',
      people: members.filter((m) => m.role === 'eyang' && (participant.role !== 'eyang' || m.id !== participant.id)),
      describe: () => 'Eyang',
    },
    {
      label: 'Anak',
      people: members.filter((m) => m.role === 'anak'),
      describe: (i) => (ORDINALS[i] ? `Anak ${ORDINALS[i]}` : 'Anak'),
    },
    {
      label: 'Cucu',
      people: members.filter((m) => m.role === 'cucu'),
      describe: (_i, m) => cucuLabel(m),
    },
  ];

  const inviteUrl = typeof window !== 'undefined' ? `${window.location.origin}/?role=${inviteRole}` : '';

  return (
    <Screen>
      {onBack && <BackLink onClick={onBack} />}
      <HandTitle
        className={onBack ? 'mt-6' : ''}
        title="Pohon Keluarga"
        subtitle={`Anggota ${familyName} yang sudah bergabung.`}
      />

      <PrimaryButton
        className="mt-5"
        onClick={() => setShowInvite((v) => !v)}
        aria-expanded={showInvite}
        icon={<UserPlus className="h-5 w-5" strokeWidth={2.4} />}
      >
        Undang anggota keluarga
      </PrimaryButton>

      {showInvite && (
        <Page className="mt-4 text-center">
          <p className="text-[17px] text-charcoal">Arahkan kamera HP keluarga ke kode ini.</p>
          <div className="mt-4 flex justify-center gap-2.5">
            <Chip active={inviteRole === 'eyang'} onClick={() => setInviteRole('eyang')}>
              Eyang
            </Chip>
            <Chip active={inviteRole === 'keluarga'} onClick={() => setInviteRole('keluarga')}>
              Keluarga
            </Chip>
          </div>
          <div className="mx-auto mt-4 inline-block rounded-[16px] border border-line bg-white p-3">
            <QRCodeSVG value={inviteUrl} size={180} fgColor="#2C2825" />
          </div>
          <p className="mt-2 text-[14px] text-mist">
            Anggota baru dipasangkan otomatis ke ruang keluarga yang masih punya tempat.
          </p>
        </Page>
      )}

      {groups.map((group) => (
        <section key={group.label} className="mt-7">
          <SectionLabel>{group.label}</SectionLabel>
          {group.people.length === 0 ? (
            <div className="mt-2">
              <EmptyNote>Belum ada yang bergabung.</EmptyNote>
            </div>
          ) : (
            group.people.map((m, i) => (
              <ListRow
                key={m.id}
                title={`${m.display_name}${you(m)}`}
                subtitle={`${group.describe(i, m)} · ${countFor(m)} rekaman`}
                onClick={() => onOpenMember(m)}
              />
            ))
          )}
        </section>
      ))}

      <button
        type="button"
        onClick={onLeave}
        className="mt-10 inline-flex min-h-[48px] items-center gap-2 text-[16px] text-mist underline underline-offset-4 hover:text-charcoal"
      >
        <LogOut className="h-4 w-4" />
        Keluar / ganti peran
      </button>
    </Screen>
  );
}
