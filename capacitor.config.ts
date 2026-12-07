import type { CapacitorConfig } from "@capacitor/cli";
import { CAPACITOR_APP_ID } from "./lib/nativeAppLinks";

const serverUrl =
  process.env.CAPACITOR_SERVER_URL ?? "https://ayokah.co.uk";

const config: CapacitorConfig = {
  appId: CAPACITOR_APP_ID,
  appName: "Àyòkáh",
  webDir: "capacitor-shell",
  server: {
    url: serverUrl,
    cleartext: serverUrl.startsWith("http://"),
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: "#FFFFFF",
      showSpinner: false,
    },
  },
  ios: {
    contentInset: "automatic",
  },
  experimental: {
    ios: {
      spm: {
        packageOptions: {
          "@capacitor-firebase/messaging": { symlink: true },
        },
      },
    },
  },
};

export default config;
