import { Injectable, computed, signal } from '@angular/core';
import {
  INITIAL_LINES,
  INITIAL_STATEMENTS,
  type BankStatement,
  type StatementLine
} from './data';

/** État runtime des e-relevés (démo in-memory). */
@Injectable({ providedIn: 'root' })
export class RelevesService {
  private readonly statementsSignal = signal<BankStatement[]>(
    INITIAL_STATEMENTS.map((s) => ({ ...s }))
  );
  private readonly linesSignal = signal<StatementLine[]>(
    INITIAL_LINES.map((l) => ({ ...l }))
  );
  private readonly selectedId = signal<string | null>(INITIAL_STATEMENTS[0]?.id ?? null);

  readonly statements = this.statementsSignal.asReadonly();

  readonly selected = computed(() => {
    const list = this.statementsSignal();
    const id = this.selectedId();
    return list.find((s) => s.id === id) ?? list[0] ?? null;
  });

  readonly count = computed(() => this.statementsSignal().length);

  select(id: string): void {
    if (this.statementsSignal().some((s) => s.id === id)) {
      this.selectedId.set(id);
    }
  }

  linesFor(statementId: string): StatementLine[] {
    return this.linesSignal()
      .filter((l) => l.statementId === statementId)
      .slice()
      .sort((a, b) => b.at.localeCompare(a.at));
  }

  movementTotal(statementId: string): number {
    return this.linesFor(statementId).reduce((sum, l) => sum + l.amount, 0);
  }
}
