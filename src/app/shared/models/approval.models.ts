/**
 * Circuit d'approbation — miroir de `ApprovalDtos` (payment-2, `/api/v1/approvals`).
 * Une transaction `WAITING_APPROVAL` possède une instance d'approbation composée
 * de niveaux successifs, chacun collectant N validations parmi un groupe candidat.
 */

/** `ApprovalDecisionOutcome` côté backend. */
export type ApprovalOutcome = 'APPROVE' | 'REJECT';

/** `ApprovalStepStatus` côté backend. */
export type ApprovalStepStatus =
  | 'PENDING'
  | 'WAITING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SKIPPED'
  | 'INVALIDATED';

/** `ApprovalInstanceStatus` côté backend. */
export type ApprovalInstanceStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'INVALIDATED';

/** Décision d'un valideur sur un niveau. */
export interface ApprovalDecisionView {
  id: string;
  approverId?: string | null;
  approverRole?: string | null;
  outcome?: ApprovalOutcome | string | null;
  comment?: string | null;
  decidedAt?: string | null;
}

/** Un niveau du circuit. */
export interface ApprovalStepView {
  id: string;
  levelNumber: number;
  status?: ApprovalStepStatus | string | null;
  requiredApprovals: number;
  collectedApprovals: number;
  candidateGroups?: string | null;
  bpmTaskDefinitionKey?: string | null;
  decisions: ApprovalDecisionView[];
}

/** `GET /approvals/by-payment/{paymentId}`. */
export interface ApprovalDetail {
  approvalInstanceId: string;
  paymentId: string;
  profileCode?: string | null;
  policyCode?: string | null;
  strategy?: string | null;
  status?: ApprovalInstanceStatus | string | null;
  /** Niveau en cours (1-based) — null quand le circuit est clos. */
  currentLevel?: number | null;
  totalLevels: number;
  initiatedBy?: string | null;
  createdAt?: string | null;
  completedAt?: string | null;
  amount?: number | null;
  currency?: string | null;
  paymentStatus?: string | null;
  rejectionComment?: string | null;
  steps: ApprovalStepView[];
}

/** Statut de paiement gateway signifiant « en attente de validation ». */
export const WAITING_APPROVAL_STATUS = 'WAITING_APPROVAL';

/** Vrai si la transaction est suspendue à un circuit d'approbation. */
export function isWaitingApproval(statusCode?: string | null): boolean {
  return (statusCode || '').toUpperCase() === WAITING_APPROVAL_STATUS;
}

/** État d'affichage d'un niveau : ce que la timeline colore. */
export type ApprovalStepState = 'done' | 'current' | 'upcoming' | 'rejected' | 'skipped';

export function stepState(step: ApprovalStepView, currentLevel?: number | null): ApprovalStepState {
  const status = (step.status || '').toUpperCase();
  if (status === 'APPROVED') return 'done';
  if (status === 'REJECTED' || status === 'INVALIDATED') return 'rejected';
  if (status === 'SKIPPED') return 'skipped';
  if (status === 'WAITING') return 'current';
  // PENDING : en cours seulement si le moteur pointe sur ce niveau.
  return currentLevel != null && step.levelNumber === currentLevel ? 'current' : 'upcoming';
}

/** Libellé FR d'un niveau — clé i18n traduite côté template. */
export function stepStateLabel(state: ApprovalStepState): string {
  switch (state) {
    case 'done':
      return 'Validé';
    case 'current':
      return 'En attente';
    case 'rejected':
      return 'Refusé';
    case 'skipped':
      return 'Ignoré';
    default:
      return 'À venir';
  }
}

/** Icône Ionicons associée à l'état d'un niveau. */
export function stepStateIcon(state: ApprovalStepState): string {
  switch (state) {
    case 'done':
      return 'checkmark-outline';
    case 'current':
      return 'time-outline';
    case 'rejected':
      return 'close-outline';
    case 'skipped':
      return 'remove-outline';
    default:
      return 'ellipse-outline';
  }
}

/**
 * `candidateGroups` est une liste de codes rôle séparés par virgules
 * (ex. `CHEF_AGENCE,RESPONSABLE_OPERATIONS`).
 */
export function candidateGroupCodes(candidateGroups?: string | null): string[] {
  return (candidateGroups || '')
    .split(',')
    .map((g) => g.trim())
    .filter((g) => !!g);
}

/**
 * Repli lisible pour un code rôle sans traduction : `RESPONSABLE_OPERATIONS`
 * → `Responsable operations`. Les codes connus passent par l'i18n.
 */
export function humanizeRoleCode(code: string): string {
  const words = code.replace(/[_-]+/g, ' ').trim().toLowerCase();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : code;
}
