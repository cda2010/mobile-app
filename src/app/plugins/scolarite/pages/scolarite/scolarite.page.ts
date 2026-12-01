import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { ScolariteService } from '../../scolarite.service';

/** Liste établissements et paiements récents — frais scolaires. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './scolarite.page.html',
  styleUrls: ['./scolarite.page.scss']
})
export class ScolaritePage {
  private readonly router = inject(Router);
  readonly store = inject(ScolariteService);

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  pickSchool(id: string): void {
    void this.router.navigate(['/scolarite-pay'], { queryParams: { schoolId: id } });
  }

  repeat(payment: { schoolId: string; studentName: string; amount: number; term: string }): void {
    void this.router.navigate(['/scolarite-pay'], {
      queryParams: {
        schoolId: payment.schoolId,
        student: payment.studentName,
        amount: payment.amount,
        term: payment.term
      }
    });
  }

  timeLabel(iso: string): string {
    try {
      return new Date(iso).toLocaleString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return iso;
    }
  }
}
