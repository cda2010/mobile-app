import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { formatFcfa } from '../../../../core/coris-data/format';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { CmAmountSlideComponent } from '../../../../shell/presentation/cm-amount-slide.component';
import { PEOPLE_COUNTS, SPLIT_AMOUNTS } from '../../data';
import { SplitService } from '../../split.service';

/** Création d’un partage de frais. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, CmAmountSlideComponent],
  templateUrl: './split-create.page.html',
  styleUrls: ['./split-create.page.scss']
})
export class SplitCreatePage {
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly store = inject(SplitService);

  readonly amounts = SPLIT_AMOUNTS;
  readonly peopleCounts = PEOPLE_COUNTS;

  readonly title = signal('');
  readonly total = signal(50_000);
  readonly peopleCount = signal(4);
  readonly useCustomNames = signal(false);
  readonly customNames = signal('Moi\nAwa\nKofi\nFatou');

  readonly canSubmit = computed(() => this.title().trim().length >= 2);

  readonly previewNames = computed(() => this.resolveNames());

  fcfa(n: number): string {
    return formatFcfa(n);
  }

  perPerson(): number {
    const count = Math.max(2, this.previewNames().length);
    return Math.round(this.total() / count);
  }

  private resolveNames(): string[] {
    if (this.useCustomNames()) {
      const lines = this.customNames()
        .split(/[\n,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      return lines.length >= 2 ? lines : ['Moi', 'Participant 2'];
    }
    const n = this.peopleCount();
    return Array.from({ length: n }, (_, i) =>
      i === 0 ? 'Moi' : `Participant ${i + 1}`
    );
  }

  submit(): void {
    if (!this.canSubmit()) return;
    const names = this.resolveNames();
    const s = this.store.create({
      title: this.title(),
      totalAmount: this.total(),
      participantNames: names
    });
    void this.router.navigate(['/split-detail'], {
      queryParams: { id: s.id },
      state: {
        toast: this.i18n.t('split.createBody', {
          title: s.title,
          count: s.participants.length,
          amount: formatFcfa(s.totalAmount)
        })
      }
    });
  }
}
