export type ReferralStatus = 'PENDING' | 'JOINED' | 'REWARDED';

export interface ReferralInvite {
  id: string;
  name: string;
  phone?: string;
  status: ReferralStatus;
  at: string;
  rewardPoints: number;
}

export const MY_REFERRAL_CODE = 'AMINATA25';
export const REWARD_PARRAIN = 1_000;
export const REWARD_FILLEUL = 500;

export const INITIAL_INVITES: ReferralInvite[] = [
  {
    id: 'ref-1',
    name: 'Fatou Diallo',
    phone: '70 12 34 56',
    status: 'REWARDED',
    at: '2026-09-02T10:00:00',
    rewardPoints: REWARD_PARRAIN
  },
  {
    id: 'ref-2',
    name: 'Ibrahim Ouédraogo',
    phone: '76 98 76 54',
    status: 'JOINED',
    at: '2026-09-12T16:20:00',
    rewardPoints: REWARD_PARRAIN
  },
  {
    id: 'ref-3',
    name: 'Awa Koné',
    phone: '01 23 45 67',
    status: 'PENDING',
    at: '2026-09-18T09:05:00',
    rewardPoints: REWARD_PARRAIN
  }
];

export const STATUS_LABELS: Record<ReferralStatus, string> = {
  PENDING: 'En attente',
  JOINED: 'Inscrit',
  REWARDED: 'Bonus versé'
};
