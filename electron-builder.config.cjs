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
  // A shell around the hosted app: Electron built-ins only, no server bundle, env file or node_modules.
  files: ["electron/main.cjs", "electron/preload.cjs", "package.json", "!node_modules/**"],
  npmRebuild: false,
  extraResources: [
    {
      from: "build/icon.png",
      to: "icon.png",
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
    // Icon Composer file: electron-builder compiles Assets.car (Liquid Glass) and a legacy icns from it.
    icon: "build/arty.icon",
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
