import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { AuthService } from '../../core/auth/auth.service';
import { BiometrieAnnulee } from '../../core/auth/biometrie';
import { OidcError } from '../../core/auth/oidc-client';
import { VaultLockedError, WrongPinError } from '../../core/auth/pin-vault';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PinDotsComponent, PinPadComponent } from './pin-pad.component';

/** Déverrouillage par code secret du compte enrôlé sur l'appareil. */
@Component({
  standalone: true,
  imports: [IonicModule, RouterLink, TranslatePipe, PinDotsComponent, PinPadComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="cm-gradient pattern wrap">
        <img class="logo" src="assets/coris-logo.png" alt="Coris Money" />

        <div class="center">
          <div class="avatar">{{ initials() }}</div>
          <div class="hello">{{ 'Bon retour' | t }}</div>
          <h1>{{ profile()?.displayName }}</h1>
          <p class="phone">{{ profile()?.username }}</p>
          <p class="prompt">{{ (busy() ? 'Connexion…' : 'Saisissez votre code secret') | t }}</p>

          <app-pin-dots [filled]="pin().length" [error]="!!error()" />
          <p class="error" role="alert">{{ error() }}</p>
          @if (bio()) {
            <button type="button" class="bio" [disabled]="busy()" (click)="bioUnlock()">
              {{ 'Déverrouiller avec la biométrie' | t }}
            </button>
          }
        </div>

        <app-pin-pad [value]="pin()" [disabled]="busy()" (valueChange)="onPin($event)" />

        <div class="foot">
          <button type="button" class="link" [disabled]="busy()" (click)="forgot()">{{ 'Code oublié ?' | t }}</button>
          <a routerLink="/onboarding" [queryParams]="{ step: 0 }">{{ 'Ouvrir un compte' | t }}</a>
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .wrap {
      min-height: 100%;
      padding: calc(3.5rem + env(safe-area-inset-top)) 1.6rem calc(1.25rem + env(safe-area-inset-bottom));
      display: flex; flex-direction: column;
    }
    .logo {
      height: 52px; width: auto; max-width: 80px; object-fit: contain;
      background: transparent; padding: 0; align-self: flex-start;
    }
    .center {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; gap: 0.3rem; padding: 1rem 0;
    }
    .avatar {
      width: 76px; height: 76px; border-radius: 50%; background: var(--cm-accent); color: var(--cm-ink);
      display: grid; place-items: center; font-weight: 800; font-size: 1.5rem; margin-bottom: 0.4rem;
    }
    .hello { font-size: 0.85rem; font-weight: 600; color: rgba(255,255,255,0.7); }
    h1 { margin: 0; font-size: 1.45rem; font-weight: 800; color: #fff; letter-spacing: -0.03em; }
    .phone { margin: 0; font-size: 0.85rem; color: rgba(255,255,255,0.72); font-weight: 600; }
    .prompt { margin: 1rem 0 0; font-size: 0.9rem; color: rgba(255,255,255,0.8); }
    .error { min-height: 1.2rem; margin: 0.6rem 0 0; font-size: 0.85rem; font-weight: 700; color: #ffb4a8; }
    .bio {
      margin-top: 0.8rem; background: none; border: 0; color: var(--cm-accent);
      font-weight: 700; font-size: 0.9rem;
    }
    .foot {
      margin-top: 1rem; display: flex; justify-content: space-between; gap: 1rem;
    }
    .foot a, .foot .link {
      color: var(--cm-accent); font-weight: 700; font-size: 0.88rem; text-decoration: none;
      background: none; border: 0; padding: 0;
    }
  `
})
export class LoginPage implements OnInit {
  private readonly auth = inject(AuthService);
  readonly profile = this.auth.enrolled;
  readonly pin = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly bio = signal(false);

  ngOnInit(): void {
    void this.auth.biometrieActive().then((actif) => this.bio.set(actif));
  }

  readonly initials = computed(() =>
    (this.profile()?.displayName ?? '')
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase()
  );

  onPin(value: string): void {
    this.pin.set(value);
    this.error.set(null);
    if (value.length === 4) {
      setTimeout(() => void this.unlock(value), 160);
    }
  }

  forgot(): void {
    void this.auth.resetDevice();
  }

  async bioUnlock(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.unlockBiometrie();
    } catch (err) {
      this.pin.set('');
      if (err instanceof BiometrieAnnulee) {
        return;
      }
      if (err instanceof WrongPinError) {
        this.bio.set(false);
        this.error.set('Le code protégé par la biométrie ne correspond plus. Saisissez votre code secret.');
      } else if (err instanceof OidcError && (err.status === 0 || err.status >= 500)) {
        this.error.set('Serveur injoignable, réessayez');
      } else if (!(err instanceof VaultLockedError)) {
        this.bio.set(await this.auth.biometrieActive());
        this.error.set(err instanceof Error ? err.message : "La biométrie n'a pas pu déverrouiller l'appareil");
      }
    } finally {
      this.busy.set(false);
    }
  }

  private async unlock(pin: string): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      await this.auth.unlock(pin);
    } catch (err) {
      this.pin.set('');
      if (err instanceof WrongPinError) {
        this.error.set(
          err.remaining === 1 ? 'Code incorrect, dernier essai' : `Code incorrect, ${err.remaining} essais restants`
        );
      } else if (err instanceof OidcError && (err.status === 0 || err.status >= 500)) {
        this.error.set('Serveur injoignable, réessayez');
      }
    } finally {
      this.busy.set(false);
    }
  }
}
