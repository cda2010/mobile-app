import {
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { JourneyStep, isAmbiguousStatus } from '../models/payment.models';
import { JourneySessionService } from '../../core/journey/journey-session.service';
import { ClientAccountsService } from '../../core/accounts/client-accounts.service';
import type { ClientAccountView } from '../../core/accounts/client-account.model';
import type { CorisBiller, CorisBillerGroup } from '../../core/coris-data/billers';
import { formatAmount, formatFcfa } from '../../core/coris-data/format';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import type { GatewayBillerCategory, IntegrationScreen } from '../models/gateway.models';
import {
  displayHtmlFromIntegrationScreen,
  fieldsFromIntegrationScreen
} from '../models/gateway-form.mapper';
import { P2DynamicFormComponent } from './p2-dynamic-form.component';
import {
  CmCatalogSectionsComponent,
  CmFundingSourceComponent,
  mapGatewayCatalogSection,
  normalizeDisplayKind,
  type CatalogItem,
  type CatalogSection
} from '../../shell/presentation';
import { Payment2ApiClient } from '../../core/api/payment2-api.client';
import { PayMethodResolverService } from '../../core/pay-method/pay-method-resolver.service';
import type {
  FundingOption,
  FundingRole,
  FundingSelection
} from '../../core/pay-method/pay-method.model';

export interface BillBillerPick {
  code: string;
  name: string;
  sub?: string;
  icon?: string;
}

const CATEGORY_ICONS: Record<string, string> = {
  ENERGY_WATER: 'flash-outline',
  TELECOM_MEDIA: 'tv-outline',
  EDUCATION: 'school-outline',
  GOVERNMENT: 'business-outline',
  INSURANCE_HEALTH: 'medkit-outline',
  OTHER: 'receipt-outline'
};

/**
 * Familles de produit — déterminent les libellés du récapitulatif
 * (« Fournisseur » vs « Bénéficiaire », « Facture payée » vs « Transfert envoyé »).
 * Les codes transfert étant nombreux et variables (`ACCOUNT_TRANSFER`, `RTGS`,
 * `SWIFT`…), on énumère plutôt l'inverse.
 */
const BILL_LIKE_PRODUCTS = new Set(['BILL_PAYMENT', 'PAIEMENT_FACTURE']);
const NON_TRANSFER_PRODUCTS = new Set([
  'CASH_IN',
  'CASH_OUT',
  'CHECKOUT',
  'LINK',
  'REMITTANCE_RECEIVE'
]);
/** Produits éligibles au CTA « Programmer ce paiement » (MVP). */
const SCHEDULE_ELIGIBLE_PRODUCTS = new Set([
  'ACCOUNT_TRANSFER',
  'BILL_PAYMENT',
  'PAIEMENT_FACTURE'
]);

export interface JourneyAccount {
  id: string;
  label: string;
  type: string;
}

export interface JourneyBeneficiary {
  name: string;
  phone: string;
  initial: string;
}

export interface JourneyBiller {
  code: string;
  name: string;
  color: string;
  initial: string;
}

/**
 * Moteur de rendu Product → Journey → Steps (CDC).
 * Rendu d’étapes journey (gateway, facturier, PIN, résultat) — données fournies par la page / session.
 */
@Component({
  selector: 'p2-journey-renderer',
  standalone: true,
  imports: [
    IonicModule,
    FormsModule,
    TranslatePipe,
    P2DynamicFormComponent,
    CmCatalogSectionsComponent,
    CmFundingSourceComponent
  ],
  template: `
    @if (step; as s) {
      @if (effectiveType(s) !== 'RESULT' && effectiveType(s) !== 'SEND_FORM' && effectiveType(s) !== 'BILL_FORM' && effectiveType(s) !== 'PIN' && effectiveType(s) !== 'GATEWAY_FORM') {
        <ion-progress-bar [value]="session.progress()" color="primary" />
        <h2 class="step-title">{{ (s.title || s.code) | t }}</h2>
      }

      @switch (effectiveType(s)) {
        @case ('ACCOUNT_SELECTOR') {
          <div class="stack">
            @for (acc of accountOptions; track acc.id) {
              <button type="button" class="cm-card pick-row" (click)="pickAccount(acc)">
                <div class="cm-avatar" style="background:#1a56db">{{ acc.label.charAt(0) }}</div>
                <div class="meta">
                  <strong>{{ acc.label | t }}</strong>
                  <div class="cm-muted">{{ acc.type | t }}</div>
                </div>
                <ion-icon name="chevron-forward-outline" color="medium" />
              </button>
            }
          </div>
        }

        @case ('BENEFICIARY_SELECTOR') {
          <label class="cm-field-label">{{ 'Bénéficiaire' | t }}</label>
          @if (currentBeneficiary(); as ben) {
            <button type="button" class="cm-card pick-row" (click)="cycleBeneficiary()">
              <div class="cm-avatar" style="background:#0b2a6b">{{ ben.initial }}</div>
              <div class="meta">
                <strong>{{ ben.name }}</strong>
                <div class="cm-muted">{{ ben.phone }}</div>
              </div>
              <ion-icon name="chevron-down-outline" color="medium" />
            </button>
            <button type="button" class="cta on" (click)="confirmBeneficiary()">{{ 'Continuer' | t }}</button>
          } @else {
            <p class="cm-muted">{{ 'Aucun bénéficiaire fourni' | t }}</p>
          }
        }

        <!-- TransferScreen-aligned SEND_FORM -->
        @case ('SEND_FORM') {
          <div class="send-screen">
            <div class="cm-gradient pattern send-header">
              <h1 class="send-title">{{ "Envoyer de l'argent" | t }}</h1>
              <p class="send-sub">{{ 'Vers un wallet, un compte bancaire ou un autre réseau' | t }}</p>
              <button type="button" class="source-pill">
                <ion-icon [name]="sourceAccount()?.icon || 'wallet-outline'" class="source-icon" />
                <span class="source-meta">
                  <span class="source-kicker">{{ 'Depuis' | t }} · {{ sourceAccount()?.name || '—' | t }}</span>
                </span>
                <ion-icon name="swap-vertical-outline" class="source-more" />
              </button>
              @if (sendLimitLine) {
                <div class="limit-track">
                  <div class="limit-fill" [style.width.%]="limitPct"></div>
                </div>
                <p class="limit-line">{{ sendLimitLine }}</p>
              }
            </div>

            <div class="send-body">
              @if (channelChips.length) {
                <div class="chips-row">
                  @for (label of channelChips; track label; let i = $index) {
                    <button
                      type="button"
                      class="channel-chip"
                      [class.on]="channelIndex() === i"
                      (click)="channelIndex.set(i)"
                    >
                      {{ label | t }}
                    </button>
                  }
                </div>
              }

              <label class="cm-field-label">{{ 'Bénéficiaire' | t }}</label>
              <div class="contacts-row">
                @for (b of beneficiaries; track b.phone; let i = $index) {
                  <button type="button" class="contact" (click)="beneficiaryIndex.set(i)">
                    <span class="contact-avatar" [class.on]="beneficiaryIndex() === i">{{ b.initial }}</span>
                    <span class="contact-name">{{ b.name }}</span>
                  </button>
                }
              </div>

              <div class="amount-block">
                <div class="amount-label">{{ 'MONTANT À ENVOYER' | t }}</div>
                <div class="amount-row">
                  <span class="amount-value" [class.empty]="!amountNumber">{{ amountDisplay }}</span>
                  <span class="amount-unit">F</span>
                </div>
                @if (feeLabel) {
                  <div class="fee-pill">
                    <ion-icon name="time-outline" />
                    <span>{{ feeLabel }}</span>
                  </div>
                }
              </div>

              <div class="cm-keypad amount-pad">
                @for (k of amountKeys; track k) {
                  <button type="button" class="cm-key" [disabled]="busy" (click)="pressAmountKey(k)">
                    @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
                  </button>
                }
              </div>

              <button
                type="button"
                class="cta"
                [class.on]="!!amountNumber"
                [disabled]="!amountNumber"
                (click)="submitSendForm()"
              >
                {{ 'Continuer' | t }}
              </button>
            </div>
          </div>
        }

        <!-- BillsScreen-aligned BILL_FORM (catalogue → détail) -->
        @case ('BILL_FORM') {
          <div class="bill-screen">
            <div class="cm-gradient pattern send-header" data-tour="tour-bills-header">
              <h1 class="send-title">{{ (productSections.length ? 'Produits' : 'Facturier') | t }}</h1>
              <p class="send-sub">{{
                (productSections.length
                  ? 'Choisissez le produit à payer pour ce facturier.'
                  : 'Payez vos factures depuis votre portefeuille ou votre compte courant.') | t
              }}</p>
              <button type="button" class="source-pill">
                <ion-icon [name]="sourceAccount()?.icon || 'wallet-outline'" class="source-icon" />
                <span class="source-meta">
                  <span class="source-kicker">{{ 'Depuis' | t }} · {{ sourceAccount()?.name || '—' | t }}</span>
                </span>
                <ion-icon name="swap-vertical-outline" class="source-more" />
              </button>
              @if (billLimitLine) {
                <div class="limit-track"><div class="limit-fill" [style.width.%]="limitPct"></div></div>
                <p class="limit-line">{{ billLimitLine }}</p>
              }
            </div>

            <div class="bill-body" data-tour="tour-bills-catalog">
              @if (productSections.length) {
                <div class="biller-card">
                  <span class="biller-icon"><ion-icon [name]="selectedBiller()?.icon || 'receipt-outline'" /></span>
                  <div class="biller-meta">
                    <strong>{{ billerCardTitle() | t }}</strong>
                    <small>{{ (selectedBiller()?.sub || 'Choisir un produit') | t }}</small>
                  </div>
                  <button type="button" class="link-btn" (click)="onClearProducts()">{{ 'Changer' | t }}</button>
                </div>
                <p class="section-kicker">{{ 'Choisir un produit' | t }}</p>
                <cm-catalog-sections
                  [sections]="productSections"
                  [listTitle]="''"
                  [loading]="catalogLoading"
                  (itemSelect)="onProductItemSelect($event)"
                />
              } @else if (!selectedBiller()) {
                @if (billsDue.length && !billAlertClosed()) {
                  <div class="alert-card">
                    <div class="alert-top">
                      <ion-icon name="warning-outline" />
                      <div>
                        <strong>{{ 'Factures à payer' | t }}</strong>
                        <small>{{ 'Sélectionnez une facture pour continuer' | t }}</small>
                      </div>
                      <button type="button" class="alert-close" (click)="billAlertClosed.set(true)">
                        <ion-icon name="close-outline" />
                      </button>
                    </div>
                    <div class="due-list">
                      @for (d of billsDue; track d.billerCode || d.name) {
                        <button type="button" class="due-item" (click)="emitBillerFromDue(d)">
                          <ion-icon [name]="d.icon" />
                          <span class="due-meta">
                            <strong>{{ d.name | t }}</strong>
                            <small>{{ d.due | t }}</small>
                          </span>
                          <strong>{{ d.amount }}</strong>
                          <ion-icon name="chevron-forward-outline" class="chev" />
                        </button>
                      }
                    </div>
                  </div>
                }

                <cm-catalog-sections
                  [sections]="resolvedCatalogSections"
                  [search]="billSearch()"
                  [searchPlaceholder]="'Rechercher un facturier'"
                  [listTitle]="catalogTitle || ''"
                  [loading]="catalogLoading"
                  [hasMore]="catalogHasMore"
                  [selectedFilterId]="catalogSelectedCategoryId"
                  (itemSelect)="onCatalogItemSelect($event)"
                  (filterSelect)="onFilterChip($event)"
                  (searchChange)="onCatalogSearch($event)"
                  (loadMore)="catalogLoadMore.emit()"
                />
              } @else {
                <div class="biller-card">
                  <span class="biller-icon"><ion-icon [name]="selectedBiller()!.icon" /></span>
                  <div class="biller-meta">
                    <strong>{{ selectedBiller()!.name | t }}</strong>
                    <small>{{ selectedBiller()!.sub | t }}</small>
                  </div>
                  <button type="button" class="link-btn" (click)="clearBiller()">{{ 'Changer' | t }}</button>
                </div>
                <div class="wait-card">
                  <ion-spinner name="crescent" />
                  <p>{{ 'Chargement du parcours…' | t }}</p>
                </div>
              }
            </div>
          </div>
        }

        @case ('GATEWAY_FORM') {
          <div class="bill-screen gateway-screen">
            <div class="cm-gradient pattern send-header">
              <h1 class="send-title">{{ gatewayHeaderTitle | t }}</h1>
              @if (isSourceStep) {
                <div class="pay-due-block">
                  @if (gatewayDueAmount != null) {
                    <div class="pay-due-pill">
                      <div>
                        <div class="pay-due-kicker">{{ 'À retirer' | t }}</div>
                        <div class="pay-due-amount">{{ fmtFcfa(gatewayDueAmount) }}</div>
                      </div>
                      <div class="pay-due-hint">{{ 'Choisissez le compte à débiter' | t }}</div>
                    </div>
                  } @else {
                    <p class="send-sub">{{ 'Choisissez le compte à débiter' | t }}</p>
                  }
                </div>
              } @else if (isPayProviderStep) {
                <div class="pay-due-block">
                  @if (gatewayDueAmount != null) {
                    <div class="pay-due-pill">
                      <div>
                        <div class="pay-due-kicker">{{ 'À régler' | t }}</div>
                        <div class="pay-due-amount">{{ fmtFcfa(gatewayDueAmount) }}</div>
                      </div>
                      <div class="pay-due-hint">
                        {{
                          (hasSeveralDebitAccounts
                            ? 'Choisissez le compte à débiter'
                            : 'Choisissez comment payer') | t
                        }}
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <p class="send-sub">{{ gatewayHeaderSub | t }}</p>
                <button type="button" class="source-pill" (click)="onClearProducts()">
                  <span class="biller-icon source-biller-icon">
                    <ion-icon [name]="gatewayBillerIcon" />
                  </span>
                  <span class="source-meta">
                    <span class="source-kicker">{{ gatewayBillerName | t }}</span>
                    <span class="source-balance">{{ gatewayProductName | t }}</span>
                  </span>
                  <ion-icon name="swap-vertical-outline" class="source-more" />
                </button>
              }
            </div>

            <div class="bill-body">
              @if (isSourceStep && fundingOptions().length) {
                <cm-funding-source
                  [role]="'SOURCE'"
                  [options]="fundingOptions()"
                  [selectedId]="fundingSelectedId()"
                  [label]="'Compte à débiter'"
                  (selectionChange)="onFundingSelection($event)"
                />
              } @else if (isPayProviderStep && fundingOptions().length) {
                <cm-funding-source
                  [role]="fundingRole"
                  [options]="fundingOptions()"
                  [selectedId]="fundingSelectedId()"
                  [label]="hasSeveralDebitAccounts ? 'Compte à débiter' : fundingLabel"
                  (selectionChange)="onFundingSelection($event)"
                />
              } @else if (isSourceStep) {
                <div class="info-card">
                  <ion-icon name="information-circle-outline" />
                  <p>{{ 'Aucun compte alias à débiter pour cet utilisateur.' | t }}</p>
                </div>
              }

              @if (gatewayScreen?.message && !isFundingStep) {
                <div class="info-card">
                  <ion-icon name="information-circle-outline" />
                  <p>{{ gatewayScreen!.message! | t }}</p>
                </div>
              }

              @if (gatewayDisplayHtml) {
                <div class="gateway-recap cm-card" [innerHTML]="gatewayDisplayHtml"></div>
              }

              @if (!fundingOptions().length && payProviderSections().length) {
                <div class="pay-provider-catalog">
                  <cm-catalog-sections
                    [sections]="payProviderSections()"
                    (itemSelect)="onPayProviderCatalogSelect($event)"
                  />
                </div>
              }

              @if (gatewayFormFields.length) {
                <div class="gateway-form-panel">
                  <p2-dynamic-form
                    [fields]="gatewayFormFields"
                    [initial]="gatewayPayFormInitial"
                    [heroAmount]="gatewayHeroAmount"
                    [chips]="gatewayAmountChips"
                    [submitLabel]="gatewaySubmitLabel"
                    [productCode]="activeProductCode"
                    [suppressPayProviderUi]="
                      (isPayProviderStep && fundingOptions().length > 0) ||
                      payProviderSections().length > 0
                    "
                    [suppressSourceAccountUi]="isSourceStep && fundingOptions().length > 0"
                    (submitted)="onGatewayFormSubmit($event)"
                  />
                </div>
              } @else if (fundingOptions().length || payProviderSections().length) {
                <button
                  type="button"
                  class="cta gateway-cta"
                  [class.on]="!!fundingSelectedId() && !busy && !fundingBlocked"
                  [disabled]="!fundingSelectedId() || busy || fundingBlocked"
                  (click)="onGatewayFormSubmit(isSourceStep ? sourceSubmitDefaults : {})"
                >
                  {{ gatewaySubmitLabel | t }}
                </button>
              } @else {
                <button
                  type="button"
                  class="cta gateway-cta"
                  [class.on]="!busy"
                  [disabled]="busy"
                  (click)="onGatewayFormSubmit({})"
                >
                  {{ gatewaySubmitLabel | t }}
                </button>
              }
            </div>
          </div>
        }

        @case ('FORM') {
          <p2-dynamic-form
            [fields]="s.fields || []"
            [initial]="session.answers()"
            (submitted)="onForm($event)"
          />
        }

        @case ('MONEY') {
          <p2-dynamic-form
            [fields]="s.fields || []"
            [initial]="session.answers()"
            [chips]="moneyChips(s)"
            [heroAmount]="true"
            (submitted)="onForm($event)"
          />
        }

        @case ('SUMMARY') {
          <div class="cm-card receipt">
            @for (entry of summaryEntries; track entry[0]) {
              <div class="row">
                <span>{{ entry[0] | t }}</span>
                <strong>{{ entry[1] | t }}</strong>
              </div>
            }
            <div class="cm-fee-box">
              <div class="fee-row"><span>{{ 'Montant' | t }}</span><span>{{ feeBase }} FCFA</span></div>
              <div class="fee-row total"><span>{{ 'Total' | t }}</span><span>{{ feeBase }} FCFA</span></div>
            </div>
          </div>
          <div class="cm-trust-row">
            <ion-icon name="shield-checkmark" />
            {{ 'Transaction sécurisée' | t }}
          </div>
          <button type="button" class="cta on" (click)="confirmSummary()">{{ 'Confirmer l’envoi' | t }}</button>
        }

        @case ('OTP') {
          <p class="cm-muted center">{{ 'Entrez le code reçu pour valider la transaction.' | t }}</p>
          <div class="cm-pin-dots">
            @for (i of pinSlots; track i) {
              <span class="cm-pin-dot" [class.filled]="pin().length > i"></span>
            }
          </div>
          <div class="cm-keypad">
            @for (k of amountKeys; track k) {
              <button type="button" class="cm-key" [disabled]="busy" (click)="pressKey(k)">
                @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
              </button>
            }
          </div>
          <button type="button" class="forgot">{{ 'Code oublié ?' | t }}</button>
        }

        <!-- ConfirmScreen-aligned PIN / OTP gateway -->
        @case ('PIN') {
          <div class="pin-screen">
            <div class="cm-gradient pin-header">
              <h1 class="send-title">{{ (isOtpChallenge ? 'Validez le paiement' : "Confirmez l'opération") | t }}</h1>
              <p class="send-sub">{{ (isOtpChallenge
                ? 'Saisissez le code reçu par SMS pour confirmer.'
                : 'Vérifiez le récapitulatif, puis validez avec votre code secret.') | t }}</p>
              <div class="total-pill">
                <div>
                  <div class="source-kicker">{{ 'Total débité' | t }}</div>
                  <div class="total-value">{{ amountLabel() }}</div>
                </div>
                <div class="total-from">{{ sourceFromLabel }}</div>
              </div>
            </div>

            <div class="pin-body">
              <div class="pin-recap cm-card">
                @if (partyName(true)) {
                  <div class="row">
                    <span>{{ partyLabel | t }}</span>
                    <strong>{{ partyName(true) | t }}</strong>
                  </div>
                }
                @if (session.answers()['reference']) {
                  <div class="row">
                    <span>{{ 'Référence' | t }}</span>
                    <strong>{{ session.answers()['reference'] }}</strong>
                  </div>
                }
                @if (channelLabel) {
                  <div class="row">
                    <span>{{ 'Canal' | t }}</span>
                    <strong>{{ channelLabel | t }}</strong>
                  </div>
                }
                <div class="row" [class.last]="!delayLabel">
                  <span>{{ 'Montant' | t }}</span>
                  <strong>{{ amountLabel() }}</strong>
                </div>
                @if (delayLabel) {
                  <div class="row last">
                    <span>{{ 'Délai' | t }}</span>
                    <strong>{{ delayLabel | t }}</strong>
                  </div>
                }
              </div>

              <div class="pin-section">
                <p class="pin-label">{{ (isOtpChallenge ? 'Code de confirmation' : 'Saisissez votre code secret') | t }}</p>
                <div class="cm-pin-dots">
                  @for (i of pinSlots; track i) {
                    <span class="cm-pin-dot" [class.filled]="pin().length > i"></span>
                  }
                </div>
                @if (!isOtpChallenge) {
                  <button type="button" class="bio-row" [disabled]="busy" (click)="pressBiometric()">
                    <ion-icon name="finger-print-outline" />
                    {{ 'Valider par Face ID' | t }}
                  </button>
                }
              </div>

              <div class="cm-keypad">
                @for (k of pinKeys; track k) {
                  <button type="button" class="cm-key" [class.ghost]="k === ''" [disabled]="!k || busy" (click)="pressKey(k)">
                    @if (k === '⌫') { <ion-icon name="backspace-outline" /> } @else { {{ k }} }
                  </button>
                }
              </div>
              @if (!isOtpChallenge) {
                <button type="button" class="forgot">{{ 'Code PIN oublié ?' | t }}</button>
              }
            </div>
          </div>
        }

        <!-- SuccessScreen-aligned RESULT -->
        @case ('RESULT') {
          @if (session.paymentOrder(); as po) {
            <div class="success-screen cm-gradient" [class.ok]="po.status === 'SUCCESS'">
              <div class="success-center">
                <div class="cm-success-badge">✓</div>
                <p class="success-kicker">{{ resultTitle(po.status) }}</p>
                <p class="success-body">{{ po.message || displayMessage(po.status) }}</p>
                <div class="glass-receipt">
                  @if (partyName()) {
                    <div class="row">
                      <span>{{ partyLabel | t }}</span>
                      <strong>{{ partyName() | t }}</strong>
                    </div>
                  }
                  @if (po.amount || session.answers()['amount']) {
                    <div class="row"><span>{{ 'Montant' | t }}</span><strong>{{ amountLabel(po.amount?.value) }}</strong></div>
                  }
                  <div class="row"><span>{{ 'Date' | t }}</span><strong>{{ todayLabel }}</strong></div>
                  <div class="row"><span>{{ 'Référence' | t }}</span><strong>{{ po.paymentOrderId }}</strong></div>
                  <div class="row last">
                    <span class="status-key">{{ 'Statut' | t }}</span>
                    <strong class="status-ok">{{ (po.status === 'SUCCESS' ? 'Validée' : po.status) | t }}</strong>
                  </div>
                </div>
              </div>
              <div class="success-actions">
                <ion-button expand="block" class="cm-cta-accent" (click)="done.emit()">{{ 'Terminer' | t }}</ion-button>
                @if (canSchedulePayment(po.status)) {
                  <ion-button expand="block" fill="outline" class="share-outline" (click)="scheduleThisPayment()">
                    <ion-icon slot="start" name="calendar-outline" />
                    {{ 'Programmer ce paiement' | t }}
                  </ion-button>
                }
                <ion-button expand="block" fill="outline" class="share-outline">
                  <ion-icon slot="start" name="share-outline" />
                  {{ 'Partager le reçu' | t }}
                </ion-button>
              </div>
            </div>
          }
        }

        @default {
          <p2-dynamic-form
            [fields]="s.fields || []"
            [initial]="session.answers()"
            (submitted)="onForm($event)"
          />
        }
      }
    }
  `,
  styles: `
    .step-title {
      margin: 0.85rem 0 1rem;
      font-family: var(--cm-display);
      font-size: 1.4rem;
      font-weight: 750;
      letter-spacing: -0.035em;
      color: var(--cm-ink);
    }
    .stack { display: flex; flex-direction: column; gap: 0.7rem; }
    .pick-row {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.85rem;
      border: 0;
      text-align: left;
      margin-bottom: 0.85rem;
      transition: transform 140ms var(--cm-ease);
    }
    .pick-row:active { transform: scale(0.985); }
    .source-picker { margin-bottom: 0.9rem; }
    .source-avatar { background: var(--cm-blue, #009fe3); font-size: 1.15rem; }
    .meta { flex: 1; min-width: 0; }
    .meta strong { letter-spacing: -0.01em; }
    .amount-shell {
      display: flex;
      align-items: center;
      padding-inline: 0.85rem;
    }
    .currency {
      font-weight: 750;
      color: var(--cm-muted);
    }
    .center {
      text-align: center;
      max-width: 16.5rem;
      margin: 0.35rem auto 0;
    }
    .forgot {
      display: block;
      margin: 1.6rem auto 0;
      border: 0;
      background: transparent;
      color: var(--cm-link);
      font-weight: 700;
    }
    .receipt .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid var(--cm-line);
      font-size: 0.92rem;
    }
    .receipt .row:last-child { border-bottom: 0; }
    .receipt span { color: var(--cm-muted); font-weight: 500; }
    .receipt strong { letter-spacing: -0.01em; text-align: right; }

    /* —— SEND_FORM (TransferScreen) —— */
    .send-screen {
      margin: 0;
      padding-bottom: calc(24px + env(safe-area-inset-bottom));
      background: var(--cm-canvas);
      min-height: 100%;
    }
    .send-header {
      padding: 1.1rem 1.25rem 1.35rem;
      border-radius: 0 0 0 0;
    }
    .send-title {
      margin: 0 0 0.25rem;
      font-family: var(--cm-display);
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      color: #fff;
    }
    .send-sub {
      margin: 0 0 0.9rem;
      font-size: 0.78rem;
      font-weight: 500;
      line-height: 1.4;
      color: rgba(255, 255, 255, 0.72);
    }
    .source-pill {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 0.7rem;
      padding: 0.8rem;
      border: 0;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      text-align: left;
    }
    .source-icon {
      font-size: 1.35rem;
      color: var(--cm-accent);
      flex-shrink: 0;
    }
    .source-meta { flex: 1; min-width: 0; display: flex; flex-direction: column; }
    .source-kicker {
      font-size: 0.65rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.66);
    }
    .source-balance {
      margin-top: 0.15rem;
      font-size: 1.05rem;
      font-weight: 800;
    }
    .source-more { font-size: 1.2rem; opacity: 0.8; flex-shrink: 0; }
    .pay-due-pill {
      margin-top: 0.75rem;
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.85rem 0.9rem;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
    }
    .pay-due-kicker {
      font-size: 0.66rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: rgba(255, 255, 255, 0.66);
    }
    .pay-due-amount {
      margin-top: 0.2rem;
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.03em;
    }
    .pay-due-hint {
      font-size: 0.72rem;
      font-weight: 700;
      color: rgba(255, 255, 255, 0.78);
      text-align: right;
      max-width: 42%;
      line-height: 1.3;
    }
    .limit-track {
      height: 5px;
      border-radius: 3px;
      background: rgba(255, 255, 255, 0.2);
      overflow: hidden;
      margin-top: 0.9rem;
    }
    .limit-fill {
      height: 100%;
      background: var(--cm-accent);
      border-radius: 3px;
    }
    .limit-line {
      margin: 0.45rem 0 0;
      font-size: 0.68rem;
      font-weight: 600;
      color: rgba(255, 255, 255, 0.76);
    }
    .send-body { padding: 1.15rem 1.25rem 0; }
    .chips-row {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      margin: 0 -1.25rem 1.1rem;
      padding: 0 1.25rem;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
    }
    .chips-row::-webkit-scrollbar { display: none; }
    .channel-chip {
      flex-shrink: 0;
      padding: 0.55rem 0.9rem;
      border-radius: 12px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-muted);
      font-size: 0.78rem;
      font-weight: 800;
      white-space: nowrap;
    }
    .channel-chip.on {
      background: var(--cm-blue);
      border-color: var(--cm-blue);
      color: #fff;
    }
    .contacts-row {
      display: flex;
      gap: 0.6rem;
      margin-bottom: 1.1rem;
    }
    .contact {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35rem;
      border: 0;
      background: transparent;
      padding: 0;
      min-width: 0;
    }
    .contact-avatar {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #fff4b8;
      color: #6b5a00;
      border: 2px solid transparent;
      display: grid;
      place-items: center;
      font-size: 0.85rem;
      font-weight: 800;
    }
    .contact-avatar.on { border-color: var(--cm-blue); }
    .contact-name {
      font-size: 0.68rem;
      font-weight: 600;
      color: var(--cm-muted);
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .amount-block {
      text-align: center;
      padding: 0.35rem 0 0.5rem;
    }
    .amount-label {
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      color: var(--cm-label);
    }
    .amount-row {
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 0.35rem;
      margin-top: 0.45rem;
    }
    .amount-value {
      font-family: var(--cm-display);
      font-size: 3.1rem;
      font-weight: 800;
      letter-spacing: -0.04em;
      line-height: 1;
      color: var(--cm-ink);
    }
    .amount-value.empty { color: #d3dfe7; }
    .amount-unit {
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--cm-label);
      padding-bottom: 0.35rem;
    }
    .fee-pill {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      margin-top: 0.75rem;
      padding: 0.5rem 0.75rem;
      border-radius: 99px;
      background: var(--cm-canvas);
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--cm-muted);
    }
    .fee-pill ion-icon { color: var(--cm-link); font-size: 1.05rem; }
    .amount-pad {
      margin: 0.9rem auto 1rem;
      max-width: none;
    }

    /* —— BILL / Facturier —— */
    .bill-screen { margin: 0 -14px; }
    .bill-body { padding: 1.15rem 1.25rem 1.5rem; }
    .biller-card {
      display: flex; align-items: center; gap: 0.8rem;
      padding: 1rem; border-radius: 18px; border: 1px solid var(--cm-line);
      background: #fff; margin-bottom: 1rem;
    }
    .biller-icon {
      width: 44px; height: 44px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.25rem;
    }
    .biller-meta { flex: 1; min-width: 0; }
    .biller-meta strong { display: block; font-size: 0.95rem; color: var(--cm-ink); }
    .biller-meta small { display: block; margin-top: 0.15rem; color: var(--cm-label); font-size: 0.75rem; }
    .link-btn { border: 0; background: transparent; color: var(--cm-link); font-weight: 700; font-size: 0.82rem; }
    .ref-box {
      display: flex; align-items: center; gap: 0.55rem;
      height: 56px; padding: 0 0.9rem; border-radius: 14px;
      background: var(--cm-canvas); border: 1.5px solid var(--cm-line); margin-bottom: 0.85rem;
    }
    .ref-box ion-input { flex: 1; --padding-start: 0; font-weight: 700; }
    .due-card {
      border: 1px solid var(--cm-line); border-radius: 20px; padding: 1rem; background: #fff; margin-bottom: 1rem;
    }
    .due-top { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; }
    .due-kicker { font-size: 0.72rem; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; color: var(--cm-label); }
    .due-amount { margin-top: 0.2rem; font-size: 1.85rem; font-weight: 800; letter-spacing: -0.04em; color: var(--cm-link); }
    .due-pill {
      padding: 0.4rem 0.7rem; border-radius: 999px; background: #fff4b8;
      color: #6b5a00; font-size: 0.72rem; font-weight: 800; white-space: nowrap;
    }
    .due-row {
      display: flex; justify-content: space-between; gap: 1rem;
      margin-top: 0.85rem; padding-top: 0.85rem; border-top: 1px solid var(--cm-line-soft);
      font-size: 0.88rem;
    }
    .due-row span { color: var(--cm-faint); font-weight: 600; }
    .due-row strong { color: var(--cm-ink); }
    .pay-from { display: grid; grid-template-columns: 1fr 1fr; gap: 0.55rem; margin-bottom: 1rem; }
    .pay-chip {
      text-align: left; border: 1.5px solid var(--cm-line); background: #fff;
      border-radius: 16px; padding: 0.8rem;
    }
    .pay-chip.on { background: var(--cm-blue); border-color: var(--cm-blue); color: #fff; }
    .pay-chip strong { display: block; font-size: 0.78rem; }
    .pay-chip small { display: block; margin-top: 0.2rem; font-size: 0.7rem; opacity: 0.8; }
    .hist { padding: 0.2rem 0.4rem; border-radius: 18px; margin-bottom: 0.85rem; }
    .hist-row {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.8rem 0.5rem;
      border-bottom: 1px solid var(--cm-line-soft);
    }
    .hist-row.last { border-bottom: 0; }
    .hist-icon {
      width: 34px; height: 34px; border-radius: 11px; background: var(--cm-mint-soft);
      color: var(--cm-mint); display: grid; place-items: center;
    }
    .hist-meta { flex: 1; }
    .hist-meta strong { display: block; font-size: 0.85rem; }
    .hist-meta small { display: block; font-size: 0.7rem; color: var(--cm-label); }
    .hist-amt { font-size: 0.85rem; }
    .auto-pay {
      display: flex; align-items: center; gap: 0.75rem; padding: 0.85rem;
      border: 1px solid var(--cm-line); border-radius: 18px; background: #fff; margin-bottom: 1rem;
    }
    .auto-icon {
      width: 40px; height: 40px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.15rem;
    }
    .auto-txt { flex: 1; }
    .auto-txt strong { display: block; font-size: 0.88rem; }
    .auto-txt small { display: block; margin-top: 0.15rem; font-size: 0.7rem; color: var(--cm-label); }
    .footnote {
      margin: 0.7rem 0 0; text-align: center; font-size: 0.72rem;
      color: var(--cm-dim); font-weight: 500; line-height: 1.35;
    }
    .alert-card {
      border-radius: 16px; border: 1px solid #f2d98a; background: #fff9e3;
      padding: 0.9rem; margin-bottom: 1rem;
    }
    .alert-top { display: flex; align-items: flex-start; gap: 0.65rem; }
    .alert-top > ion-icon { color: #8a6a00; font-size: 1.25rem; margin-top: 0.1rem; }
    .alert-top strong { display: block; font-size: 0.88rem; color: #5e4a00; }
    .alert-top small { display: block; margin-top: 0.2rem; font-size: 0.75rem; color: #6b5a00; font-weight: 600; }
    .alert-close { border: 0; background: transparent; color: #8a6a00; font-size: 1.2rem; }
    .due-list { display: grid; gap: 0.45rem; margin-top: 0.75rem; }
    .due-item {
      display: flex; align-items: center; gap: 0.65rem; width: 100%;
      padding: 0.65rem 0.7rem; border-radius: 13px; border: 1px solid #f1e3b8;
      background: #fff; text-align: left; color: var(--cm-ink);
    }
    .due-item > ion-icon { color: #8a6a00; font-size: 1.15rem; }
    .due-meta { flex: 1; min-width: 0; }
    .due-meta strong { display: block; font-size: 0.85rem; }
    .due-meta small { display: block; font-size: 0.7rem; color: var(--cm-label); }
    .due-item .chev { color: var(--cm-dim); }
    .section-kicker {
      margin: 0 0 0.55rem;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--cm-label);
    }
    .wait-card {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      padding: 2rem 1rem;
      border-radius: 18px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-muted);
      font-weight: 600;
      font-size: 0.88rem;
    }
    .wait-card p { margin: 0; }
    .gateway-screen .source-biller-icon {
      width: 40px;
      height: 40px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.16);
      color: var(--cm-accent);
      font-size: 1.2rem;
      flex-shrink: 0;
    }
    .gateway-screen .source-balance {
      margin-top: 0.15rem;
      font-size: 0.95rem;
      font-weight: 800;
      color: #fff;
    }
    .info-card {
      display: flex;
      align-items: flex-start;
      gap: 0.65rem;
      padding: 0.9rem 1rem;
      margin-bottom: 1rem;
      border-radius: 16px;
      border: 1px solid var(--cm-line);
      background: #fff;
      color: var(--cm-ink);
    }
    .info-card ion-icon {
      font-size: 1.25rem;
      color: var(--cm-link);
      margin-top: 0.1rem;
      flex-shrink: 0;
    }
    .info-card p {
      margin: 0;
      font-size: 0.86rem;
      font-weight: 600;
      line-height: 1.4;
      color: var(--cm-ink);
    }
    /*
     * Récapitulatif HTML fourni par le backend (htmlelement du schéma).
     * Injecté via innerHTML : il ne porte pas les attributs d'encapsulation,
     * d'où ::ng-deep pour styler ses balises.
     */
    .gateway-recap {
      padding: 1rem 1.1rem;
      margin-bottom: 1rem;
      color: var(--cm-ink);
    }
    .gateway-recap ::ng-deep h3 {
      margin: 0 0 0.35rem;
      font-size: 1rem;
      font-weight: 800;
    }
    .gateway-recap ::ng-deep p {
      margin: 0 0 0.75rem;
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--cm-ink-soft);
    }
    .gateway-recap ::ng-deep ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .gateway-recap ::ng-deep li {
      display: flex;
      justify-content: space-between;
      gap: 0.75rem;
      padding: 0.55rem 0;
      font-size: 0.88rem;
      font-weight: 700;
      border-bottom: 1px solid var(--cm-line);
    }
    .gateway-recap ::ng-deep li:last-child {
      border-bottom: 0;
    }
    .gateway-recap ::ng-deep li strong {
      font-weight: 600;
      color: var(--cm-ink-soft);
    }
    .gateway-form-panel {
      padding: 0.35rem 0 0.35rem;
    }
    .pay-provider-catalog {
      margin: 0.25rem 0 0.85rem;
    }
    .gateway-form-panel ::ng-deep .dyn-form {
      gap: 0;
    }
    .gateway-form-panel ::ng-deep .field-block {
      margin-bottom: 1.05rem;
    }
    .gateway-form-panel ::ng-deep button.cta {
      margin-top: 1.5rem;
    }
    .gateway-cta {
      margin-top: 1.35rem;
    }
    .gateway-screen .bill-body {
      padding-top: 1.25rem;
    }
    .gateway-recap.cm-card {
      margin-bottom: 1.05rem;
      padding: 1rem 1.1rem;
      border-radius: var(--cm-radius, 10px);
    }
    /* Même CTA que meal-ticket / shell. */
    :host button.cta,
    .gateway-form-panel ::ng-deep button.cta {
      display: block;
      width: 100%;
      height: 56px;
      margin-top: 1.25rem;
      padding: 0;
      border: 0;
      border-radius: 16px;
      background: var(--cm-blue, #009fe3) !important;
      color: var(--cm-on-blue, #ffffff) !important;
      font-family: inherit;
      font-size: 1.05rem;
      font-weight: 800;
      letter-spacing: -0.01em;
      line-height: 56px;
      text-align: center;
      cursor: pointer;
      -webkit-appearance: none;
      appearance: none;
    }
    :host button.cta:disabled,
    .gateway-form-panel ::ng-deep button.cta:disabled {
      background: var(--cm-line, #e3edf4) !important;
      color: var(--cm-faint, #7c8b96) !important;
      opacity: 1;
      cursor: default;
    }
    :host button.cta.on,
    .gateway-form-panel ::ng-deep button.cta.on {
      background: var(--cm-blue, #009fe3) !important;
      color: var(--cm-on-blue, #ffffff) !important;
    }
    :host button.cta.on:active,
    .gateway-form-panel ::ng-deep button.cta.on:active {
      transform: scale(0.985);
    }
    .gateway-form-panel ::ng-deep .check-row {
      padding: 0.85rem 1rem;
      border-radius: var(--cm-radius, 10px);
      border: 1px solid var(--cm-line);
      background: #fff;
      margin: 0.55rem 0 0.35rem;
    }
    .favs { display: flex; gap: 0.55rem; overflow-x: auto; margin: 0 -1.25rem 1rem; padding: 0 1.25rem; scrollbar-width: none; }
    .favs::-webkit-scrollbar { display: none; }
    .fav {
      width: 104px; flex-shrink: 0; text-align: left; border: 1px solid var(--cm-line);
      background: #fff; border-radius: 18px; padding: 0.8rem;
    }
    .fav-icon {
      width: 36px; height: 36px; border-radius: 12px; background: var(--cm-canvas);
      color: var(--cm-link); display: grid; place-items: center; font-size: 1.05rem;
    }
    .fav strong { display: block; margin-top: 0.55rem; font-size: 0.78rem; color: var(--cm-ink); }
    .fav small { display: block; margin-top: 0.15rem; font-size: 0.66rem; color: var(--cm-label); }
    .search-box {
      display: flex; align-items: center; gap: 0.5rem; height: 50px;
      padding: 0 0.9rem; border-radius: 14px; background: var(--cm-canvas); margin-bottom: 0.85rem;
    }
    .search-box ion-icon { color: var(--cm-faint); font-size: 1.2rem; }
    .search-box ion-input { flex: 1; --padding-start: 0; }
    .chips-row.cats { margin: 0 -1.25rem 0.5rem; padding: 0 1.25rem; }
    .group-head {
      display: flex; justify-content: space-between; align-items: baseline;
      margin: 1.1rem 0 0.55rem; font-size: 0.72rem; font-weight: 800;
      letter-spacing: 0.06em; text-transform: uppercase; color: var(--cm-label);
    }
    .group-head small { text-transform: none; letter-spacing: 0; color: var(--cm-dim); font-weight: 700; }
    .group-list { padding: 0.15rem 0.35rem; border-radius: 18px; }
    .list-row {
      width: 100%; display: flex; align-items: center; gap: 0.8rem;
      padding: 0.85rem 0.5rem; border: 0; background: transparent;
      border-bottom: 1px solid var(--cm-line-soft); text-align: left;
    }
    .list-row.last { border-bottom: 0; }
    .list-icon {
      width: 42px; height: 42px; border-radius: 14px; background: var(--cm-canvas);
      display: grid; place-items: center; color: var(--cm-ink); font-size: 1.2rem;
    }
    .list-txt { flex: 1; }
    .list-txt strong { display: block; font-size: 0.9rem; color: var(--cm-ink); }
    .list-txt small { display: block; margin-top: 0.15rem; font-size: 0.72rem; color: var(--cm-label); }
    .empty {
      padding: 2.5rem 1rem; text-align: center; color: var(--cm-label);
      display: flex; flex-direction: column; align-items: center; gap: 0.35rem;
    }
    .empty ion-icon { font-size: 2rem; color: var(--cm-dim); }
    .empty strong { color: var(--cm-ink); font-size: 0.92rem; }

    /* —— PIN —— */
    .pin-screen { padding-top: 0; margin: 0 -14px; }
    .pin-header {
      padding: calc(0.75rem + env(safe-area-inset-top)) 1.25rem 1.25rem;
    }
    .total-pill {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      gap: 0.75rem;
      margin-top: 0.35rem;
      padding: 0.85rem;
      border-radius: 14px;
      background: rgba(255,255,255,0.12);
    }
    .total-value {
      margin-top: 0.25rem;
      font-size: 1.55rem;
      font-weight: 800;
      letter-spacing: -0.03em;
      color: #fff;
    }
    .total-from {
      font-size: 0.72rem;
      font-weight: 600;
      color: rgba(255,255,255,0.76);
      padding-bottom: 0.2rem;
      text-align: right;
    }
    .pin-body { padding: 1.1rem 1.25rem 1.5rem; }
    .pin-recap {
      margin-bottom: 1.1rem;
      border-radius: 18px;
    }
    .pin-recap .row {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid var(--cm-line-soft);
      font-size: 0.9rem;
    }
    .pin-recap .row.last { border-bottom: 0; }
    .pin-recap span { color: var(--cm-muted); font-weight: 600; }
    .pin-recap strong { color: var(--cm-ink); text-align: right; }
    .pin-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      margin: 0.5rem 0 0.25rem;
    }
    .pin-label {
      margin: 0;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--cm-muted);
    }
    .bio-row {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      padding: 0.5rem 0.9rem;
      border: 0;
      border-radius: 99px;
      background: var(--cm-canvas);
      color: var(--cm-link);
      font-size: 0.78rem;
      font-weight: 800;
      min-height: 36px;
    }
    .bio-row ion-icon { font-size: 1.15rem; }

    /* —— RESULT (SuccessScreen) —— */
    .success-screen {
      margin: 0;
      min-height: 100dvh;
      padding: 3.5rem 1.5rem calc(1.5rem + env(safe-area-inset-bottom));
      display: flex;
      flex-direction: column;
      color: #fff;
    }
    .success-screen.ok {
      background-color: var(--cm-header-bg);
      background-image: var(--cm-header-glow), var(--cm-header-grad);
    }
    .success-center {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 0.85rem;
      text-align: center;
    }
    .success-kicker {
      margin: 0;
      font-size: 0.95rem;
      font-weight: 700;
      color: rgba(255, 255, 255, 0.72);
    }
    .success-body {
      margin: 0;
      max-width: 18rem;
      font-size: 0.9rem;
      font-weight: 600;
      line-height: 1.45;
      color: rgba(255, 255, 255, 0.8);
    }
    .glass-receipt {
      width: 100%;
      margin-top: 0.5rem;
      border-radius: 20px;
      background: rgba(255, 255, 255, 0.1);
      padding: 0.35rem 1rem 0.25rem;
      text-align: left;
    }
    .glass-receipt .row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.9rem;
      padding: 0.7rem 0;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      font-size: 0.85rem;
    }
    .glass-receipt .row.last { border-bottom: 0; padding-top: 0.75rem; }
    .glass-receipt span { color: rgba(255, 255, 255, 0.66); font-weight: 600; }
    .glass-receipt strong { color: #fff; font-weight: 700; text-align: right; }
    .glass-receipt .status-key { color: #fff; font-weight: 800; }
    .glass-receipt .status-ok { color: var(--cm-accent); font-weight: 800; }
    .success-actions {
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
      padding-top: 1.25rem;
    }
    .share-outline {
      --color: #fff;
      --border-color: rgba(255, 255, 255, 0.35);
      --background: transparent;
    }
  `
})
export class P2JourneyRendererComponent implements OnChanges {
  readonly session = inject(JourneySessionService);
  private readonly i18n = inject(I18nService);
  private readonly clientAccounts = inject(ClientAccountsService);
  private readonly payMethodsResolver = inject(PayMethodResolverService);
  private readonly api = inject(Payment2ApiClient);
  private readonly router = inject(Router);

  /** Laissé vide, les comptes débitables du client font la liste. */
  @Input() accounts: JourneyAccount[] = [];
  /** Fourni par la page (carnet / gateway) — jamais de mock local. */
  @Input() beneficiaries: JourneyBeneficiary[] = [];
  /** Fourni par la page / catalogue — jamais de mock local. */
  @Input() billers: JourneyBiller[] = [];
  /** Canaux d’envoi fournis par la page — vide = pas de chips. */
  @Input() channelChips: string[] = [];
  @Input() busy = false;
  /** @deprecated Prefer catalogSections. */
  @Input() billerGroups: CorisBillerGroup[] = [];
  /** @deprecated Prefer catalogSections (layout gateway). */
  @Input() catalogCategories: GatewayBillerCategory[] = [];
  /** @deprecated Prefer catalogSections. */
  @Input() catalogBillers: CorisBiller[] = [];
  /** Factures dues fournies par la page / API — vide = pas d'alerte mock. */
  @Input() billsDue: Array<{
    billerCode: string;
    name: string;
    icon: string;
    due: string;
    amount: string;
    amountValue?: number;
  }> = [];
  @Input() catalogTitle = '';
  @Input() catalogHasMore = false;
  @Input() catalogLoading = false;
  /** Chip sélectionné (`null` = Tous). */
  @Input() catalogSelectedCategoryId: string | null = null;
  /**
   * Layout produit payment-2 mappé (`CatalogSection`).
   * Vide → sections dérivées des inputs catalogue (pas de données mock).
   */
  @Input() catalogSections: CatalogSection[] = [];
  /** Produits du facturier sélectionné (picker). */
  @Input() productSections: CatalogSection[] = [];
  /** Écran Product Gateway (parcours produit). */
  @Input() gatewayScreen: IntegrationScreen | null = null;
  /**
   * Comptes proposables au débit sur l'étape émetteur. La page les restreint au
   * rail du paiement en cours : payment-2 sert un formulaire par rail, donc en
   * changer voudrait dire recréer le paiement.
   */
  @Input() sourceAccounts: ClientAccountView[] = [];
  /** Rail du paiement en cours — sert à signaler les comptes d'un autre réseau. */
  @Input() sourceRail = '';

  @Output() readonly createOrder = new EventEmitter<void>();
  @Output() readonly confirmOtp = new EventEmitter<string>();
  @Output() readonly done = new EventEmitter<void>();
  @Output() readonly catalogSearch = new EventEmitter<string>();
  @Output() readonly catalogFilterCategory = new EventEmitter<string | null>();
  @Output() readonly catalogLoadMore = new EventEmitter<void>();
  @Output() readonly billerSelect = new EventEmitter<BillBillerPick>();
  @Output() readonly productSelect = new EventEmitter<CatalogItem>();
  @Output() readonly clearProducts = new EventEmitter<void>();
  @Output() readonly gatewayFormSubmit = new EventEmitter<Record<string, unknown>>();
  /** Identifiant du compte à débiter choisi par le client. */
  @Output() readonly sourceAccountChange = new EventEmitter<string>();

  @ViewChild(P2DynamicFormComponent) private gatewayForm?: P2DynamicFormComponent;

  readonly pin = signal('');
  readonly beneficiaryIndex = signal(0);
  readonly billerIndex = signal(0);
  readonly channelIndex = signal(0);
  readonly selectedBiller = signal<CorisBiller | null>(null);
  readonly billSearch = signal('');
  readonly billAlertClosed = signal(false);
  readonly autoPay = signal(false);
  readonly payFromIndex = signal(0);
  readonly sourcePickerOpen = signal(false);
  /**
   * Options source de fonds (SOURCE ou PAYER) pour `cm-funding-source`.
   * Fallback catalogue brut (`payProviderSections`) si intersection vide en PAYER.
   */
  readonly fundingOptions = signal<FundingOption[]>([]);
  readonly fundingSelectedId = signal<string | null>(null);
  readonly payProviderSections = signal<CatalogSection[]>([]);
  /** @deprecated alias — payProviderSelectedId = providerCode de l’option. */
  readonly payProviderSelectedId = signal<string | null>(null);
  private payProviderCatalogKey: string | null = null;
  readonly currentBeneficiary = computed(() => this.beneficiaries[this.beneficiaryIndex()]);
  readonly currentBiller = computed(() => this.billers[this.billerIndex()]);
  /** Same keys as app Numpad */
  readonly amountKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', '⌫'];
  readonly pinKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];

  /** Compte de la séance, sinon le compte par défaut. */
  readonly sourceAccount = this.clientAccounts.active;
  readonly payFromAccounts = this.clientAccounts.debitable;

  /** Amount as string draft (TransferScreen), Number on submit */
  amountDraft = '';
  motifDraft = '';
  referenceDraft = '';

  /** Sections à rendre — gateway mappé, sinon inputs catalogue fournis par la page. */
  get resolvedCatalogSections(): CatalogSection[] {
    if (this.catalogSections.length) {
      return this.catalogSections.map((s) => {
        const displayKind = normalizeDisplayKind(s.displayKind);
        return {
          ...s,
          displayKind,
          selectedId:
            displayKind === 'FILTER_CHIPS'
              ? this.catalogSelectedCategoryId
              : s.selectedId ?? null
        };
      });
    }
    return this.localFallbackSections();
  }

  /** Uniquement à partir des inputs catalogue — aucune donnée dure. */
  private localFallbackSections(): CatalogSection[] {
    const sections: CatalogSection[] = [];
    if (this.catalogCategories.length) {
      sections.push({
        id: 'categories',
        displayKind: 'FILTER_CHIPS',
        title: 'Catégories',
        selectedId: this.catalogSelectedCategoryId,
        items: this.catalogCategories.map((c) => ({
          id: c.code,
          label: c.label,
          sub: String(c.billerCount),
          icon: CATEGORY_ICONS[c.code] || 'receipt-outline',
          meta: { code: c.code, billerCount: c.billerCount }
        }))
      });
    }
    if (this.catalogBillers.length) {
      sections.push({
        id: 'billers',
        displayKind: 'LEAF_LIST',
        searchable: true,
        pageable: true,
        hasMore: this.catalogHasMore,
        loading: this.catalogLoading,
        items: this.catalogBillers.map((b) => ({
          id: b.code,
          label: b.name,
          sub: b.sub,
          icon: b.icon,
          meta: { code: b.code, reference: b.reference, amount: b.amount }
        }))
      });
    }
    return sections;
  }

  categoryIcon(code: string): string {
    return CATEGORY_ICONS[code] || 'receipt-outline';
  }

  onCatalogSearch(value: string): void {
    this.billSearch.set(value ?? '');
    this.catalogSearch.emit(this.billSearch());
  }

  onFilterChip(id: string | null): void {
    this.catalogFilterCategory.emit(id);
  }

  onCatalogItemSelect(it: CatalogItem): void {
    const code = String(it.meta?.['code'] || it.id);
    const pick: BillBillerPick = {
      code,
      name: it.label,
      sub: it.sub,
      icon: it.icon || 'receipt-outline'
    };
    this.selectedBiller.set({
      code: pick.code,
      name: pick.name,
      sub: pick.sub || '',
      icon: pick.icon || 'receipt-outline',
      reference: '',
      amount: 0
    });
    this.billerSelect.emit(pick);
  }

  onProductItemSelect(it: CatalogItem): void {
    this.productSelect.emit(it);
  }

  onClearProducts(): void {
    this.clearProducts.emit();
  }

  billerCardTitle(): string {
    const fromSel = this.selectedBiller()?.name;
    if (fromSel) return fromSel;
    const fromAnswers = this.session.answers()['billerName'];
    return typeof fromAnswers === 'string' && fromAnswers ? fromAnswers : 'Facturier';
  }

  get pinLength(): number {
    const n = Number(this.gatewayScreen?.otpLength);
    if (Number.isFinite(n) && n >= 4 && n <= 8) return Math.floor(n);
    return this.isOtpChallenge ? 6 : 4;
  }

  get pinSlots(): number[] {
    return Array.from({ length: this.pinLength }, (_, i) => i);
  }

  get isOtpChallenge(): boolean {
    const t = String(this.gatewayScreen?.type || '').toUpperCase();
    return t === 'ENTER_OTP' || (this.gatewayScreen?.otpLength != null && this.gatewayScreen.otpLength > 0);
  }

  emitBillerFromDue(d: { billerCode: string; name: string; icon: string; amountValue?: number }): void {
    this.onCatalogItemSelect({
      id: d.billerCode,
      label: d.name,
      icon: d.icon,
      meta: { code: d.billerCode, amount: d.amountValue }
    });
  }

  get gatewayFormFields() {
    return fieldsFromIntegrationScreen(this.gatewayScreen);
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['gatewayScreen'] || changes['sourceAccounts'] || changes['sourceRail']) {
      void this.ensureFundingPresentation();
    }
  }

  /**
   * Étape source de fonds : PAYER (payProvider) ou SOURCE (sourceAccount…).
   * Charge présentation + intersection comptes → `cm-funding-source`.
   */
  private async ensureFundingPresentation(): Promise<void> {
    if (!this.isFundingStep) {
      this.fundingOptions.set([]);
      this.fundingSelectedId.set(null);
      this.payProviderSections.set([]);
      this.payProviderSelectedId.set(null);
      this.payProviderCatalogKey = null;
      return;
    }

    if (this.isSourceStep) {
      this.ensureSourceFunding();
      return;
    }

    await this.ensurePayProviderFunding();
  }

  private ensureSourceFunding(): void {
    const accounts = this.resolvedSourceAccounts;
    const options = this.payMethodsResolver.optionsFromAccounts(accounts, this.gatewayDueAmount);
    const current = this.fundingSelectedId();
    const stillValid = current && options.some((o) => o.id === current);
    const preferred =
      (stillValid ? current : null) ||
      this.payMethodsResolver.prefer(options, {
        role: 'SOURCE',
        activeRail: this.sourceRail || this.clientAccounts.active()?.rail,
        lastUsedRail: this.payMethodsResolver.lastUsedRail()
      }) ||
      options[0]?.id ||
      null;

    this.fundingOptions.set(options);
    this.fundingSelectedId.set(preferred);
    this.payProviderSections.set([]);
    const opt = options.find((o) => o.id === preferred);
    this.payProviderSelectedId.set(opt?.providerCode ?? null);
    if (opt?.account) {
      this.clientAccounts.select(opt.account.id);
    }
  }

  private async ensurePayProviderFunding(): Promise<void> {
    const primary = this.resolvePayCatalogProductCode();
    const key = `${primary}|${this.session.paymentOrder()?.paymentOrderId || ''}|${this.gatewayScreen?.formKey || ''}|${this.gatewayDueAmount ?? ''}`;
    if (
      key === this.payProviderCatalogKey &&
      (this.fundingOptions().length || this.payProviderSections().length)
    ) {
      return;
    }
    this.payProviderCatalogKey = key;

    let section = await this.fetchPayProviderSection(primary);
    if (!section && primary !== 'CHECKOUT') {
      section = await this.fetchPayProviderSection('CHECKOUT');
    }

    const participants = this.participantsFromSectionOrForm(section);
    const resolveInput = {
      role: 'PAYER' as const,
      participants,
      accounts: this.clientAccounts.debitable(),
      amount: this.gatewayDueAmount,
      activeRail: this.clientAccounts.active()?.rail,
      lastUsedRail: this.payMethodsResolver.lastUsedRail(),
      requireLinkedAccount: true
    };
    const methods = this.payMethodsResolver.resolveFunding(resolveInput);

    if (methods.length) {
      const preferredId =
        this.payMethodsResolver.prefer(methods, resolveInput) || methods[0]?.id || null;
      const preferred = methods.find((m) => m.id === preferredId) ?? methods[0];
      this.fundingOptions.set(methods);
      this.fundingSelectedId.set(preferredId);
      this.payProviderSections.set([]);
      this.payProviderSelectedId.set(preferred?.providerCode ?? null);
      if (preferred) {
        this.applyFundingSelection({
          accountId: preferred.account?.id,
          providerCode: preferred.providerCode,
          rail: preferred.providerCode
        });
      }
      return;
    }

    this.fundingOptions.set([]);
    if (!section) {
      this.payProviderSections.set([]);
      this.payProviderSelectedId.set(null);
      this.fundingSelectedId.set(null);
      return;
    }
    const preferredCode = this.preferredPayProvider(section.items);
    this.payProviderSections.set([{ ...section, selectedId: preferredCode }]);
    this.payProviderSelectedId.set(preferredCode);
    this.fundingSelectedId.set(preferredCode);
    if (preferredCode) {
      queueMicrotask(() => this.gatewayForm?.selectPayProvider(preferredCode));
    }
  }

  /** Participants depuis la présentation, sinon options FormIO `payProvider`. */
  private participantsFromSectionOrForm(
    section: CatalogSection | null
  ): Array<{
    code: string;
    label?: string;
    sub?: string;
    icon?: string;
    castingDefault?: boolean;
  }> {
    if (section?.items?.length) {
      return section.items.map((i) => ({
        code: String(i.meta?.['code'] || i.id),
        label: i.label,
        sub: i.sub,
        icon: i.icon,
        castingDefault: i.meta?.['default'] === true
      }));
    }
    const field = this.gatewayFormFields.find((f) => f.code === 'payProvider');
    return (field?.options || []).map((o) => ({
      code: String(o.value),
      label: o.label || String(o.value),
      sub: o.sub,
      icon: o.icon
    }));
  }

  /** Code produit catalogue pour la présentation des moyens de paiement. */
  private resolvePayCatalogProductCode(): string {
    const fromOrder = String(this.session.paymentOrder()?.productCode || '').trim().toUpperCase();
    const fromMeta = String(this.gatewayScreen?.meta?.['catalogServiceCode'] || '').trim().toUpperCase();
    return fromOrder || fromMeta || 'CHECKOUT';
  }

  private async fetchPayProviderSection(productCode: string): Promise<CatalogSection | null> {
    try {
      const layout = await firstValueFrom(this.api.getProductCatalog(productCode));
      const raw = (layout.sections || []).find(
        (s) => s.bindsTo === 'payProvider' && (s.items?.length ?? 0) > 0
      );
      return raw ? mapGatewayCatalogSection(raw) : null;
    } catch {
      return null;
    }
  }

  private preferredPayProvider(items: CatalogItem[]): string | null {
    if (!items.length) return null;
    const activeRail = this.clientAccounts.active()?.rail?.trim().toUpperCase();
    if (activeRail) {
      const match = items.find((i) => String(i.meta?.['code'] || i.id).toUpperCase() === activeRail);
      if (match) return String(match.meta?.['code'] || match.id);
    }
    const def = items.find((i) => i.meta?.['default'] === true);
    if (def) return String(def.meta?.['code'] || def.id);
    return String(items[0].meta?.['code'] || items[0].id);
  }

  /** Sélection depuis la présentation produit — aligne le FormGroup `payProvider`. */
  onPayProviderCatalogSelect(item: CatalogItem): void {
    const code = String(item.meta?.['code'] || item.id).trim().toUpperCase();
    this.applyFundingSelection({ accountId: undefined, providerCode: code, rail: code });
    this.payProviderSections.update((secs) =>
      secs.map((s) => ({ ...s, selectedId: code }))
    );
  }

  /** Sélection depuis `cm-funding-source` (SOURCE ou PAYER). */
  onFundingSelection(sel: FundingSelection): void {
    this.applyFundingSelection(sel);
    if (this.isSourceStep && sel.accountId) {
      this.sourceAccountChange.emit(sel.accountId);
    }
  }

  private applyFundingSelection(sel: FundingSelection): void {
    const code = sel.providerCode.trim().toUpperCase();
    const option =
      this.fundingOptions().find((o) => o.account?.id === sel.accountId) ||
      this.fundingOptions().find((o) => o.providerCode === code) ||
      null;

    this.fundingSelectedId.set(option?.id ?? sel.accountId ?? code);
    this.payProviderSelectedId.set(code);
    this.payMethodsResolver.remember(code);

    if (sel.accountId) {
      this.clientAccounts.select(sel.accountId);
    } else if (option?.account) {
      this.clientAccounts.select(option.account.id);
    }

    if (this.isPayProviderStep && code) {
      queueMicrotask(() => this.gatewayForm?.selectPayProvider(code));
    }
    if (this.isSourceStep) {
      queueMicrotask(() =>
        this.gatewayForm?.applyValues(this.sourceSubmitDefaults)
      );
    }
  }

  get isFundingStep(): boolean {
    return this.isPayProviderStep || this.isSourceStep;
  }

  get fundingRole(): FundingRole {
    return this.isPayProviderStep ? 'PAYER' : 'SOURCE';
  }

  get fundingLabel(): string {
    return this.isPayProviderStep ? 'Payer avec' : 'Compte à débiter';
  }

  /** Plusieurs comptes débitables : le client doit pouvoir en changer. */
  get hasSeveralDebitAccounts(): boolean {
    return this.fundingOptions().filter((o) => o.account).length > 1;
  }

  get fundingBlocked(): boolean {
    const id = this.fundingSelectedId();
    if (!id || !this.fundingOptions().length) return false;
    const m =
      this.fundingOptions().find((x) => x.id === id) ||
      this.fundingOptions().find((x) => x.providerCode === id);
    return m?.status === 'INSUFFICIENT' || m?.status === 'UNLINKED';
  }

  /** @deprecated Prefer fundingBlocked. */
  get payMethodBlocked(): boolean {
    return this.fundingBlocked;
  }

  /** Answers + payProvider retenu pour que le FormGroup survive un rebuild. */
  get gatewayPayFormInitial(): Record<string, unknown> {
    const base = { ...this.session.answers() };
    const pay = this.payProviderSelectedId();
    if (pay) {
      base['payProvider'] = pay;
    }
    if (this.isSourceStep) {
      Object.assign(base, this.sourceSubmitDefaults);
    }
    return base;
  }

  /**
   * Étape du compte émetteur — reconnue aux champs source (cash out, transfert…).
   * `phoneNumber` seul n'est pas un signal (carnet / INFOCLIENT : tél. du
   * bénéficiaire, pas de compte à débiter).
   */
  get isSourceStep(): boolean {
    const codes = new Set(this.gatewayFormFields.map((f) => f.code));
    if (codes.has('sourceAccount') || codes.has('sourceRail')) {
      return true;
    }
    // msisdn émetteur (cash-out…) — pas si le formulaire est un destinataire.
    if (codes.has('msisdn') && !codes.has('destinationProvider')) {
      return true;
    }
    return false;
  }

  /**
   * Étape « moyen de paiement » (facture / CHECKOUT) : le formulaire demande
   * `payProvider`. Reconnue aux champs, pas au formKey, pour rester robuste.
   */
  get isPayProviderStep(): boolean {
    return this.gatewayFormFields.some((f) => f.code === 'payProvider');
  }

  /** Montant dû / à retirer — affiché sur les steps payProvider et source. */
  get gatewayDueAmount(): number | null {
    if (!this.isPayProviderStep && !this.isSourceStep) {
      return null;
    }
    const fromOrder = this.session.paymentOrder()?.amount?.value;
    if (typeof fromOrder === 'number' && fromOrder > 0) {
      return fromOrder;
    }
    const answers = this.session.answers();
    for (const key of ['amount', 'amountDue', 'totalAmount']) {
      const n = Number(answers[key]);
      if (Number.isFinite(n) && n > 0) {
        return n;
      }
    }
    const data = this.gatewayScreen?.data as Record<string, unknown> | undefined;
    const fromData = Number(data?.['amount']);
    if (Number.isFinite(fromData) && fromData > 0) {
      return fromData;
    }
    return null;
  }

  /** Comptes proposés mid-flow : input page, sinon tous les débitables. */
  get resolvedSourceAccounts(): ClientAccountView[] {
    return this.sourceAccounts.length
      ? this.sourceAccounts
      : this.clientAccounts.debitable();
  }

  get canChangeSourceAccount(): boolean {
    return this.isSourceStep && this.resolvedSourceAccounts.length > 1;
  }

  /**
   * Compte réellement débité — même arbitrage que le préremplissage : le compte
   * actif s'il est éligible au rail du paiement, sinon le premier éligible.
   */
  get debitAccount(): ClientAccountView | null {
    const selectedId = this.fundingSelectedId();
    if (selectedId) {
      const fromOpt = this.fundingOptions().find((o) => o.id === selectedId)?.account;
      if (fromOpt) return fromOpt;
    }
    const candidates = this.resolvedSourceAccounts;
    const active = this.clientAccounts.active();
    if (active && candidates.some((a) => a.id === active.id)) {
      return active;
    }
    return candidates[0] ?? active;
  }

  /** Valeurs source injectées si le form gateway est entièrement masqué. */
  get sourceSubmitDefaults(): Record<string, unknown> {
    const account = this.debitAccount;
    const rail = (account?.rail || this.sourceRail || '').trim().toUpperCase();
    const defaults: Record<string, unknown> = {
      ...this.clientAccounts.gatewaySourceDefaults(rail || this.sourceRail)
    };
    if (rail) {
      defaults['sourceRail'] = rail;
      defaults['provider'] = rail;
    }
    if (account?.msisdn) {
      defaults['phoneNumber'] = account.msisdn;
      defaults['msisdn'] = account.msisdn;
    }
    return defaults;
  }

  /** Vrai si débiter ce compte suppose de recréer le paiement (autre rail). */
  needsRestart(account: ClientAccountView): boolean {
    const rail = this.sourceRail.trim().toUpperCase();
    return !!rail && account.rail.trim().toUpperCase() !== rail;
  }

  chooseSourceAccount(accountId: string): void {
    this.sourcePickerOpen.set(false);
    this.sourceAccountChange.emit(accountId);
  }

  /**
   * Réinjecte les valeurs de l'app dans le formulaire affiché. Nécessaire après
   * un changement de compte : le formulaire ne relit ses valeurs initiales que
   * s'il est encore vierge, et le client a pu saisir avant de changer d'avis.
   */
  applyGatewayDefaults(values: Record<string, unknown>): void {
    this.gatewayForm?.applyValues(values);
  }

  /** Récapitulatif calculé par le backend (montant, frais, source, destination). */
  get gatewayDisplayHtml(): string {
    return displayHtmlFromIntegrationScreen(this.gatewayScreen);
  }

  get gatewayHeaderTitle(): string {
    if (this.isPayProviderStep) {
      return 'Moyen de paiement';
    }
    if (this.isSourceStep) {
      return 'Compte à débiter';
    }
    // Le gateway renvoie souvent le code produit comme titre (`ACCOUNT_TRANSFER`) :
    // on préfère alors le nom lisible du produit.
    const t = String(this.gatewayScreen?.title || '').trim();
    if (t && !/^[A-Z0-9_]+$/.test(t)) return t;
    const product = String(this.session.answers()['productName'] || '').trim();
    if (product) return product;
    return t || 'Saisie';
  }

  get gatewayHeaderSub(): string {
    if (this.isPayProviderStep) {
      const due = this.gatewayDueAmount;
      if (due != null) {
        return `Acquittez ${formatFcfa(due)} via votre wallet.`;
      }
      return 'Choisissez le wallet qui débitera la facture.';
    }
    if (this.isSourceStep) {
      const due = this.gatewayDueAmount;
      if (due != null) {
        return `Retrait de ${formatFcfa(due)} — choisissez le compte source.`;
      }
      return 'Choisissez le compte qui sera débité.';
    }
    const journey = String(this.session.answers()['productJourneyCode'] || '').toUpperCase();
    const fields = this.gatewayFormFields;
    const billSelect = fields.find((f) => f.code === 'billReference' && (f.options?.length ?? 0) > 0);
    if (billSelect) {
      return `${billSelect.options!.length} facture(s) — choisissez celle à payer.`;
    }
    if (journey === 'PREPAID') return 'Indiquez le compteur et le montant à recharger.';
    if (journey === 'OPEN_BILLS') return 'Renseignez les références pour retrouver la facture.';
    if (this.gatewayScreen?.message) return String(this.gatewayScreen.message);
    if (this.isBillLike) return 'Complétez les champs pour poursuivre le paiement.';
    return 'Complétez les champs pour poursuivre l’opération.';
  }

  get gatewayBillerName(): string {
    const a = this.session.answers();
    const n = this.selectedBiller()?.name || a['billerName'] || a['productName'];
    if (typeof n === 'string' && n.trim()) return n;
    return this.isBillLike ? 'Facturier' : 'Opération';
  }

  get gatewayProductName(): string {
    const a = this.session.answers();
    // Hors facturier, la deuxième ligne du bandeau situe la destination plutôt
    // que de répéter le nom du produit déjà affiché au-dessus.
    const candidates = this.isBillLike
      ? [a['productName'], a['productJourneyCode']]
      : [a['destinationName'], a['productName'], a['productJourneyCode']];
    for (const c of candidates) {
      if (typeof c === 'string' && c.trim()) return c;
    }
    return 'Produit';
  }

  get gatewayBillerIcon(): string {
    if (this.selectedBiller()?.icon) return this.selectedBiller()!.icon;
    return this.isBillLike ? 'receipt-outline' : 'paper-plane-outline';
  }

  get gatewayHeroAmount(): boolean {
    const fields = this.gatewayFormFields;
    const money = fields.filter((f) => f.type === 'MONEY' || f.code === 'amount');
    return money.length === 1 && fields.length <= 3;
  }

  get gatewayAmountChips(): number[] {
    const raw = this.gatewayScreen?.data?.['amountChips'];
    if (Array.isArray(raw) && raw.every((x) => typeof x === 'number')) {
      return raw as number[];
    }
    // Form.io `properties.amountChips` sur le champ montant / MONEY.
    const fromField = this.gatewayFormFields.find(
      (f) =>
        (f.code === 'amount' || f.type === 'MONEY') &&
        Array.isArray(f.amountChips) &&
        f.amountChips.length > 0
    );
    if (fromField?.amountChips?.length) {
      return [...fromField.amountChips];
    }
    // Le formulaire de virement publié n'a pas encore de pastilles : même échelle
    // que le retrait, pour choisir le montant sans le saisir.
    const formKey = String(this.gatewayScreen?.formKey || '').toLowerCase();
    if (formKey === 'account-transfer-amount') {
      return [1000, 2000, 5000, 10000, 25000, 50000];
    }
    return [];
  }

  /** Libellé CTA issu des actions gateway (SUBMIT_FORM / primary), sinon Continuer. */
  get gatewaySubmitLabel(): string {
    if (this.isPayProviderStep) {
      return 'Payer';
    }
    const actions = this.gatewayScreen?.actions || [];
    const primary =
      actions.find((a) => String(a.style || '').toLowerCase() === 'primary') ||
      actions.find((a) => /SUBMIT/i.test(String(a.id || ''))) ||
      actions[0];
    const label = String(primary?.label || '').trim();
    return label || 'Continuer';
  }

  onGatewayFormSubmit(values: Record<string, unknown>): void {
    if (this.fundingBlocked) {
      return;
    }
    if (this.isSourceStep) {
      this.gatewayFormSubmit.emit({
        ...this.sourceSubmitDefaults,
        ...values
      });
      return;
    }
    const pay = this.payProviderSelectedId();
    if ((this.fundingOptions().length || this.payProviderSections().length) && pay) {
      this.payMethodsResolver.remember(pay);
      const account = this.debitAccount;
      this.gatewayFormSubmit.emit({
        ...values,
        payProvider: pay,
        payProviderCode: pay,
        ...(account?.id ? { sourceAccountId: account.id } : {}),
        ...(account?.number ? { sourceAccount: account.number, compteDebiteur: account.number } : {}),
        ...(account?.msisdn ? { phoneNumber: account.msisdn, msisdn: account.msisdn } : {}),
        ...(account?.holder ? { accountName: account.holder } : {})
      });
      return;
    }
    this.gatewayFormSubmit.emit(values);
  }

  get canPayBill(): boolean {
    return !!this.referenceDraft.trim() && (this.amountNumber > 0 || !!this.selectedBiller()?.amount);
  }

  get step(): JourneyStep | null {
    return this.session.currentStep();
  }

  get todayLabel(): string {
    const tag = this.i18n.locale() === 'en' ? 'en-GB' : 'fr-FR';
    return new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
  }

  /**
   * Code produit du paiement en cours — vide sur les parcours maquette
   * (ACCOUNT_SELECTOR, SEND_FORM…) qui n'ont pas encore d'ordre de paiement.
   */
  /** Exposé au template (data-sources / UI). */
  get activeProductCode(): string {
    return this.productCode;
  }

  private get productCode(): string {
    return String(this.session.paymentOrder()?.productCode || '').toUpperCase();
  }

  get isBillLike(): boolean {
    const code = this.productCode;
    // Sans code produit on retombe sur la seule indication disponible.
    return code ? BILL_LIKE_PRODUCTS.has(code) : !!this.session.answers()['billerName'];
  }

  private get isTransferLike(): boolean {
    return !this.isBillLike && !NON_TRANSFER_PRODUCTS.has(this.productCode);
  }

  /** Clés brutes (français) — traduites par `| t` dans le template. */
  get partyLabel(): string {
    return this.isBillLike ? 'Fournisseur' : 'Bénéficiaire';
  }

  /** Vide quand le canal n'est pas connu — la ligne est alors masquée. */
  get channelLabel(): string {
    const explicit = this.session.answers()['channel'];
    return explicit != null && String(explicit).trim() ? String(explicit) : '';
  }

  /** Délai fourni par la session / gateway — jamais inventé localement. */
  get delayLabel(): string {
    const a = this.session.answers();
    const d = a['delay'] ?? a['delayLabel'] ?? a['settlementDelay'];
    return d != null && String(d).trim() ? String(d) : '';
  }

  /**
   * Comptes proposés par l'étape `ACCOUNT_SELECTOR` : ceux du client, sauf si
   * l'appelant en impose une liste.
   */
  get accountOptions(): JourneyAccount[] {
    if (this.accounts.length) {
      return this.accounts;
    }
    return this.clientAccounts
      .debitable()
      .map((a) => ({ id: a.id, label: a.name, type: a.rail }));
  }

  get sourceFromLabel(): string {
    return this.i18n.t('confirm.from', { name: this.i18n.t(this.sourceAccount()?.name || '') });
  }

  get sendLimitLine(): string {
    const a = this.session.answers();
    const used = Number(a['limitUsed'] ?? a['usedLimit'] ?? NaN);
    const max = Number(a['limitMax'] ?? a['maxLimit'] ?? NaN);
    if (!Number.isFinite(used) || !Number.isFinite(max) || max <= 0) return '';
    return this.i18n.t('journey.sendLimit', {
      used: formatFcfa(used),
      max: formatFcfa(max)
    });
  }

  get billLimitLine(): string {
    const a = this.session.answers();
    const paid = Number(a['billPaid'] ?? a['paidAmount'] ?? NaN);
    const left = Number(a['billLeft'] ?? a['remainingAmount'] ?? NaN);
    if (!Number.isFinite(paid) || !Number.isFinite(left)) return '';
    return this.i18n.t('journey.billLimit', {
      paid: formatFcfa(paid),
      left: formatFcfa(left)
    });
  }

  /** Nom affiché du bénéficiaire / fournisseur ; `fallback` ajoute le contact courant. */
  partyName(fallback = false): string {
    const a = this.session.answers();
    const name = a['billerName'] || a['name'] || a['beneficiaryName'] || a['phoneNumber'];
    if (name) return String(name);
    if (!fallback || this.productCode) return '';
    return this.currentBeneficiary()?.name || '';
  }

  /** CTA RESULT — transfert / facture réussis uniquement. */
  canSchedulePayment(status: string | undefined): boolean {
    return status === 'SUCCESS' && SCHEDULE_ELIGIBLE_PRODUCTS.has(this.productCode);
  }

  scheduleThisPayment(): void {
    const po = this.session.paymentOrder();
    const a = this.session.answers();
    const amountRaw = po?.amount?.value ?? a['amount'];
    const amount = typeof amountRaw === 'number' ? amountRaw : Number(amountRaw || 0);
    void this.router.navigate(['/paiements-programmes-create'], {
      queryParams: {
        productCode: this.productCode || undefined,
        amount: Number.isFinite(amount) && amount > 0 ? amount : undefined,
        currency: po?.amount?.currency || a['currency'] || 'XOF',
        destinationProvider: a['destinationProvider'] || undefined,
        destPhone: a['phoneNumber'] || a['destPhone'] || undefined,
        destAccount: a['accountNumber'] || a['destAccount'] || undefined,
        beneficiaryLabel: a['beneficiaryName'] || a['name'] || undefined,
        billerCode: a['billerCode'] || undefined,
        subscriberReference: a['reference'] || a['subscriberReference'] || undefined,
        sourceRail: a['sourceType'] || a['sourceRail'] || undefined,
        sourcePaymentOrderId: po?.paymentOrderId || undefined,
        label: this.partyName() || undefined
      }
    });
  }

  get amountNumber(): number {
    return this.amountDraft ? parseInt(this.amountDraft, 10) || 0 : 0;
  }

  get amountDisplay(): string {
    return this.amountNumber ? formatAmount(this.amountNumber) : '0';
  }

  get feeAmount(): number {
    const a = this.session.answers();
    const raw = a['fees'] ?? a['fee'] ?? a['feeAmount'];
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'string' && raw.trim()) {
      const n = Number(raw.replace(/\s/g, '').replace(',', '.'));
      return Number.isFinite(n) ? n : 0;
    }
    return 0;
  }

  get feeLabel(): string {
    const fee = this.feeAmount;
    if (!fee && !this.delayLabel) return '';
    const delay = this.delayLabel ? this.i18n.t(this.delayLabel) : '';
    return fee
      ? this.i18n.t('flow.feeLine', { fee: formatFcfa(fee), delay })
      : this.i18n.t('flow.noFeeLine', { delay });
  }

  get limitPct(): number {
    const a = this.session.answers();
    const used = Number(a['limitUsed'] ?? a['usedLimit'] ?? NaN);
    const max = Number(a['limitMax'] ?? a['maxLimit'] ?? NaN);
    if (!Number.isFinite(used) || !Number.isFinite(max) || max <= 0) return 0;
    return Math.min(100, Math.round((used / max) * 100));
  }

  get billTotalLabel(): string {
    return formatAmount(this.amountNumber);
  }

  get summaryEntries(): Array<[string, string]> {
    const labels: Record<string, string> = {
      sourceLabel: 'Compte source',
      name: 'Bénéficiaire',
      beneficiaryName: 'Bénéficiaire',
      phoneNumber: 'Téléphone',
      motif: 'Motif',
      reference: 'Référence client',
      billerCode: 'Code',
      billerName: 'Fournisseur'
    };
    return Object.entries(this.session.answers())
      .filter(([k]) => !['sourceAccountId', 'sourceType', 'amount'].includes(k))
      .map(([k, v]) => [labels[k] || k, String(v)]);
  }

  get feeBase(): string {
    return formatAmount(Number(this.session.answers()['amount'] ?? 0));
  }

  fmtFcfa(n: number): string {
    return formatFcfa(n);
  }

  effectiveType(step: JourneyStep): string {
    return String(step.type).toUpperCase();
  }

  moneyChips(step: JourneyStep): number[] {
    const raw = step.meta?.['chips'];
    if (Array.isArray(raw) && raw.every((x) => typeof x === 'number')) {
      return raw as number[];
    }
    return [];
  }

  pickAccount(acc: JourneyAccount): void {
    this.session.patchAnswers({
      sourceType: acc.type,
      sourceAccountId: acc.id,
      sourceLabel: acc.label
    });
    this.session.next();
  }

  cycleBeneficiary(): void {
    if (!this.beneficiaries.length) return;
    this.beneficiaryIndex.update((i) => (i + 1) % this.beneficiaries.length);
  }

  cycleBiller(): void {
    if (!this.billers.length) return;
    this.billerIndex.update((i) => (i + 1) % this.billers.length);
  }

  confirmBeneficiary(): void {
    const b = this.currentBeneficiary();
    if (!b) return;
    this.session.patchAnswers({
      name: b.name,
      beneficiaryName: b.name,
      phoneNumber: b.phone
    });
    this.session.next();
  }

  pressAmountKey(key: string): void {
    if (!key || this.busy) return;
    if (key === '⌫') {
      this.amountDraft = this.amountDraft.slice(0, -1);
      return;
    }
    this.amountDraft = (this.amountDraft + key).slice(0, 8);
  }

  submitSendForm(): void {
    const b = this.currentBeneficiary();
    const amount = Number(this.amountDraft);
    if (!b || !amount || amount < 1) return;
    this.session.patchAnswers({
      sourceType: this.sourceAccount()?.rail || '',
      sourceAccountId: this.sourceAccount()?.id || '',
      sourceLabel: this.sourceAccount()?.name || '',
      name: b.name,
      beneficiaryName: b.name,
      phoneNumber: b.phone,
      amount,
      channel: this.channelChips[this.channelIndex()] || '',
      ...(this.motifDraft.trim() ? { motif: this.motifDraft.trim() } : {})
    });
    // CDC: crée l'ordre puis le plugin avance vers PIN
    this.createOrder.emit();
  }

  selectBiller(b: CorisBiller): void {
    this.selectedBiller.set(b);
    this.referenceDraft = b.reference || this.referenceDraft;
    this.amountDraft = b.amount != null ? String(b.amount) : this.amountDraft;
  }

  /** Résout depuis catalogBillers / billers inputs — pas de table mock locale. */
  pickBillerByCode(code: string, amountOverride?: number): void {
    const fromCatalog = this.catalogBillers.find((b) => b.code === code);
    const fromBillers = this.billers.find((b) => b.code === code);
    const b: CorisBiller | null = fromCatalog
      ? fromCatalog
      : fromBillers
        ? {
            code: fromBillers.code,
            name: fromBillers.name,
            sub: '',
            icon: 'receipt-outline'
          }
        : null;
    if (!b) return;
    this.selectBiller({
      ...b,
      amount: amountOverride ?? b.amount
    });
  }

  clearBiller(): void {
    this.selectedBiller.set(null);
    this.clearProducts.emit();
  }

  submitBillForm(): void {
    const bill = this.selectedBiller();
    const amount = this.amountNumber || bill?.amount || 0;
    const reference = this.referenceDraft.trim();
    if (!bill || !reference || amount < 1) return;
    const src = this.payFromAccounts()[this.payFromIndex()] || this.sourceAccount();
    this.session.patchAnswers({
      billerCode: bill.code,
      billerName: bill.name,
      reference,
      amount,
      sourceType: src?.rail || '',
      sourceAccountId: src?.id || '',
      sourceLabel: src?.name || '',
      autoPay: this.autoPay()
    });
    this.createOrder.emit();
  }

  onForm(values: Record<string, unknown>): void {
    this.session.patchAnswers(values);
    this.session.next();
  }

  confirmSummary(): void {
    this.createOrder.emit();
  }

  pressKey(key: string): void {
    if (!key || this.busy || key === '00') return;
    const len = this.pinLength;
    if (key === '⌫') {
      this.pin.update((p) => p.slice(0, -1));
      return;
    }
    if (this.pin().length >= len) return;
    const next = (this.pin() + key).slice(0, len);
    this.pin.set(next);
    if (next.length === len) {
      this.confirmOtp.emit(next);
    }
  }

  pressBiometric(): void {
    if (this.busy || this.isOtpChallenge) return;
    this.pin.set('0000');
    this.confirmOtp.emit('0000');
  }

  clearPin(): void {
    this.pin.set('');
  }

  amountLabel(orderAmount?: number): string {
    const value = orderAmount ?? Number(this.session.answers()['amount'] ?? 0);
    return formatFcfa(value);
  }

  resultTitle(status: string): string {
    if (status === 'SUCCESS') {
      if (this.isBillLike) return this.i18n.t('Facture payée');
      return this.i18n.t(this.isTransferLike ? 'Transfert envoyé' : 'Opération réussie');
    }
    if (isAmbiguousStatus(status as never)) return this.i18n.t('Transaction en cours');
    if (status === 'FAILED' || status === 'CANCELLED') return this.i18n.t('Échec de la transaction');
    return this.i18n.t('Transaction');
  }

  displayMessage(status: string): string {
    if (status === 'UNKNOWN' || status === 'PENDING' || status === 'PROCESSING') {
      return this.i18n.t('Votre transaction est en cours de vérification.');
    }
    if (status === 'FAILED') return this.i18n.t('Le paiement a échoué.');
    if (status === 'SUCCESS') {
      const name = this.partyName();
      const amount = Number(this.session.answers()['amount'] ?? 0);
      if (name && amount && (this.isBillLike || this.isTransferLike)) {
        const params = { amount: formatFcfa(amount), name: this.i18n.t(name) };
        return this.i18n.t(this.isBillLike ? 'journey.billPaidBody' : 'journey.sentBody', params);
      }
      return this.i18n.t('Paiement effectué avec succès.');
    }
    return '';
  }
}
