; electron-builder picks this file up from build/ by itself.
; Uninstalling removes what Arty registers for itself: its start-at-sign-in entry (app.setLoginItemSettings names it
; after the AppUserModelId) and the notification activator COM class (TOAST_ACTIVATOR_CLSID in electron/main.cjs).
; An update keeps them, so turning Arty off in Windows' startup apps survives updates.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "so.arty.desktop"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "so.arty.desktop"
    DeleteRegKey HKCU "Software\Classes\CLSID\{0719FBCD-A2B7-4D83-AAA2-4EC84DB572A1}"
  ${endIf}
!macroend
