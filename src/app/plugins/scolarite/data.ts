export interface School {
  id: string;
  name: string;
  city: string;
}

export interface SchoolPayment {
  id: string;
  schoolId: string;
  schoolName: string;
  studentName: string;
  amount: number;
  term: string;
  at: string;
}

export const SCHOOL_TERMS = ['1er trimestre', '2e trimestre', '3e trimestre', 'Inscription'];

export const PAYMENT_AMOUNTS = [10_000, 25_000, 50_000, 75_000, 100_000, 150_000];

export const SCHOOLS: School[] = [
  { id: 'sch-1', name: 'Lycée Sainte Marie', city: 'Ouagadougou' },
  { id: 'sch-2', name: 'Collège Les Palmiers', city: 'Bobo-Dioulasso' },
  { id: 'sch-3', name: 'École Internationale Horizon', city: 'Ouagadougou' },
  { id: 'sch-4', name: 'Groupe Scolaire Yennenga', city: 'Koudougou' }
];

export const INITIAL_PAYMENTS: SchoolPayment[] = [
  {
    id: 'sp-1',
    schoolId: 'sch-1',
    schoolName: 'Lycée Sainte Marie',
    studentName: 'Aminata Ouédraogo',
    amount: 75_000,
    term: '1er trimestre',
    at: '2026-09-10T11:20:00'
  },
  {
    id: 'sp-2',
    schoolId: 'sch-3',
    schoolName: 'École Internationale Horizon',
    studentName: 'Ibrahim Sanou',
    amount: 150_000,
    term: 'Inscription',
    at: '2026-08-28T09:05:00'
  }
];
