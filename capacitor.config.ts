import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smartkids4.learn',
  appName: 'Smart Kids 4',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#FAF9F6',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
