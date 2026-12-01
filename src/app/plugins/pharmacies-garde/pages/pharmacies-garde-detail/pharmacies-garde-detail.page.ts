import { Component, OnInit, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Capacitor } from '@capacitor/core';
import { IonicModule } from '@ionic/angular';
import { I18nService } from '../../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { PharmaciesGardeService } from '../../pharmacies-garde.service';

/** Détail pharmacie — services, appel téléphonique et itinéraire. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe],
  templateUrl: './pharmacies-garde-detail.page.html',
  styleUrls: ['./pharmacies-garde-detail.page.scss']
})
export class PharmaciesGardeDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly i18n = inject(I18nService);
  readonly store = inject(PharmaciesGardeService);

  readonly pharmacy = computed(() => this.store.selected());

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    void this.store.refresh().then(() => {
      if (id) this.store.select(id);
    });
  }

  dutyLabel(): string {
    const ph = this.pharmacy();
    return ph ? this.store.dutyLabel(ph.duty) : '';
  }

  dutyStatus(onDuty: boolean): string {
    return this.i18n.t(onDuty ? 'pharmacies.onDuty' : 'pharmacies.closedDuty');
  }

  openUntil(time: string): string {
    return this.i18n.t('pharmacies.openUntil', { time });
  }

  /** `tel:+225…` à partir du numéro publié, ou rien si le numéro est inutilisable. */
  telHref(): string | null {
    return toTelHref(this.pharmacy()?.phone);
  }

  /** Lien d’itinéraire : coordonnées GPS, sinon adresse, quartier et ville. */
  routeUrl(): string | null {
    return toRouteUrl(this.pharmacy(), Capacitor.getPlatform() === 'ios');
  }

  call(): void {
    const href = this.telHref();
    if (!href) return;
    window.location.href = href;
  }

  showRoute(): void {
    const url = this.routeUrl();
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

/** Garde le préfixe + et les chiffres. Un numéro trop court ne lance pas d’appel. */
function toTelHref(phone: string | undefined): string | null {
  const compact = (phone ?? '').replace(/[^\d+]/g, '');
  const digits = compact.replace(/\D/g, '');
  if (digits.length < 8) return null;
  return `tel:${compact.startsWith('+') ? '+' : ''}${digits}`;
}

function toRouteUrl(
  pharmacy: { lat?: number; lng?: number; address: string; district: string; city: string } | null,
  appleMaps: boolean
): string | null {
  if (!pharmacy) return null;
  const hasGps = pharmacy.lat != null && pharmacy.lng != null;
  const destination = hasGps
    ? `${pharmacy.lat},${pharmacy.lng}`
    : [pharmacy.address, pharmacy.district, pharmacy.city].filter((part) => part.trim()).join(', ');
  if (!destination) return null;
  const target = encodeURIComponent(destination);
  if (appleMaps) {
    return `https://maps.apple.com/?daddr=${target}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${target}`;
}
