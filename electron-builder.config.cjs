const isMacSigningEnabled = process.env.ARTY_ENABLE_MAC_SIGNING === "1";

/** @type {import('electron-builder').Configuration} */
module.exports = {
  appId: "so.arty.desktop",
  productName: "Arty",
  asar: true,
  directories: {
    // The packaged app is electron/ with its own package.json, so only its dependencies ship, not the web app's.
    app: "electron",
    buildResources: "build",
    output: "dist-electron",
  },
  // A shell around the hosted app: no server bundle or env file.
  files: ["main.cjs", "preload.cjs", "control-strip.html", "control-strip.cjs", "windows-input.cjs"],
  // Installers and their latest*.yml live on R2 (scripts/release.mjs uploads them); the app checks here for updates.
  publish: { provider: "generic", url: "https://downloads.arty.so" },
  npmRebuild: false,
  extraResources: [
    {
      from: "build/icon.png",
      to: "icon.png",
    },
    {
      from: "public/favicon.ico",
      to: "tray.ico",
    },
    {
      from: "build/tray-unread.ico",
      to: "tray-unread.ico",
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
    // The zip is what electron-updater installs from on macOS (and what latest-mac.yml describes); the dmg is for first installs.
    target: ["dmg", "zip"],
    // Icon Composer file: electron-builder compiles Assets.car (Liquid Glass) and a legacy icns from it.
    icon: "build/arty.icon",
    // What macOS shows when a call first turns on the mic or camera.
    extendInfo: {
      NSMicrophoneUsageDescription: "Arty, görüşmelerde sesini iletmek için mikrofonu kullanır.",
      NSCameraUsageDescription: "Arty, görüntülü görüşmelerde kamerayı kullanır.",
    },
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
