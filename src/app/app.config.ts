import { ApplicationConfig, APP_INITIALIZER, importProvidersFrom } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, RouteReuseStrategy, Router } from '@angular/router';
import { IonicRouteStrategy } from '@ionic/angular';
import { IonicModule } from '@ionic/angular';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth.service';
import { EventBusService } from './core/event-bus/event-bus.service';
import { I18nService } from './core/i18n/i18n.service';
import { PluginManagerService } from './core/plugin/plugin-manager.service';
import { mergePluginRoutes } from './core/plugin/merge-plugin-routes';
import { APP_EVENTS } from './core/plugin/plugin.types';
import { QuickActionsService } from './core/quick-actions/quick-actions.service';
import { TransferPlugin } from './plugins/transfer/transfer.plugin';
import { BillPaymentPlugin } from './plugins/bill-payment/bill-payment.plugin';
import { CashWithdrawalPlugin } from './plugins/cash-withdrawal/cash-withdrawal.plugin';
import { WalletBankPlugin } from './plugins/wallet-bank/wallet-bank.plugin';
import { AirtimePlugin } from './plugins/airtime/airtime.plugin';
import { QrPlugin } from './plugins/qr/qr.plugin';
import { CardPlugin } from './plugins/card/card.plugin';
import { ChequePlugin } from './plugins/cheque/cheque.plugin';
import { SavingsPlugin } from './plugins/savings/savings.plugin';
import { AccountPlugin } from './plugins/account/account.plugin';
import { AccountLinkPlugin } from './plugins/account-link/account-link.plugin';
import { AuthPlugin } from './plugins/auth/auth.plugin';
import { HistoryPlugin } from './plugins/history/history.plugin';
import { InsurancePlugin } from './plugins/insurance/insurance.plugin';
import { FuelCardPlugin } from './plugins/fuel-card/fuel-card.plugin';
import { TontinePlugin } from './plugins/tontine/tontine.plugin';
import { CoffrePlugin } from './plugins/coffre/coffre.plugin';
import { BudgetPlugin } from './plugins/budget/budget.plugin';
import { BeneficiairesPlugin } from './plugins/beneficiaires/beneficiaires.plugin';
import { PaiementsProgrammesPlugin } from './plugins/paiements-programmes/paiements-programmes.plugin';
import { FidelitePlugin } from './plugins/fidelite/fidelite.plugin';
import { ParrainagePlugin } from './plugins/parrainage/parrainage.plugin';
import { MarketplacePlugin } from './plugins/marketplace/marketplace.plugin';
import { DemandeArgentPlugin } from './plugins/demande-argent/demande-argent.plugin';
import { SplitPlugin } from './plugins/split/split.plugin';
import { InsightsPlugin } from './plugins/insights/insights.plugin';
import { CarteControlesPlugin } from './plugins/carte-controles/carte-controles.plugin';
import { MarchandPlugin } from './plugins/marchand/marchand.plugin';
import { ScolaritePlugin } from './plugins/scolarite/scolarite.plugin';
import { CotisationsPlugin } from './plugins/cotisations/cotisations.plugin';
import { DiasporaPlugin } from './plugins/diaspora/diaspora.plugin';
import { AbonnementsPlugin } from './plugins/abonnements/abonnements.plugin';
import { EpargneChallengePlugin } from './plugins/epargne-challenge/epargne-challenge.plugin';
import { AlertesPlugin } from './plugins/alertes/alertes.plugin';
import { SupportPlugin } from './plugins/support/support.plugin';
import { RelevesPlugin } from './plugins/releves/releves.plugin';
import { RibPlugin } from './plugins/rib/rib.plugin';
import { DecouvertPlugin } from './plugins/decouvert/decouvert.plugin';
import { LivretPlugin } from './plugins/livret/livret.plugin';
import { ChequierNumPlugin } from './plugins/chequier-num/chequier-num.plugin';
import { MultiCartesPlugin } from './plugins/multi-cartes/multi-cartes.plugin';
import { Validation3dsPlugin } from './plugins/validation-3ds/validation-3ds.plugin';
import { WalletPayPlugin } from './plugins/wallet-pay/wallet-pay.plugin';
import { PlafondsCartePlugin } from './plugins/plafonds-carte/plafonds-carte.plugin';
import { CreditPersoPlugin } from './plugins/credit-perso/credit-perso.plugin';
import { CreditImmoPlugin } from './plugins/credit-immo/credit-immo.plugin';
import { MicroCreditPlugin } from './plugins/micro-credit/micro-credit.plugin';
import { PlacementsPlugin } from './plugins/placements/placements.plugin';
import { KycPlugin } from './plugins/kyc/kyc.plugin';
import { RdvAgencePlugin } from './plugins/rdv-agence/rdv-agence.plugin';
import { ReclamationsPlugin } from './plugins/reclamations/reclamations.plugin';
import { SecuriteComptePlugin } from './plugins/securite-compte/securite-compte.plugin';
import { AgencesGabPlugin } from './plugins/agences-gab/agences-gab.plugin';
import { PharmaciesGardePlugin } from './plugins/pharmacies-garde/pharmacies-garde.plugin';
import { DepotMobilePlugin } from './plugins/depot-mobile/depot-mobile.plugin';
import { RetraitCodePlugin } from './plugins/retrait-code/retrait-code.plugin';
import { MealTicketPlugin } from './plugins/meal-ticket/meal-ticket.plugin';
import { CheckoutPlugin } from './plugins/checkout/checkout.plugin';
import { ResumePlugin } from './plugins/resume/resume.plugin';
import { RtgsPlugin } from './plugins/rtgs/rtgs.plugin';
import { SwiftPlugin } from './plugins/swift/swift.plugin';
import { PromoPlugin } from './plugins/promo/promo.plugin';

/**
 * Plug board compile-time — ajouter/retirer un plugin =
 * dossier `plugins/<id>/` + une ligne `register` ici.
 * Les routes feature sont montées depuis `plugin.routes()` (pas dans app.routes).
 * Tools (`kind: 'tool'`) : pas de catalogue UI, routes/capabilities seulement.
 */
function bootstrapShell(
  auth: AuthService,
  plugins: PluginManagerService,
  quick: QuickActionsService,
  router: Router,
  i18n: I18nService,
  events: EventBusService
) {
  return async () => {
    await auth.bootstrap();
    await i18n.bootstrap();
    // Tools d’abord (disponibles pour les features).
    plugins.register(new CheckoutPlugin());
    plugins.register(new ResumePlugin());
    // Features.
    plugins.register(new TransferPlugin());
    plugins.register(new RtgsPlugin());
    plugins.register(new SwiftPlugin());
    plugins.register(new BillPaymentPlugin());
    plugins.register(new CashWithdrawalPlugin());
    plugins.register(new WalletBankPlugin());
    plugins.register(new AirtimePlugin());
    plugins.register(new QrPlugin());
    plugins.register(new CardPlugin());
    plugins.register(new ChequePlugin());
    plugins.register(new SavingsPlugin());
    plugins.register(new InsurancePlugin());
    plugins.register(new FuelCardPlugin());
    plugins.register(new TontinePlugin());
    plugins.register(new CoffrePlugin());
    plugins.register(new BudgetPlugin());
    plugins.register(new BeneficiairesPlugin());
    plugins.register(new PaiementsProgrammesPlugin());
    plugins.register(new FidelitePlugin());
    plugins.register(new ParrainagePlugin());
    plugins.register(new MarketplacePlugin());
    plugins.register(new DemandeArgentPlugin());
    plugins.register(new SplitPlugin());
    plugins.register(new InsightsPlugin());
    plugins.register(new CarteControlesPlugin());
    plugins.register(new MarchandPlugin());
    plugins.register(new ScolaritePlugin());
    plugins.register(new CotisationsPlugin());
    plugins.register(new DiasporaPlugin());
    plugins.register(new AbonnementsPlugin());
    plugins.register(new EpargneChallengePlugin());
    plugins.register(new AlertesPlugin());
    plugins.register(new SupportPlugin());
    plugins.register(new RelevesPlugin());
    plugins.register(new RibPlugin());
    plugins.register(new DecouvertPlugin());
    plugins.register(new LivretPlugin());
    plugins.register(new ChequierNumPlugin());
    plugins.register(new MultiCartesPlugin());
    plugins.register(new Validation3dsPlugin());
    plugins.register(new WalletPayPlugin());
    plugins.register(new PlafondsCartePlugin());
    plugins.register(new CreditPersoPlugin());
    plugins.register(new CreditImmoPlugin());
    plugins.register(new MicroCreditPlugin());
    plugins.register(new PlacementsPlugin());
    plugins.register(new KycPlugin());
    plugins.register(new RdvAgencePlugin());
    plugins.register(new ReclamationsPlugin());
    plugins.register(new SecuriteComptePlugin());
    plugins.register(new AgencesGabPlugin());
    plugins.register(new PharmaciesGardePlugin());
    plugins.register(new DepotMobilePlugin());
    plugins.register(new RetraitCodePlugin());
    plugins.register(new MealTicketPlugin());
    plugins.register(new PromoPlugin());
    plugins.register(new AccountPlugin());
    plugins.register(new AccountLinkPlugin());
    plugins.register(new AuthPlugin());
    plugins.register(new HistoryPlugin());

    const applyPlugins = async () => {
      const buckets = await plugins.bootstrap();
      router.resetConfig(mergePluginRoutes(routes, buckets.root, buckets.tabs));
      await quick.bootstrap();
    };

    await applyPlugins();

    // Cold start : permissions JWT absentes → plugins gated exclus.
    // Après PIN / enrôlement : recharger offre + droits (Cash In/Out, transferts, etc.).
    events.ofType(APP_EVENTS.USER_LOGGED_IN).subscribe(() => void applyPlugins());
  };
}

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    importProvidersFrom(IonicModule.forRoot({ mode: 'ios' })),
    provideRouter(routes),
    provideHttpClient(),
    {
      provide: APP_INITIALIZER,
      useFactory: bootstrapShell,
      deps: [
        AuthService,
        PluginManagerService,
        QuickActionsService,
        Router,
        I18nService,
        EventBusService
      ],
      multi: true
    }
  ]
};
