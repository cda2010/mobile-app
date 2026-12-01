import { Capacitor } from '@capacitor/core';
import { environment } from '../../../environments/environment';

const IDENTIFIANT = 'p2.appareil';
const FICHE = 'p2.appareil.fiche';

/** Identifiant stable de cette installation. Il ne quitte pas l'appareil, sauf pour être reconnu. */
export function identifiantAppareil(): string {
  const existant = localStorage.getItem(IDENTIFIANT);
  if (existant) return existant;
  const cree = crypto.randomUUID();
  localStorage.setItem(IDENTIFIANT, cree);
  return cree;
}

export function descriptionAppareil(): { nom: string; plateforme: 'IOS' | 'ANDROID' | 'WEB' } {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') return { nom: 'iPhone', plateforme: 'IOS' };
  if (platform === 'android') return { nom: 'Android', plateforme: 'ANDROID' };
  const ua = navigator.userAgent;
  if (/iPad/.test(ua)) return { nom: 'iPad', plateforme: 'WEB' };
  if (/iPhone/.test(ua)) return { nom: 'iPhone', plateforme: 'WEB' };
  if (/Android/.test(ua)) return { nom: 'Android', plateforme: 'WEB' };
  if (/Mac/.test(ua)) return { nom: 'Mac', plateforme: 'WEB' };
  if (/Windows/.test(ua)) return { nom: 'Windows', plateforme: 'WEB' };
  return { nom: 'Navigateur', plateforme: 'WEB' };
}

/** Déclare ou rafraîchit cet appareil une fois le mot de passe prouvé. */
export async function declarerAppareil(token: string): Promise<void> {
  const description = descriptionAppareil();
  const reponse = await fetch(`${environment.identityBaseUrl}/me/appareils`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({
      appareilId: identifiantAppareil(),
      nom: description.nom,
      plateforme: description.plateforme
    })
  });
  if (!reponse.ok) {
    throw new Error(await message(reponse, "L'appareil n'a pas été enregistré"));
  }
  const vue = (await reponse.json()) as { id?: string };
  if (vue.id) localStorage.setItem(FICHE, vue.id);
}

/** Code oublié ou coffre effacé : coupe la session de cette installation. */
export async function oublierAppareil(token: string): Promise<void> {
  const fiche = localStorage.getItem(FICHE);
  if (!fiche) return;
  const reponse = await fetch(`${environment.identityBaseUrl}/me/appareils/${fiche}/revoquer`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({ oubli: true })
  });
  if (!reponse.ok && reponse.status !== 404) {
    throw new Error(await message(reponse, "L'appareil n'a pas été révoqué"));
  }
  localStorage.removeItem(FICHE);
}

/**
 * L'identité ne liste que les appareils encore actifs.
 * Une fiche absente de cette liste a été révoquée.
 * Une erreur réseau ne conclut pas à une révocation.
 */
export async function appareilEstActif(token: string): Promise<boolean> {
  const fiche = localStorage.getItem(FICHE);
  if (!fiche) return true;
  let reponse: Response;
  try {
    reponse = await fetch(`${environment.identityBaseUrl}/me/appareils`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch {
    return true;
  }
  if (!reponse.ok) return true;
  const liste = (await reponse.json()) as { id?: string }[];
  if (!Array.isArray(liste)) return true;
  return liste.some((appareil) => appareil.id === fiche);
}

async function message(reponse: Response, defaut: string): Promise<string> {
  try {
    const corps = (await reponse.json()) as { message?: string };
    return corps.message || defaut;
  } catch {
    return defaut;
  }
}
