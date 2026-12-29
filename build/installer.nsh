; Custom NSIS hooks for Tony Squawk (included via electron-builder.yml).
; 1. On install or update, refreshes any existing Tony Squawk shortcut pinned to the Windows taskbar.
; 2. Adds a finish-page checkbox option to pin Tony Squawk to the Windows taskbar.

!macro customHeader
  !define MUI_FINISHPAGE_SHOWREADME
  !define MUI_FINISHPAGE_SHOWREADME_TEXT "Add Tony Squawk to the Windows taskbar"
  !define MUI_FINISHPAGE_SHOWREADME_FUNCTION PinTonySquawkToTaskbar
!macroend

!macro customInstall
  ; Update any existing Tony Squawk shortcut in the Windows taskbar so it points to this install.
  nsExec::ExecToLog 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$tb = Join-Path $env:APPDATA ''Microsoft\Internet Explorer\Quick Launch\User Pinned\TaskBar''; if (Test-Path -LiteralPath $tb) { $ws = New-Object -ComObject WScript.Shell; Get-ChildItem -LiteralPath $tb -Filter ''*.lnk'' -ErrorAction SilentlyContinue | ForEach-Object { try { $sc = $ws.CreateShortcut($_.FullName); $hay = ($_.Name + '' '' + $sc.TargetPath + '' '' + $sc.Arguments + '' '' + $sc.WorkingDirectory + '' '' + $sc.Description); if ($hay -match ''(?i)tony[\s_-]*squawk'') { $sc.TargetPath = ''$INSTDIR\TonySquawk.exe''; $sc.Arguments = ''''; $sc.WorkingDirectory = ''$INSTDIR''; $sc.IconLocation = ''$INSTDIR\TonySquawk.exe,0''; $sc.Description = ''Tony Squawk''; $sc.Save() } } catch {} } }"'
!macroend

Function PinTonySquawkToTaskbar
  ; Try the Windows Shell taskbarpin verb on the Start Menu shortcut; refresh icon cache.
  nsExec::ExecToLog 'powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$dir = Join-Path $env:APPDATA ''Microsoft\Windows\Start Menu\Programs''; $lnk = Join-Path $dir ''Tony Squawk.lnk''; $ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut($lnk); $sc.TargetPath = ''$INSTDIR\TonySquawk.exe''; $sc.Arguments = ''''; $sc.WorkingDirectory = ''$INSTDIR''; $sc.IconLocation = ''$INSTDIR\TonySquawk.exe,0''; $sc.Description = ''Tony Squawk''; $sc.Save(); try { $sh = New-Object -ComObject Shell.Application; $ns = $sh.Namespace($dir); $it = $ns.ParseName(''Tony Squawk.lnk''); if ($it) { foreach ($v in $it.Verbs()) { if (($v.Name -replace ''&'','''') -match ''(?i)pin to taskbar|taskbarpin'') { $v.DoIt(); Start-Sleep -Milliseconds 500; break } } } } catch {}"'
FunctionEnd
