import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonicModule } from '@ionic/angular';
import { AuthService } from '../../core/auth/auth.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { PinDotsComponent, PinPadComponent } from './pin-pad.component';

type Step = 'credentials' | 'pin' | 'confirm';

/** Première connexion sur l'appareil : identifiant + mot de passe, puis choix du code secret. */
@Component({
  standalone: true,
  imports: [IonicModule, FormsModule, RouterLink, TranslatePipe, PinDotsComponent, PinPadComponent],
  template: `
    <ion-content [fullscreen]="true">
      <div class="cm-gradient pattern wrap">
        <img class="logo" src="assets/coris-logo.png" alt="Coris Money" />

        @if (step() === 'credentials') {
          <form class="center form" (ngSubmit)="submitCredentials()">
            <h1>{{ 'Connexion' | t }}</h1>
            <p class="sub">{{ 'Connectez-vous une fois, puis utilisez votre code secret.' | t }}</p>
            @if (notice()) {
              <p class="notice">{{ notice() }}</p>
            }
            <label>
              <span>{{ 'Identifiant' | t }}</span>
              <input name="username" [(ngModel)]="username" autocomplete="username" autocapitalize="none"
                     [disabled]="busy()" required />
            </label>
            <label>
              <span>{{ 'Mot de passe' | t }}</span>
              <input name="password" type="password" [(ngModel)]="password" autocomplete="current-password"
                     [disabled]="busy()" required />
            </label>
            <p class="error" role="alert">{{ error() }}</p>
            <button type="submit" class="primary" [disabled]="busy() || !username.trim() || !password">
              {{ (busy() ? 'Connexion…' : 'Continuer') | t }}
            </button>
          </form>
        } @else {
          <div class="center">
            <h1>{{ (step() === 'pin' ? 'Choisissez votre code secret' : 'Confirmez votre code secret') | t }}</h1>
            <p class="sub">{{ 'Il vous sera demandé à chaque ouverture de l’application.' | t }}</p>
            <app-pin-dots [filled]="pin().length" [error]="!!error()" />
            <p class="error" role="alert">{{ error() }}</p>
          </div>
          <app-pin-pad [value]="pin()" [disabled]="busy()" (valueChange)="onPin($event)" />
        }

        <div class="foot">
          @if (step() === 'credentials') {
            <a routerLink="/onboarding" [queryParams]="{ step: 0 }">{{ 'Ouvrir un compte' | t }}</a>
          } @else {
            <button type="button" class="link" [disabled]="busy()" (click)="restart()">{{ 'Recommencer' | t }}</button>
          }
        </div>
      </div>
    </ion-content>
  `,
  styles: `
    .wrap {
      min-height: 100%;
      padding: calc(1.5rem + env(safe-area-inset-top)) 1.5rem calc(1.25rem + env(safe-area-inset-bottom));
      display: flex; flex-direction: column;
    }
    .logo {
      height: 48px; width: auto; max-width: 72px; object-fit: contain;
      background: transparent; padding: 0; align-self: flex-start;
    }
    .center {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      text-align: center; gap: 0.3rem; padding: 1rem 0;
    }
    .form { align-items: stretch; text-align: left; max-width: 360px; width: 100%; margin: 0 auto; gap: 0.75rem; }
    h1 { margin: 0; font-size: 1.45rem; font-weight: 800; color: #fff; letter-spacing: -0.03em; }
    .sub { margin: 0 0 0.5rem; font-size: 0.9rem; color: rgba(255,255,255,0.8); }
    .notice {
      margin: 0; padding: 0.6rem 0.8rem; border-radius: 12px;
      background: rgba(255,255,255,0.12); color: #fff; font-size: 0.85rem; font-weight: 600;
    }
    label { display: flex; flex-direction: column; gap: 0.35rem; }
    label span { font-size: 0.8rem; font-weight: 700; color: rgba(255,255,255,0.75); }
    input {
      height: 50px; border-radius: 14px; border: 1.5px solid rgba(255,255,255,0.25);
      background: rgba(255,255,255,0.1); color: #fff; padding: 0 0.9rem; font-size: 1rem; outline: none;
    }
    input:focus { border-color: var(--cm-accent); }
    .primary {
      height: 52px; border: 0; border-radius: 14px; background: var(--cm-accent); color: var(--cm-ink);
      font-weight: 800; font-size: 1rem;
    }
    .primary:disabled { opacity: 0.5; }
    .error { min-height: 1.2rem; margin: 0.4rem 0 0; font-size: 0.85rem; font-weight: 700; color: #ffb4a8; }
    .foot { margin-top: 1rem; display: flex; justify-content: center; }
    .foot a, .foot .link {
      color: var(--cm-accent); font-weight: 700; font-size: 0.88rem; text-decoration: none;
      background: none; border: 0; padding: 0;
    }
  `
})
export class EnrollPage {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  readonly notice = this.auth.notice;
  readonly step = signal<Step>('credentials');
  readonly pin = signal('');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  username = this.route.snapshot.queryParamMap.get('username') ?? '';
  password = '';
  private chosenPin = '';

  async submitCredentials(): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      await this.auth.verifyCredentials(this.username, this.password);
      this.password = '';
      this.notice.set(null);
      this.step.set('pin');
    } catch (err) {
      this.error.set((err as Error).message);
    } finally {
      this.busy.set(false);
    }
  }

  onPin(value: string): void {
    this.pin.set(value);
    this.error.set(null);
    if (value.length < 4) return;
    setTimeout(() => void this.pinEntered(value), 160);
  }

  restart(): void {
    this.step.set('credentials');
    this.pin.set('');
    this.chosenPin = '';
    this.error.set(null);
  }

  private async pinEntered(value: string): Promise<void> {
    if (this.step() === 'pin') {
      this.chosenPin = value;
      this.pin.set('');
      this.step.set('confirm');
      return;
    }
    if (value !== this.chosenPin) {
      this.pin.set('');
      this.chosenPin = '';
      this.step.set('pin');
      this.error.set('Les codes ne correspondent pas, choisissez-le à nouveau');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.completeEnrollment(value);
    } catch (err) {
      this.restart();
      this.error.set((err as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
