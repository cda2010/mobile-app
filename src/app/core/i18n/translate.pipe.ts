import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';

/** Impur : se met à jour quand `I18nService.locale` change. */
@Pipe({ name: 't', standalone: true, pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);

  transform(
    key: string | null | undefined,
    params?: Record<string, string | number>
  ): string {
    this.i18n.locale();
    if (key === null || key === undefined) return '';
    return this.i18n.t(key, params);
  }
}
