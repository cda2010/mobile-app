import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gateway.payment2.mobile',
  appName: 'Paiement 2',
  webDir: 'www',
  server: {
    androidScheme: 'https'
  }
};

export default config;
