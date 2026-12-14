import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.herbalph.app",
  appName: "Herbal PH",
  webDir: "out",
  android: {
    allowMixedContent: false,
  },
};

export default config;
