import type { FamilyGroup, FamilyId, Participant } from '../types/santa';

export const FAMILY_GROUPS: FamilyGroup[] = [
  { id: 1, name: 'Family 1', accentColor: '#F4C553', badgeBg: 'rgba(244, 197, 83, 0.16)' },
  { id: 2, name: 'Family 2', accentColor: '#E85D75', badgeBg: 'rgba(232, 93, 117, 0.16)' },
  { id: 3, name: 'Family 3', accentColor: '#5ED3A4', badgeBg: 'rgba(94, 211, 164, 0.16)' },
  { id: 4, name: 'Family 4', accentColor: '#78B7F5', badgeBg: 'rgba(120, 183, 245, 0.16)' },
  { id: 5, name: 'Family 5', accentColor: '#C59BF5', badgeBg: 'rgba(197, 155, 245, 0.16)' },
];

export const FAMILY_MAP: Record<FamilyId, FamilyGroup> = {
  1: FAMILY_GROUPS[0],
  2: FAMILY_GROUPS[1],
  3: FAMILY_GROUPS[2],
  4: FAMILY_GROUPS[3],
  5: FAMILY_GROUPS[4],
};

interface SeedMember {
  id: string;
  name: string;
  familyId: FamilyId;
  bgStart: string;
  bgEnd: string;
  sweater: string;
  hatColor: string;
  skinTone: string;
  hairColor: string;
  accessory: 'santaHat' | 'beanie' | 'antlers' | 'holly' | 'scarf';
}

const SEED_MEMBERS: SeedMember[] = [
  { id: 'p-01', name: 'Giles', familyId: 2, bgStart: '#1D3557', bgEnd: '#0F1C33', sweater: '#B91C1C', hatColor: '#DC2626', skinTone: '#F1C6A7', hairColor: '#4A3728', accessory: 'santaHat' },
  { id: 'p-02', name: 'James', familyId: 1, bgStart: '#1B4332', bgEnd: '#0B2219', sweater: '#1E6F50', hatColor: '#C82333', skinTone: '#E8B896', hairColor: '#3B2C20', accessory: 'beanie' },
  { id: 'p-03', name: 'Margaret', familyId: 1, bgStart: '#3D1E3A', bgEnd: '#1E0E24', sweater: '#9B2242', hatColor: '#D4A037', skinTone: '#F5CFB4', hairColor: '#C4B5A5', accessory: 'holly' },
  { id: 'p-04', name: 'Hilda', familyId: 2, bgStart: '#2B2D5C', bgEnd: '#141533', sweater: '#14533C', hatColor: '#DC2626', skinTone: '#F2C9AE', hairColor: '#B8A89A', accessory: 'scarf' },
  { id: 'p-05', name: 'Anna', familyId: 2, bgStart: '#4A1D2E', bgEnd: '#240C17', sweater: '#C82333', hatColor: '#1E7A56', skinTone: '#F6D3BC', hairColor: '#6B4423', accessory: 'antlers' },
  { id: 'p-06', name: 'Conrad', familyId: 4, bgStart: '#13314A', bgEnd: '#091B2B', sweater: '#255C8A', hatColor: '#C82333', skinTone: '#E5B28D', hairColor: '#2E231C', accessory: 'santaHat' },
  { id: 'p-07', name: 'Teresa', familyId: 4, bgStart: '#1E3A3A', bgEnd: '#0D1E22', sweater: '#A62B3A', hatColor: '#F4C553', skinTone: '#F0C4A5', hairColor: '#593A28', accessory: 'holly' },
  { id: 'p-08', name: 'Muriel', familyId: 1, bgStart: '#3B2846', bgEnd: '#1C1124', sweater: '#1F6A4F', hatColor: '#D4A037', skinTone: '#F4CEB3', hairColor: '#D1C7BE', accessory: 'scarf' },
  { id: 'p-09', name: 'Shannon', familyId: 2, bgStart: '#1B3A4B', bgEnd: '#0C1E2A', sweater: '#B8293D', hatColor: '#1B5E3F', skinTone: '#F5D0B6', hairColor: '#8B5A2B', accessory: 'beanie' },
  { id: 'p-10', name: 'Alister', familyId: 4, bgStart: '#263829', bgEnd: '#121E15', sweater: '#8E2430', hatColor: '#C82333', skinTone: '#E9B996', hairColor: '#4F3D2E', accessory: 'antlers' },
  { id: 'p-11', name: 'Jess', familyId: 2, bgStart: '#432037', bgEnd: '#200E1B', sweater: '#1E7A56', hatColor: '#DC2626', skinTone: '#F2C6A6', hairColor: '#3A261B', accessory: 'santaHat' },
  { id: 'p-12', name: 'Chrisell', familyId: 3, bgStart: '#163D38', bgEnd: '#0A201E', sweater: '#C23043', hatColor: '#F4C553', skinTone: '#EAC09E', hairColor: '#2B1F19', accessory: 'holly' },
  { id: 'p-13', name: 'Foggy', familyId: 1, bgStart: '#233142', bgEnd: '#101824', sweater: '#1B5E3F', hatColor: '#C82333', skinTone: '#E7B792', hairColor: '#6E6760', accessory: 'beanie' },
  { id: 'p-14', name: 'Catherine', familyId: 5, bgStart: '#33244D', bgEnd: '#171029', sweater: '#B92439', hatColor: '#F4C553', skinTone: '#F6D2BA', hairColor: '#5B3A29', accessory: 'scarf' },
  { id: 'p-15', name: 'Lawrence', familyId: 5, bgStart: '#1C2E4A', bgEnd: '#0B1626', sweater: '#1A6548', hatColor: '#DC2626', skinTone: '#E6B590', hairColor: '#3D2E24', accessory: 'santaHat' },
];

export function createFestivePortrait(member: SeedMember): string {
  const initials = member.name.slice(0, 2).toUpperCase();
  const accessoryMarkup = (() => {
    switch (member.accessory) {
      case 'santaHat':
        return `
          <path d="M56 72 C62 32, 118 22, 148 48 C134 52, 128 62, 134 72 Z" fill="${member.hatColor}"/>
          <rect x="52" y="66" width="96" height="14" rx="7" fill="#FDF8F0"/>
          <circle cx="151" cy="48" r="9" fill="#FDF8F0"/>
        `;
      case 'antlers':
        return `
          <path d="M68 68 C60 44, 48 34, 42 24 M54 44 L40 42 M62 52 L52 34" stroke="#8C5A32" stroke-width="5.5" stroke-linecap="round" fill="none"/>
          <path d="M132 68 C140 44, 152 34, 158 24 M146 44 L160 42 M138 52 L148 34" stroke="#8C5A32" stroke-width="5.5" stroke-linecap="round" fill="none"/>
          <path d="M62 70 Q100 58 138 70" stroke="#C82333" stroke-width="6" stroke-linecap="round" fill="none"/>
        `;
      case 'holly':
        return `
          <ellipse cx="132" cy="64" rx="14" ry="7" transform="rotate(-24 132 64)" fill="#1E7A56"/>
          <ellipse cx="144" cy="74" rx="13" ry="6" transform="rotate(24 144 74)" fill="#14533C"/>
          <circle cx="135" cy="70" r="4.5" fill="#DC2626"/>
          <circle cx="141" cy="66" r="4" fill="#EF4444"/>
          <circle cx="142" cy="73" r="4" fill="#B91C1C"/>
        `;
      case 'beanie':
        return `
          <path d="M56 74 C60 36, 140 36, 144 74 Z" fill="${member.hatColor}"/>
          <rect x="52" y="68" width="96" height="14" rx="7" fill="#F4C553"/>
          <circle cx="100" cy="34" r="10" fill="#FDF8F0"/>
        `;
      case 'scarf':
        return `
          <path d="M62 142 Q100 156 138 142 L142 158 Q100 172 58 158 Z" fill="#F4C553"/>
          <path d="M118 150 L132 184 L114 188 L104 156 Z" fill="#C82333"/>
        `;
    }
  })();

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <radialGradient id="bg" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="${member.bgStart}"/>
        <stop offset="100%" stop-color="${member.bgEnd}"/>
      </radialGradient>
      <radialGradient id="halo" cx="50%" cy="45%" r="50%">
        <stop offset="0%" stop-color="#F4C553" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#F4C553" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="200" height="200" fill="url(#bg)"/>
    <circle cx="100" cy="95" r="80" fill="url(#halo)"/>
    <circle cx="32" cy="36" r="2.2" fill="#FFE49E" opacity="0.8"/>
    <circle cx="168" cy="44" r="2.5" fill="#FDF8F0" opacity="0.75"/>
    <circle cx="44" cy="128" r="1.8" fill="#FFE49E" opacity="0.65"/>
    <circle cx="164" cy="118" r="2" fill="#FDF8F0" opacity="0.7"/>
    <path d="M36 200 C40 154, 68 140, 100 140 C132 140, 160 154, 164 200 Z" fill="${member.sweater}"/>
    <path d="M72 158 L84 170 L96 158 L108 170 L120 158 L132 170" stroke="#F4C553" stroke-width="3" fill="none" opacity="0.75" stroke-linecap="round"/>
    <circle cx="100" cy="96" r="38" fill="${member.hairColor}"/>
    <circle cx="100" cy="102" r="33" fill="${member.skinTone}"/>
    <path d="M68 92 C72 68, 128 68, 132 92 C122 80, 78 80, 68 92 Z" fill="${member.hairColor}"/>
    <circle cx="88" cy="102" r="3.4" fill="#1F1A17"/>
    <circle cx="112" cy="102" r="3.4" fill="#1F1A17"/>
    <circle cx="89" cy="101" r="1.1" fill="#FFFFFF"/>
    <circle cx="113" cy="101" r="1.1" fill="#FFFFFF"/>
    <ellipse cx="79" cy="111" rx="5.5" ry="3.2" fill="#E87A7A" opacity="0.45"/>
    <ellipse cx="121" cy="111" rx="5.5" ry="3.2" fill="#E87A7A" opacity="0.45"/>
    <path d="M88 116 Q100 126 112 116" stroke="#7A3E2D" stroke-width="3" stroke-linecap="round" fill="none"/>
    ${accessoryMarkup}
    <text x="100" y="191" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="700" fill="#FDF8F0" opacity="0.85" letter-spacing="2">${initials}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function createInitialParticipants(): Participant[] {
  return SEED_MEMBERS.map((member) => ({
    id: member.id,
    name: member.name,
    familyId: member.familyId,
    photo: createFestivePortrait(member),
    hasDrawn: false,
    drawnAt: null,
  }));
}
