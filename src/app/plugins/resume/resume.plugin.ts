import { PluginRoute } from '@coris/plugin-sdk';
import { ToolPlugin } from '../_shared/tool-plugin';
import { MESSAGES } from './i18n';

/**
 * Tool reprise — termine une opération laissée en attente
 * (formulaire à compléter, code à saisir), notamment après validation.
 * Non exposé dans Services / home / quick actions : on y entre par l'historique.
 */
export class ResumePlugin extends ToolPlugin {
  readonly id = 'resume';
  readonly name = 'Reprise d’opération';

  override routes(): PluginRoute[] {
    return [
      {
        path: 'resume/:paymentId',
        parent: 'root',
        loadComponent: () => import('./pages/resume/resume.page').then((m) => m.ResumePage)
      }
    ];
  }

  override messages() {
    return MESSAGES;
  }

  override capabilities() {
    return [
      {
        id: 'RESUME',
        description: 'Reprise d’un paiement en attente à partir de son identifiant'
      }
    ];
  }
}
