import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { FirstOpTutorialOverlayComponent } from './shell/first-op-tutorial/first-op-tutorial.overlay';
import { addIcons } from 'ionicons';
import {
  home,
  homeOutline,
  person,
  personOutline,
  timeOutline,
  swapHorizontal,
  swapHorizontalOutline,
  receiptOutline,
  shieldCheckmarkOutline,
  notificationsOutline,
  eyeOutline,
  eyeOffOutline,
  paperPlaneOutline,
  arrowDownOutline,
  cartOutline,
  walletOutline,
  cardOutline,
  grid,
  gridOutline,
  chevronDownOutline,
  chevronForwardOutline,
  backspaceOutline,
  shareOutline,
  lockClosedOutline,
  checkmarkCircle,
  peopleOutline,
  shieldOutline,
  settingsOutline,
  helpCircleOutline,
  logOutOutline,
  phonePortraitOutline,
  wifiOutline,
  tvOutline,
  ticketOutline,
  carOutline,
  navigateOutline,
  flashOutline,
  calendarOutline,
  gameControllerOutline,
  heartOutline
} from 'ionicons/icons';

addIcons({
  home,
  'home-outline': homeOutline,
  person,
  'person-outline': personOutline,
  'time-outline': timeOutline,
  'swap-horizontal': swapHorizontal,
  'swap-horizontal-outline': swapHorizontalOutline,
  'receipt-outline': receiptOutline,
  'shield-checkmark-outline': shieldCheckmarkOutline,
  'notifications-outline': notificationsOutline,
  'eye-outline': eyeOutline,
  'eye-off-outline': eyeOffOutline,
  'paper-plane-outline': paperPlaneOutline,
  'arrow-down-outline': arrowDownOutline,
  'cart-outline': cartOutline,
  'wallet-outline': walletOutline,
  'card-outline': cardOutline,
  grid,
  'grid-outline': gridOutline,
  'chevron-down-outline': chevronDownOutline,
  'chevron-forward-outline': chevronForwardOutline,
  'backspace-outline': backspaceOutline,
  'share-outline': shareOutline,
  'lock-closed-outline': lockClosedOutline,
  'checkmark-circle': checkmarkCircle,
  'people-outline': peopleOutline,
  'shield-outline': shieldOutline,
  'settings-outline': settingsOutline,
  'help-circle-outline': helpCircleOutline,
  'log-out-outline': logOutOutline,
  'phone-portrait-outline': phonePortraitOutline,
  'wifi-outline': wifiOutline,
  'tv-outline': tvOutline,
  'ticket-outline': ticketOutline,
  'car-outline': carOutline,
  'navigate-outline': navigateOutline,
  'flash-outline': flashOutline,
  'calendar-outline': calendarOutline,
  'game-controller-outline': gameControllerOutline,
  'heart-outline': heartOutline
});

@Component({
  selector: 'p2-root',
  standalone: true,
  imports: [IonicModule, FirstOpTutorialOverlayComponent],
  template: `
    <ion-app>
      <ion-router-outlet />
      <p2-first-op-tutorial />
    </ion-app>
  `
})
export class AppComponent {}
