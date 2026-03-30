const isMacSigningEnabled = process.env.SKARP_ENABLE_MAC_SIGNING === "1";

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: "com.skarp.desktop",
  productName: "Skarp",
  asar: true,
  protocols: [
    {
      name: "Skarp",
      schemes: ["skarp"],
    },
  ],
  directories: {
    output: "dist-electron",
    buildResources: "build",
  },
  files: ["electron/**/*", "package.json"],
  extraResources: [
    {
      from: ".output",
      to: "nuxt",
      filter: ["**/*"],
    },
  ],
  mac: {
    category: "public.app-category.productivity",
    icon: "build/icon.icns",
    artifactName: "${productName}-${version}-mac-${arch}.${ext}",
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
    icon: "build/icon.ico",
    target: ["nsis"],
    artifactName: "${productName}-${version}-win-${arch}-setup.${ext}",
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
  },
};
