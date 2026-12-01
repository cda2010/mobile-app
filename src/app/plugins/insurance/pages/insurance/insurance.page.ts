import { Component } from '@angular/core';
import { PluginHubComponent } from '../../../../shell/plugin-hub/plugin-hub.component';

/** Hub Assurance — menu interne du plugin. */
@Component({
  standalone: true,
  imports: [PluginHubComponent],
  templateUrl: './insurance.page.html'
})
export class InsurancePage {}
