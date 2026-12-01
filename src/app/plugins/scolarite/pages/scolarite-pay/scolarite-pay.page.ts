import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonicModule, ToastController } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { PAYMENT_AMOUNTS, SCHOOL_TERMS } from '../../data';
import { ScolariteService } from '../../scolarite.service';

/** Formulaire de paiement des frais scolaires (démo). */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './scolarite-pay.page.html',
  styleUrls: ['./scolarite-pay.page.scss']
})
export class ScolaritePayPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly toast = inject(ToastController);
  readonly store = inject(ScolariteService);

  readonly terms = SCHOOL_TERMS;
  readonly amounts = PAYMENT_AMOUNTS;

  readonly schoolId = signal('');
  readonly studentName = signal('');
  readonly amount = signal(50_000);
  readonly term = signal(SCHOOL_TERMS[0]);

  readonly canSubmit = computed(
    () =>
      !!this.schoolId() &&
      this.studentName().trim().length >= 2 &&
      !!this.term() &&
      this.amount() > 0
  );

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    const schoolId = q.get('schoolId');
    if (schoolId) this.schoolId.set(schoolId);
    const student = q.get('student');
    if (student) this.studentName.set(student);
    const amount = Number(q.get('amount'));
    if (Number.isFinite(amount) && amount > 0) this.amount.set(amount);
    const term = q.get('term');
    if (term && SCHOOL_TERMS.includes(term)) this.term.set(term);
    if (!this.schoolId() && this.store.schools()[0]) {
      this.schoolId.set(this.store.schools()[0].id);
    }
  }

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const result = this.store.pay({
      schoolId: this.schoolId(),
      studentName: this.studentName(),
      amount: this.amount(),
      term: this.term()
    });
    if (!result) return;

    const t = await this.toast.create({
      message: this.i18n.t('scolarite.payOk', {
        amount: formatFcfa(result.amount),
        student: result.studentName,
        school: result.schoolName,
        term: result.term
      }),
      duration: 2800,
      color: 'dark'
    });
    await t.present();
    void this.router.navigate(['/scolarite']);
  }
}
