; electron-builder picks this file up from build/ by itself.
; Uninstalling removes Arty's start-at-sign-in entry (app.setLoginItemSettings names it after the AppUserModelId).
; An update keeps it, so turning Arty off in Windows' startup apps survives updates.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "so.arty.desktop"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "so.arty.desktop"
  ${endIf}
!macroend
