const isMacSigningEnabled = process.env.ARTY_ENABLE_MAC_SIGNING === "1";

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: "com.arty.desktop",
  productName: "Arty",
  asar: true,
  directories: {
    buildResources: "build",
    output: "dist-electron",
  },
  files: ["electron/main.cjs", "electron/nitro-launcher.cjs", "package.json"],
  extraResources: [
    {
      from: ".output",
      to: "nuxt",
      filter: ["**/*"],
    },
    {
      from: "build/icon.png",
      to: "icon.png",
    },
    {
      from: ".env",
      to: ".env",
      filter: [".env"],
    },
  ],
  protocols: [
    {
      name: "Arty",
      schemes: ["arty"],
    },
  ],
  mac: {
    artifactName: "${productName}-${version}-mac-${arch}.${ext}",
    category: "public.app-category.productivity",
    icon: "build/icon.icns",
    ...(isMacSigningEnabled
      ? {
          hardenedRuntime: true,
          gatekeeperAssess: false,
          entitlements: "build/entitlements.mac.plist",
          entitlementsInherit: "build/entitlements.mac.plist",
        }
      : {
          identity: null,
        }),
  },
  win: {
    artifactName: "${productName}-${version}-win-${arch}-setup.${ext}",
    icon: "build/icon.ico",
    target: ["nsis"],
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
};
