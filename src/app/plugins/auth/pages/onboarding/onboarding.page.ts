import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { IonicModule } from '@ionic/angular';
import { firstValueFrom } from 'rxjs';
import {
  EnrolementChampForm,
  EnrolementDocument,
  EnrolementEcran,
  EnrolementIndicatif,
  EnrolementOperateur,
  EnrolementVue,
  EnrolementWorkflow,
  Payment2ApiClient
} from '../../../../core/api/payment2-api.client';
import { AuthService } from '../../../../core/auth/auth.service';
import { TranslatePipe } from '../../../../core/i18n/translate.pipe';
import { OB_PROMISES } from '../../../../core/coris-data/onboarding';
import { PinDotsComponent, PinPadComponent } from '../../../../shell/home/pin-pad.component';

type Step = 'welcome' | 'formulaire' | 'recap' | 'pin' | 'choice' | 'entre' | 'ouvert' | 'termine' | 'connexion';

interface LigneRecap {
  libelle: string;
  valeur: string;
  drapeau?: string;
}

/** Enrôlement : les écrans viennent du workflow et des formulaires du catalogue. */
@Component({
  standalone: true,
  imports: [IonicModule, TranslatePipe, RouterLink, PinDotsComponent, PinPadComponent],
  templateUrl: './onboarding.page.html',
  styleUrls: ['./onboarding.page.scss']
})
export class OnboardingPage {
  private readonly router = inject(Router);
  private readonly api = inject(Payment2ApiClient);
  private readonly auth = inject(AuthService);

  readonly promises = OB_PROMISES;
  readonly step = signal<Step>('welcome');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly demoCode = signal<string | null>(null);
  readonly nomAffiche = signal<string | null>(null);
  readonly recapCompte = signal<{ libelle: string; valeur: string }[]>([]);
  readonly connu = signal(false);
  readonly identifiant = signal<string | null>(null);
  readonly motDePasse = signal('');
  readonly confirmationMotDePasse = signal('');
  readonly numeroCompte = signal<string | null>(null);
  readonly choix = signal<{ maison: string; libelle: string }[]>([]);
  readonly ecran = signal<EnrolementEcran | null>(null);
  readonly valeurs = signal<Record<string, string>>({});
  readonly fichierIndex = signal(0);
  readonly fichiersPrets = signal(false);
  readonly piecesDemandees = signal<EnrolementDocument[]>([]);
  readonly consentement = signal(false);
  readonly saisiePin = signal('');
  readonly confirmationPin = signal(false);
  readonly phase = signal<'question' | 'fse' | 'ligne' | 'numero'>('question');
  readonly famille = signal<'MOBILE_MONEY' | 'BANQUE'>('MOBILE_MONEY');
  readonly operateurs = signal<EnrolementOperateur[]>([]);
  readonly indicatifs = signal<EnrolementIndicatif[]>([]);
  readonly indicatif = signal('');
  readonly indicatifPays = signal('');
  readonly telephone = signal('');
  readonly jours = Array.from({ length: 31 }, (_, index) => String(index + 1).padStart(2, '0'));
  readonly mois = [
    { valeur: '01', libelle: 'Janvier' },
    { valeur: '02', libelle: 'Février' },
    { valeur: '03', libelle: 'Mars' },
    { valeur: '04', libelle: 'Avril' },
    { valeur: '05', libelle: 'Mai' },
    { valeur: '06', libelle: 'Juin' },
    { valeur: '07', libelle: 'Juillet' },
    { valeur: '08', libelle: 'Août' },
    { valeur: '09', libelle: 'Septembre' },
    { valeur: '10', libelle: 'Octobre' },
    { valeur: '11', libelle: 'Novembre' },
    { valeur: '12', libelle: 'Décembre' }
  ];
  private readonly datesPartielles = signal<Record<string, { jour: string; mois: string; annee: string }>>({});
  private readonly fse = signal<EnrolementOperateur | null>(null);

  private workflow: EnrolementWorkflow | null = null;
  private dossierId: string | null = null;
  private pays = '';
  private pile: string[] = [];
  private reponses = new Map<string, Record<string, string>>();
  private issue: 'ouvrir' | 'ouvrir-compte' | 'terminer' | 'enregistrer' | 'session' = 'ouvrir';
  private codeChoisi = '';

  titre(): string {
    if (this.step() === 'connexion') return 'Connexion';
    if (this.step() === 'entre') return 'Compte reconnu';
    if (this.step() === 'ouvert') return 'Compte ouvert';
    if (this.step() === 'termine') return 'Numéro enregistré';
    if (this.step() === 'choice') return 'Quel compte est le vôtre ?';
    if (this.step() === 'recap') return 'Récapitulatif';
    return this.ecran()?.titre || 'Enrôlement';
  }

  paysAffiche(): { code: string; nom: string } | null {
    const etape = this.ecran()?.etape;
    if ((etape !== 'PORTEFEUILLE' && etape !== 'COMPTE') || !this.pays) return null;
    const option = this.ecranPour('PAYS')
      ?.champs.find((champ) => champ.code === 'pays')
      ?.options.find((item) => item.valeur === this.pays);
    return { code: this.pays, nom: option?.libelle ?? this.pays };
  }

  texte(): string {
    if (this.step() === 'connexion') return 'Choisissez le mot de passe de votre identifiant. Le code secret reste sur cet appareil.';
    if (this.step() === 'entre') return 'Vous pouvez continuer avec ce compte.';
    if (this.step() === 'ouvert') return 'Le dossier est accepté. Le portefeuille est ouvert.';
    if (this.step() === 'termine') return 'Aucun portefeuille n’a été ouvert.';
    if (this.step() === 'recap') return 'Vérifiez vos informations avant de valider.';
    return '';
  }

  recapitulatif(): LigneRecap[] {
    const lignes: LigneRecap[] = [];
    for (const etape of ['PAYS', 'PORTEFEUILLE', 'COMPTE', 'TELEPHONE', 'IDENTITE', 'PROPOSER', 'SUITE', 'ADRESSE', 'PIECE']) {
      this.ajouterEtape(lignes, etape);
      const valeurs = this.reponses.get(etape);
      if (valeurs?.['fseLibelle']) {
        lignes.push({
          libelle: etape === 'PORTEFEUILLE' ? 'Mobile Money' : 'Banque',
          valeur: valeurs['fseLibelle']
        });
      }
      if (etape === 'PORTEFEUILLE' && valeurs?.['telephone']) {
        lignes.push({
          libelle: 'Téléphone',
          valeur: `${valeurs['indicatif'] || ''} ${valeurs['telephone']}`.trim(),
          drapeau: this.drapeau(valeurs['indicatifPays'] || '')
        });
      }
    }
    return lignes;
  }

  champsVisibles(): EnrolementChampForm[] {
    if (this.phase() === 'fse' || this.phase() === 'ligne') return [];
    const champs = this.ecran()?.champs ?? [];
    if (this.phase() === 'numero') return champs.filter((champ) => champ.code === 'numero');
    const visibles = champs.filter((champ) => {
      if (champ.type === 'FILE') return false;
      if (champ.code === 'typeDocument' && this.fichierIndex() > 0) return false;
      if (champ.code === 'numero' && this.phase() !== 'numero') return false;
      if (champ.code === 'telephone' && this.ecran()?.etape === 'TELEPHONE') return false;
      return true;
    });
    const fichier = this.fichierCourant();
    if (fichier && (this.valeurs()['typeDocument'] || '').trim()) {
      visibles.push(fichier);
    }
    return visibles;
  }

  fichierCourant(): EnrolementChampForm | null {
    return this.fichiers()[this.fichierIndex()] ?? null;
  }

  private fichiers(): EnrolementChampForm[] {
    return this.piecesDemandees().map((document) => ({
      code: document.face.toLowerCase(),
      libelle: document.libelle,
      type: 'FILE',
      requis: document.requis,
      options: []
    }));
  }

  formulaireIncomplet(): boolean {
    if (this.phase() === 'ligne' || this.ecran()?.etape === 'TELEPHONE') {
      return this.indicatif().replace(/\D/g, '').length < 1 || !this.telephone().trim();
    }
    const reponse = this.valeurs()['reponse'];
    return this.champsVisibles().some((champ) => {
      if (champ.type === 'FILE') return false;
      const demande = champ.requis || (champ.code === 'numero' && reponse === 'OUI');
      return demande && !(this.valeurs()[champ.code] || '').trim();
    });
  }

  goHome(): void {
    void this.router.navigateByUrl('/login');
  }

  async start(): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      this.workflow = await firstValueFrom(this.api.enrolementWorkflow());
      this.pile = [];
      this.pays = '';
      this.reponses.clear();
      this.issue = 'ouvrir';
      this.consentement.set(false);
      this.reinitialiserPin();
      this.montrer('PAYS');
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  back(): void {
    this.error.set(null);
    if (this.step() === 'pin') {
      this.saisiePin.set('');
      this.codeChoisi = '';
      if (this.confirmationPin()) {
        this.confirmationPin.set(false);
        return;
      }
      this.step.set('recap');
      return;
    }
    if (this.step() === 'recap') {
      this.step.set('formulaire');
      return;
    }
    if (this.step() === 'formulaire' && (this.phase() === 'ligne' || this.phase() === 'numero')) {
      this.phase.set('fse');
      this.error.set(null);
      return;
    }
    if (this.step() === 'formulaire' && this.phase() === 'fse') {
      this.phase.set('question');
      this.error.set(null);
      return;
    }
    this.pile.pop();
    const precedent = this.pile.pop();
    if (!precedent) {
      this.step.set('welcome');
      return;
    }
    this.montrer(precedent);
  }

  onChamp(code: string, event: Event): void {
    const valeur = (event.target as HTMLInputElement | HTMLSelectElement).value;
    this.valeurs.update((actuel) => ({ ...actuel, [code]: valeur }));
  }

  choisir(code: string, valeur: string): void {
    this.valeurs.update((actuel) => ({ ...actuel, [code]: valeur }));
    if (code === 'pays') {
      this.pays = valeur;
      this.memoriser();
      this.montrer('PORTEFEUILLE');
      return;
    }
    if (code === 'typeDocument') {
      this.fichierIndex.set(0);
      this.fichiersPrets.set(false);
      this.piecesDemandees.set([]);
      void this.chargerPieces(valeur);
    }
  }

  private async chargerPieces(typeDocument: string): Promise<void> {
    if (!this.dossierId) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      this.piecesDemandees.set(await firstValueFrom(this.api.enrolementPieces(this.dossierId, typeDocument)));
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  choisirFse(operateur: EnrolementOperateur): void {
    this.fse.set(operateur);
    if (this.famille() === 'MOBILE_MONEY') {
      this.phase.set('ligne');
      void this.preparerIndicatif();
      return;
    }
    this.phase.set('numero');
  }

  choisirIndicatif(item: EnrolementIndicatif): void {
    this.indicatif.set(item.indicatif);
    this.indicatifPays.set(item.code);
  }

  onIndicatif(event: Event): void {
    const chiffres = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4);
    const affiche = chiffres ? `+${chiffres}` : '+';
    this.indicatif.set(affiche);
    const trouve = this.indicatifs().find((item) => item.indicatif.replace(/\D/g, '') === chiffres);
    this.indicatifPays.set(trouve?.code ?? '');
    (event.target as HTMLInputElement).value = affiche;
  }

  onTelephone(event: Event): void {
    this.telephone.set((event.target as HTMLInputElement).value);
  }

  iconeChamp(champ: { code: string; type: string }): string {
    const code = champ.code.toLowerCase();
    if (code === 'code') return 'keypad-outline';
    if (code.includes('telephone') || champ.type === 'PHONE') return 'call-outline';
    if (code.includes('date')) return 'calendar-outline';
    if (code === 'nom' || code === 'prenom') return 'person-outline';
    if (code.includes('sexe')) return 'male-female-outline';
    if (code.includes('piece') || code === 'numero') return 'card-outline';
    if (code.includes('latitude') || code.includes('longitude')) return 'locate-outline';
    if (code.includes('postal')) return 'mail-outline';
    if (code.includes('country') || code.includes('national') || code === 'pays') return 'flag-outline';
    if (
      code.includes('region') ||
      code.includes('province') ||
      code.includes('commune') ||
      code.includes('city') ||
      code.includes('district') ||
      code.includes('street') ||
      code.includes('arrond') ||
      code.includes('sector') ||
      code.includes('landmark')
    ) {
      return 'location-outline';
    }
    if (code.includes('building') || code.includes('floor') || code.includes('unit')) return 'business-outline';
    return 'create-outline';
  }

  iconeSexe(valeur: string): string {
    if (valeur === 'F') return 'woman-outline';
    if (valeur === 'M') return 'man-outline';
    return 'person-outline';
  }

  annees(code: string): string[] {
    const courante = new Date().getFullYear();
    const debut = code === 'dateValidite' ? courante : courante - 100;
    const fin = code === 'dateValidite' ? courante + 15 : courante;
    const liste: string[] = [];
    for (let annee = fin; annee >= debut; annee--) liste.push(String(annee));
    return liste;
  }

  partieDate(code: string, cle: 'jour' | 'mois' | 'annee'): string {
    return this.partiesDate(code)[cle];
  }

  choisirPartieDate(code: string, cle: 'jour' | 'mois' | 'annee', event: Event): void {
    const parties = { ...this.partiesDate(code), [cle]: (event.target as HTMLSelectElement).value };
    this.datesPartielles.update((actuel) => ({ ...actuel, [code]: parties }));
    const complete = parties.annee && parties.mois && parties.jour ? `${parties.annee}-${parties.mois}-${parties.jour}` : '';
    const valide = complete && this.dateValide(complete) ? complete : '';
    this.valeurs.update((actuel) => ({ ...actuel, [code]: valide }));
  }

  private partiesDate(code: string): { jour: string; mois: string; annee: string } {
    const partiel = this.datesPartielles()[code];
    if (partiel) return partiel;
    const iso = this.valeurs()[code] || '';
    const [annee = '', mois = '', jour = ''] = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-') : [];
    return { jour, mois, annee };
  }

  private dateValide(iso: string): boolean {
    const [annee, mois, jour] = iso.split('-').map(Number);
    const date = new Date(annee, mois - 1, jour);
    return date.getFullYear() === annee && date.getMonth() === mois - 1 && date.getDate() === jour;
  }

  dateAffichee(valeur: string): string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) return '';
    const [annee, mois, jour] = valeur.split('-').map(Number);
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
      new Date(annee, mois - 1, jour)
    );
  }

  private async ouvrirFse(famille: 'MOBILE_MONEY' | 'BANQUE'): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      const pays = famille === 'MOBILE_MONEY' ? this.pays : undefined;
      const liste = await firstValueFrom(this.api.enrolementOperateurs(famille, pays));
      this.famille.set(famille);
      this.operateurs.set(liste);
      this.phase.set('fse');
      if (!liste.length) this.error.set('Aucun FSE n’est proposé pour ce choix.');
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  private async preparerIndicatif(): Promise<void> {
    if (!this.indicatifs().length) {
      try {
        this.indicatifs.set(await firstValueFrom(this.api.enrolementIndicatifs()));
      } catch (err) {
        this.error.set(messageDe(err));
        return;
      }
    }
    const choisi = this.indicatifs().find((item) => item.code === this.pays) ?? this.indicatifs()[0];
    if (choisi) this.choisirIndicatif(choisi);
  }

  drapeau(code: string): string {
    if (!/^[A-Za-z]{2}$/.test(code)) return '';
    return String.fromCodePoint(
      ...code
        .toUpperCase()
        .split('')
        .map((lettre) => 0x1f1e6 + lettre.charCodeAt(0) - 65)
    );
  }

  async continuer(): Promise<void> {
    this.memoriser();
    const etape = this.ecran()?.etape;
    const valeurs = this.valeurs();
    if (etape === 'PORTEFEUILLE') {
      if (this.phase() === 'ligne') {
        const choisi = this.fse();
        if (!choisi) return;
        this.valeurs.update((actuel) => ({
          ...actuel,
          fse: choisi.codeFse,
          fseLibelle: choisi.libelle,
          indicatif: this.indicatif(),
          indicatifPays: this.indicatifPays(),
          telephone: this.telephone()
        }));
        this.memoriser();
        await this.lancer(() => this.api.enrolementInfos(choisi.codeFse, this.indicatif(), this.telephone(), this.pays));
      } else if (valeurs['reponse'] === 'OUI') {
        await this.ouvrirFse('MOBILE_MONEY');
      } else if (valeurs['reponse'] === 'NON') {
        this.montrer('COMPTE');
      }
      return;
    }
    if (etape === 'COMPTE') {
      if (this.phase() === 'numero') {
        const choisi = this.fse();
        if (!choisi) return;
        this.valeurs.update((actuel) => ({ ...actuel, fse: choisi.codeFse, fseLibelle: choisi.libelle }));
        this.memoriser();
        await this.lancer(() => this.api.enrolementCompte(valeurs['numero'] || '', undefined, choisi.codeFse));
      } else if (valeurs['reponse'] === 'OUI') {
        await this.ouvrirFse('BANQUE');
      } else if (valeurs['reponse'] === 'NON') {
        this.montrer('TELEPHONE');
      }
      return;
    }
    if (etape === 'TELEPHONE') {
      this.valeurs.update((actuel) => ({
        ...actuel,
        telephone: this.telephone(),
        indicatif: this.indicatif(),
        indicatifPays: this.indicatifPays()
      }));
      this.memoriser();
      await this.lancer(() => this.api.enrolementTelephone(this.telephone()));
      return;
    }
    if (etape === 'CODE') {
      if (!this.dossierId) return;
      await this.lancer(() => this.api.enrolementCode(this.dossierId!, valeurs['code'] || ''));
      return;
    }
    if (etape === 'PROPOSER') {
      if (valeurs['reponse'] === 'OUI' && this.dossierId) {
        await this.lancer(() => this.api.enrolementProposer(this.dossierId!));
      } else if (this.dossierId) {
        this.issue = 'terminer';
        this.montrerRecap();
      }
      return;
    }
    if (etape === 'SUITE' && this.dossierId) {
      const choix = valeurs['reponse'];
      if (choix !== 'CREATION' && choix !== 'IDENTIFICATION') return;
      this.busy.set(true);
      this.error.set(null);
      try {
        const vue = await firstValueFrom(this.api.enrolementSuite(this.dossierId, choix));
        if (choix === 'CREATION') {
          this.issue = 'ouvrir-compte';
          this.montrerRecap();
        } else {
          this.issue = 'ouvrir';
          this.appliquer(vue);
        }
      } catch (err) {
        this.error.set(messageDe(err));
      } finally {
        this.busy.set(false);
      }
      return;
    }
    if (etape === 'PAYS') {
      this.pays = valeurs['pays'] || '';
      this.montrer('PORTEFEUILLE');
      return;
    }
    if (etape === 'IDENTITE' && this.dossierId) {
      const champs: Record<string, string> = {};
      for (const champ of this.ecran()?.champs ?? []) {
        if (champ.code !== 'nom' && champ.code !== 'prenom' && champ.code !== 'dateNaissance') {
          champs[champ.code] = (valeurs[champ.code] || '').trim();
        }
      }
      await this.lancer(() =>
        this.api.enrolementDossier(this.dossierId!, {
          pays: this.pays,
          nom: (valeurs['nom'] || '').trim(),
          prenom: (valeurs['prenom'] || '').trim(),
          dateNaissance: valeurs['dateNaissance'] || undefined,
          champs
        })
      );
      return;
    }
    if (etape === 'ADRESSE' && this.dossierId) {
      const champs: Record<string, string> = {};
      for (const champ of this.ecran()?.champs ?? []) {
        champs[champ.code] = (valeurs[champ.code] || '').trim();
      }
      await this.lancer(() => this.api.enrolementAdresse(this.dossierId!, champs));
    }
  }

  async chercherCompte(maison: string): Promise<void> {
    await this.lancer(() => this.api.enrolementCompte(this.valeurs()['numero'] || '', maison));
  }

  async deposer(event: Event): Promise<void> {
    const champ = this.fichierCourant();
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const typeDocument = (this.valeurs()['typeDocument'] || '').trim();
    if (!file || !this.dossierId || !champ || !typeDocument) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      await firstValueFrom(
        this.api.enrolementPiece(
          this.dossierId,
          faceDe(champ.code),
          file.type || 'image/jpeg',
          versBase64(bytes),
          typeDocument
        )
      );
      const suivants = this.fichiers();
      const index = this.fichierIndex() + 1;
      const pieces = { ...(this.reponses.get('PIECE') ?? {}), typeDocument, [champ.code]: 'ok' };
      this.reponses.set('PIECE', pieces);
      if (index < suivants.length) this.fichierIndex.set(index);
      else {
        this.fichiersPrets.set(true);
        this.issue = 'ouvrir';
        this.montrerRecap();
      }
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  montrerRecap(): void {
    this.consentement.set(false);
    this.step.set('recap');
  }

  onConsentement(event: Event): void {
    this.consentement.set((event.target as HTMLInputElement).checked);
  }

  definirCode(): void {
    if (!this.consentement()) return;
    this.reinitialiserPin();
    this.step.set('pin');
  }

  enregistrer(): void {
    this.issue = 'enregistrer';
    this.definirCode();
  }

  onPin(valeur: string): void {
    this.saisiePin.set(valeur);
    this.error.set(null);
    if (valeur.length < 4) return;
    setTimeout(() => void this.codeSaisi(valeur), 160);
  }

  private async codeSaisi(valeur: string): Promise<void> {
    if (this.step() !== 'pin' || this.saisiePin() !== valeur) return;
    if (!this.confirmationPin()) {
      this.codeChoisi = valeur;
      this.saisiePin.set('');
      this.confirmationPin.set(true);
      return;
    }
    if (valeur !== this.codeChoisi) {
      this.reinitialiserPin();
      this.error.set('Les codes ne correspondent pas, choisissez-le à nouveau');
      return;
    }
    if (this.issue === 'session') {
      try {
        await this.auth.completeEnrollment(valeur);
      } catch (err) {
        this.error.set(messageDe(err));
      }
      return;
    }
    await this.valider();
  }

  private reinitialiserPin(): void {
    this.saisiePin.set('');
    this.codeChoisi = '';
    this.confirmationPin.set(false);
  }

  saisirMotDePasse(event: Event): void {
    this.motDePasse.set((event.target as HTMLInputElement).value);
  }

  saisirConfirmation(event: Event): void {
    this.confirmationMotDePasse.set((event.target as HTMLInputElement).value);
  }

  motDePassePret(): boolean {
    return this.motDePasse().length >= 8 && this.motDePasse() === this.confirmationMotDePasse();
  }

  async connecter(): Promise<void> {
    if (!this.dossierId || !this.motDePassePret() || this.busy()) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const vue = await firstValueFrom(this.api.enrolementConnexion(this.dossierId, this.motDePasse()));
      this.appliquer(vue);
      const identifiant = vue.identifiant || this.identifiant();
      if (!identifiant) return;
      await this.auth.verifyCredentials(identifiant, this.motDePasse());
      this.motDePasse.set('');
      this.confirmationMotDePasse.set('');
      if (this.codeChoisi.length === 4) {
        await this.auth.completeEnrollment(this.codeChoisi);
        return;
      }
      this.reinitialiserPin();
      this.issue = 'session';
      this.step.set('pin');
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  async valider(): Promise<void> {
    if (!this.dossierId || !this.consentement()) return;
    if (this.issue === 'terminer') {
      await this.lancer(() => this.api.enrolementTerminer(this.dossierId!));
      return;
    }
    if (this.issue === 'enregistrer') {
      await this.lancer(() => this.api.enrolementEnregistrer(this.dossierId!));
      return;
    }
    await this.lancer(() => this.api.enrolementOuvrir(this.dossierId!));
  }

  private memoriser(): void {
    const etape = this.ecran()?.etape;
    if (!etape || etape === 'CODE') return;
    this.reponses.set(etape, { ...this.valeurs() });
  }

  private ajouterEtape(lignes: LigneRecap[], etape: string): void {
    const valeurs = this.reponses.get(etape);
    const variante = etape === 'IDENTITE' || etape === 'PIECE' ? this.pays : undefined;
    const ecran = this.ecranPour(etape, variante);
    if (!valeurs || !ecran) return;
    const reponse = valeurs['reponse'];
    for (const champ of ecran.champs) {
      if (champ.code === 'code') continue;
      if (champ.type === 'TEXT' && !champ.requis && reponse !== 'OUI') continue;
      const brut = (valeurs[champ.code] || '').trim();
      if (!brut) continue;
      if (champ.type === 'FILE' && this.piecesDemandees().length) {
        const demandee = this.piecesDemandees().some((document) => document.face.toLowerCase() === champ.code);
        if (!demandee) continue;
      }
      const option = champ.options.find((item) => item.valeur === brut);
      const date = champ.type === 'DATE' ? this.dateAffichee(brut) : '';
      const demandee = this.piecesDemandees().find((document) => document.face.toLowerCase() === champ.code);
      const avecIndicatif = champ.code === 'telephone' && valeurs['indicatif'];
      lignes.push({
        libelle: demandee?.libelle ?? champ.libelle,
        valeur: champ.type === 'FILE'
          ? 'Photo ajoutée'
          : avecIndicatif
            ? `${valeurs['indicatif']} ${brut}`.trim()
            : (date || option?.libelle || brut),
        drapeau: champ.code === 'pays' || champ.code === 'countryCode'
          ? this.drapeau(brut)
          : avecIndicatif
            ? this.drapeau(valeurs['indicatifPays'] || '')
            : undefined
      });
    }
  }

  private montrer(etape: string, variante?: string): void {
    const ecran = this.ecranPour(etape, variante);
    if (!ecran) {
      this.error.set('Le workflow ne publie pas cette étape.');
      return;
    }
    this.ecran.set(ecran);
    this.valeurs.set(
      etape === 'PAYS' && this.pays
        ? { pays: this.pays }
        : etape === 'ADRESSE'
          ? { countryCode: this.pays }
          : {}
    );
    this.fichierIndex.set(0);
    this.fichiersPrets.set(false);
    this.piecesDemandees.set([]);
    this.datesPartielles.set({});
    this.phase.set('question');
    this.fse.set(null);
    if (etape === 'TELEPHONE') {
      this.telephone.set('');
      void this.preparerIndicatif();
    }
    this.pile.push(etape);
    this.step.set('formulaire');
  }

  private ecranPour(etape: string, variante?: string): EnrolementEcran | null {
    if (variante) {
      const special = this.workflow?.variantes?.[etape]?.[variante];
      if (special) return special;
    }
    return this.workflow?.ecrans.find((ecran) => ecran.etape === etape) ?? null;
  }

  private async lancer(appel: () => ReturnType<Payment2ApiClient['enrolementPortefeuille']>): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      this.appliquer(await firstValueFrom(appel()));
    } catch (err) {
      this.error.set(messageDe(err));
    } finally {
      this.busy.set(false);
    }
  }

  private appliquer(vue: EnrolementVue): void {
    if (vue.id) this.dossierId = vue.id;
    if (vue.code) this.demoCode.set(vue.code);
    if (vue.nom) this.nomAffiche.set(vue.nom);
    this.recapCompte.set(vue.recap ?? []);
    this.connu.set(!!vue.connu);
    this.identifiant.set(vue.identifiant ?? null);
    if (vue.numeroCompte) this.numeroCompte.set(vue.numeroCompte);
    if (vue.choix?.length) {
      this.choix.set(vue.choix);
      this.step.set('choice');
      return;
    }
    switch (vue.etape) {
      case 'CODE':
        this.montrer('CODE');
        break;
      case 'ENTRE':
        this.step.set('entre');
        break;
      case 'DOSSIER':
        this.montrer('IDENTITE', this.pays);
        break;
      case 'ADRESSE':
        this.montrer('ADRESSE');
        break;
      case 'PROPOSER':
        this.montrer('PROPOSER');
        break;
      case 'SUITE':
        this.montrer('SUITE');
        break;
      case 'PIECE':
        this.montrer('PIECE', this.pays);
        break;
      case 'OUVERT':
        this.step.set('ouvert');
        break;
      case 'TERMINE':
        this.step.set('termine');
        break;
      case 'CONNEXION':
        this.step.set('connexion');
        break;
      default:
        break;
    }
  }
}

function faceDe(code: string): 'RECTO' | 'VERSO' | 'SELFIE' {
  const face = code.toUpperCase();
  if (face === 'VERSO' || face === 'SELFIE') return face;
  return 'RECTO';
}

function versBase64(bytes: Uint8Array): string {
  let binary = '';
  const taille = 0x8000;
  for (let index = 0; index < bytes.length; index += taille) {
    binary += String.fromCharCode(...bytes.subarray(index, index + taille));
  }
  return btoa(binary);
}

function messageDe(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const body = err.error as { message?: string } | null;
    if (body?.message) return body.message;
  }
  return 'Le parcours n’a pas pu continuer.';
}
