/** Bannières promo affichées sous la grille services. */
export interface HomePromo {
  id: string;
  /** Pastille discrète (ex. Offre, Nouveau). */
  eyebrow: string;
  title: string;
  body: string;
  cta: string;
  route: string;
  icon: string;
  /** Variante visuelle du dégradé. */
  tone: 'blue' | 'mint' | 'navy' | 'sand';
  /** Plugin cible — masqué si le plugin n’est pas chargé. */
  pluginId?: string;
  /** Image CMS (URL absolue). */
  imageUrl?: string;
  imageAlt?: string;
}
