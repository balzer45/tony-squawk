// Windows taskbar shortcut discovery, update, and pinning for Tony Squawk.
// Called automatically after an in-game update on Windows, or directly via:
//   node desktop/taskbar.mjs --sync
//   node desktop/taskbar.mjs --pin
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

export const SHORTCUT_NAME = 'Tony Squawk';
export const APP_USER_MODEL_ID = 'com.tonysquawk.app';

/** Escape a string for a PowerShell single-quoted literal. */
export const psQuote = (s) => `'${String(s ?? '').replace(/'/g, "''")}'`;

/** True when a Windows .lnk filename or properties look like a Tony Squawk shortcut. */
export function isTonySquawkShortcut({ fileName = '', targetPath = '', args = '', workingDir = '', description = '' } = {}) {
  const hay = [fileName, targetPath, args, workingDir, description].join(' ').toLowerCase();
  return /tony[\s_-]*squawk/.test(hay);
}

/** A folder written the Windows way ("C:\\..."), which keeps its backslashes when this runs on a Mac. */
const windowsPaths = (root) => process.platform === 'win32' || /^[a-zA-Z]:[\\/]/.test(String(root ?? ''));

/** Determine the best executable, arguments, working directory, and icon for the current installation. */
export function resolveLaunchTarget(root, { execPath = process.execPath, packaged } = {}) {
  const P = windowsPaths(root) ? path.win32 : path;   /* a Windows folder is written with backslashes, even when this runs on a Mac */
  const exeName = P.basename(execPath || '').toLowerCase();
  const isPackaged = packaged ?? (exeName === 'tonysquawk.exe');
  const iconFile = P.join(root, 'build', 'icon.ico');
  const hasIco = existsSync(iconFile);

  if (isPackaged) {
    return {
      targetPath: execPath,
      args: '',
      workingDir: P.dirname(execPath),
      iconLocation: `${execPath},0`,
      description: SHORTCUT_NAME,
    };
  }

  if (exeName === 'electron.exe') {
    return {
      targetPath: execPath,
      args: `"${P.join(root, 'desktop', 'main.mjs')}"`,
      workingDir: root,
      iconLocation: hasIco ? `${iconFile},0` : `${execPath},0`,
      description: SHORTCUT_NAME,
    };
  }

  const localElectron = P.join(root, 'runtime', 'electron', 'electron.exe');
  if (existsSync(localElectron)) {
    return {
      targetPath: localElectron,
      args: `"${P.join(root, 'desktop', 'main.mjs')}"`,
      workingDir: root,
      iconLocation: hasIco ? `${iconFile},0` : `${localElectron},0`,
      description: SHORTCUT_NAME,
    };
  }

  const appBat = P.join(root, 'Tony Squawk (Windows App).bat');
  const winBat = P.join(root, 'Tony Squawk (Windows).bat');
  const targetPath = existsSync(appBat) ? appBat : winBat;
  return {
    targetPath,
    args: '',
    workingDir: root,
    iconLocation: hasIco ? `${iconFile},0` : '',
    description: SHORTCUT_NAME,
  };
}

/** Default Windows User Pinned TaskBar folder. */
export function taskbarDir(env = process.env) {
  const appData = env.APPDATA || '';
  return appData ? path.join(appData, 'Microsoft', 'Internet Explorer', 'Quick Launch', 'User Pinned', 'TaskBar') : '';
}

/** Default Windows per-user Start Menu Programs folder. */
export function startMenuDir(env = process.env) {
  const appData = env.APPDATA || '';
  return appData ? path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs') : '';
}

const SHELL_NOTIFY_PS = `
try {
  Add-Type -Namespace TonyShell -Name Native -MemberDefinition '[System.Runtime.InteropServices.DllImport("shell32.dll")] public static extern void SHChangeNotify(int wEventId, uint uFlags, System.IntPtr dwItem1, System.IntPtr dwItem2);' -ErrorAction SilentlyContinue
  [TonyShell.Native]::SHChangeNotify(0x08000000, 0x0000, [System.IntPtr]::Zero, [System.IntPtr]::Zero)
} catch {}
`;

/** Build the PowerShell script that scans TaskBar shortcuts, updates matching ones, and returns JSON. */
export function buildSyncScript(target, { dir, alsoUpdateDirs = [] } = {}) {
  const dirs = [dir, ...alsoUpdateDirs].filter(Boolean);
  const dirArray = dirs.map(psQuote).join(', ');
  return `
$ErrorActionPreference = 'Stop'
$taskbarDir = ${psQuote(dir)}
$scanDirs = @(${dirArray})
$targetPath = ${psQuote(target.targetPath)}
$targetArgs = ${psQuote(target.args)}
$workingDir = ${psQuote(target.workingDir)}
$iconLoc = ${psQuote(target.iconLocation)}
$desc = ${psQuote(target.description || SHORTCUT_NAME)}
$ws = New-Object -ComObject WScript.Shell
$updated = @()
$foundInTaskbar = $false

foreach ($d in $scanDirs) {
  if (-not $d -or -not (Test-Path -LiteralPath $d)) { continue }
  $links = Get-ChildItem -LiteralPath $d -Filter '*.lnk' -ErrorAction SilentlyContinue
  foreach ($f in $links) {
    try {
      $sc = $ws.CreateShortcut($f.FullName)
      $hay = ($f.Name + ' ' + $sc.TargetPath + ' ' + $sc.Arguments + ' ' + $sc.WorkingDirectory + ' ' + $sc.Description)
      if ($hay -match '(?i)tony[\\s_-]*squawk') {
        if ($d -eq $taskbarDir) { $foundInTaskbar = $true }
        $changed = $false
        if ($sc.TargetPath -ne $targetPath) { $sc.TargetPath = $targetPath; $changed = $true }
        if ($sc.Arguments -ne $targetArgs) { $sc.Arguments = $targetArgs; $changed = $true }
        if ($sc.WorkingDirectory -ne $workingDir) { $sc.WorkingDirectory = $workingDir; $changed = $true }
        if ($iconLoc -and $sc.IconLocation -ne $iconLoc) { $sc.IconLocation = $iconLoc; $changed = $true }
        if ($sc.Description -ne $desc) { $sc.Description = $desc; $changed = $true }
        if ($changed) {
          $sc.Save()
          $updated += $f.FullName
        }
      }
    } catch {}
  }
}
if ($updated.Count -gt 0) {${SHELL_NOTIFY_PS}}
[PSCustomObject]@{ foundInTaskbar = $foundInTaskbar; updated = $updated } | ConvertTo-Json -Compress
`;
}

/** Build the PowerShell script that creates/updates the Start Menu shortcut and tries to pin it to the Taskbar. */
export function buildPinScript(target, { dir, menuDir, shortcutName = SHORTCUT_NAME } = {}) {
  const lnkPath = path.join(menuDir, `${shortcutName}.lnk`);
  return `
$ErrorActionPreference = 'Stop'
$taskbarDir = ${psQuote(dir)}
$menuDir = ${psQuote(menuDir)}
$lnkPath = ${psQuote(lnkPath)}
$targetPath = ${psQuote(target.targetPath)}
$targetArgs = ${psQuote(target.args)}
$workingDir = ${psQuote(target.workingDir)}
$iconLoc = ${psQuote(target.iconLocation)}
$desc = ${psQuote(target.description || SHORTCUT_NAME)}

if (-not (Test-Path -LiteralPath $menuDir)) { New-Item -ItemType Directory -Path $menuDir -Force | Out-Null }
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)
$sc.TargetPath = $targetPath
$sc.Arguments = $targetArgs
$sc.WorkingDirectory = $workingDir
if ($iconLoc) { $sc.IconLocation = $iconLoc }
$sc.Description = $desc
$sc.Save()

$pinned = $false
$verbInvoked = $false
try {
  $shell = New-Object -ComObject Shell.Application
  $folder = $shell.Namespace($menuDir)
  $item = $folder.ParseName((Split-Path -Leaf $lnkPath))
  if ($item) {
    foreach ($v in $item.Verbs()) {
      $n = ($v.Name -replace '&', '').Trim()
      if ($n -match '(?i)pin to taskbar|taskbarpin') {
        $v.DoIt()
        $verbInvoked = $true
        Start-Sleep -Milliseconds 600
        break
      }
    }
  }
} catch {}

if ($taskbarDir -and (Test-Path -LiteralPath $taskbarDir)) {
  $links = Get-ChildItem -LiteralPath $taskbarDir -Filter '*.lnk' -ErrorAction SilentlyContinue
  foreach ($f in $links) {
    try {
      $t = $ws.CreateShortcut($f.FullName)
      $hay = ($f.Name + ' ' + $t.TargetPath + ' ' + $t.Arguments + ' ' + $t.WorkingDirectory + ' ' + $t.Description)
      if ($hay -match '(?i)tony[\\s_-]*squawk') { $pinned = $true; break }
    } catch {}
  }
}
${SHELL_NOTIFY_PS}
[PSCustomObject]@{ pinned = $pinned; verbInvoked = $verbInvoked; shortcutPath = $lnkPath } | ConvertTo-Json -Compress
`;
}

function runPowerShell(script) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded], {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  return out ? JSON.parse(out) : {};
}

/**
 * Scan the Windows taskbar (and optionally Start Menu / Desktop) for any Tony Squawk shortcuts
 * and update them so they point to this installation. Never throws.
 */
export function syncTaskbarShortcuts(root, opts = {}) {
  if ((opts.platform ?? process.platform) !== 'win32') return { supported: false, foundInTaskbar: false, updated: [] };
  const dir = opts.dir ?? taskbarDir();
  if (!dir) return { supported: false, foundInTaskbar: false, updated: [] };
  const target = opts.target ?? resolveLaunchTarget(root, opts);
  const alsoUpdateDirs = opts.alsoUpdateDirs ?? [startMenuDir(), process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'Desktop') : ''].filter(Boolean);
  try {
    const res = runPowerShell(buildSyncScript(target, { dir, alsoUpdateDirs }));
    const updated = Array.isArray(res.updated) ? res.updated : (res.updated ? [res.updated] : []);
    return { supported: true, foundInTaskbar: !!res.foundInTaskbar, updated, target };
  } catch (e) {
    return { supported: true, foundInTaskbar: false, updated: [], target, error: e?.message || String(e) };
  }
}

/**
 * Create/update the Start Menu shortcut and attempt to pin Tony Squawk to the Windows taskbar.
 * On Windows 11 where silent pinning is restricted by the OS, returns manualHint: true so the
 * caller can tell the user to right-click the running taskbar icon -> "Pin to taskbar".
 */
export function pinToTaskbar(root, opts = {}) {
  if ((opts.platform ?? process.platform) !== 'win32') return { supported: false, pinned: false, manualHint: false };
  const dir = opts.dir ?? taskbarDir();
  const menuDir = opts.menuDir ?? startMenuDir();
  if (!menuDir) return { supported: false, pinned: false, manualHint: false };
  const target = opts.target ?? resolveLaunchTarget(root, opts);
  try {
    const res = runPowerShell(buildPinScript(target, { dir, menuDir }));
    return {
      supported: true,
      pinned: !!res.pinned,
      verbInvoked: !!res.verbInvoked,
      shortcutPath: res.shortcutPath || path.join(menuDir, `${SHORTCUT_NAME}.lnk`),
      manualHint: !res.pinned,
      target,
    };
  } catch (e) {
    return { supported: true, pinned: false, manualHint: true, target, error: e?.message || String(e) };
  }
}

// CLI entry point: node desktop/taskbar.mjs [--sync | --pin]
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const root = path.resolve(import.meta.dirname, '..');
  if (process.argv.includes('--pin')) {
    const r = pinToTaskbar(root);
    console.log(JSON.stringify(r, null, 2));
  } else {
    const r = syncTaskbarShortcuts(root);
    console.log(JSON.stringify(r, null, 2));
  }
}
