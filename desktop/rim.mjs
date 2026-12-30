// Build with the Windows inbox compiler. No SDK download or driver changes.
import { spawn, execFile } from 'node:child_process';
import { createInterface } from 'node:readline';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';

export function rimPacket(line) {
  const parts = line.split(';'); const tag = parts.shift();
  if (parts.length !== 3 || !/^(R0005346e|P[0-9a-f]{8})$/.test(tag)) return null;
  const axes = parts[0].split(',').map(Number), down = parts[1] ? parts[1].split(',').map(Number) : [], hat = Number(parts[2]);
  const valid = (a, n) => a.every(v => Number.isInteger(v) && v >= 0 && v <= n);
  return axes.length >= (tag[0] === "P" ? 3 : 8) && axes.length <= 8 && valid(axes, 65535) && down.length <= 128 && valid(down, 127) && valid([hat], 8) ? { tag, axes, down, hat } : null;
}
export function attachRim(win, ipc, root) {
  if (process.platform !== 'win32' || process.arch !== 'x64') return;
  const base = process.env.SystemRoot, wm = path.join(base, 'System32/WinMetadata'), src = path.join(root, 'desktop/Rim.cs');
  let child, live = false;
  const post = data => { if (!win.isDestroyed()) win.webContents.send('rim-state', data); };
  const send = v => { if (child?.stdin.writable) child.stdin.write(v + ' ' + Date.now() + '\n'); };
  win.on('blur', () => send(0));
  win.on('closed', () => { child?.stdin.end(); child?.kill(); });
  ipc.on('rim-level', (e, f, at) => {
    if (!live || win.isDestroyed() || e.sender !== win.webContents || !win.isFocused()) return;
    send(Number.isFinite(f) && Math.abs(f) <= 1 && Math.abs(Date.now() - at) < 120 ? Math.round(f * 10000) : 0);
  });
  try {
    const dir = path.join(root, 'runtime/rim'), exe = path.join(dir, createHash('sha256').update(readFileSync(src)).digest('hex').slice(0,16) + '.exe');
    mkdirSync(dir, { recursive: true });
    function start(err) {
      if (err || win.isDestroyed()) return;
      const handle = win.getNativeWindowHandle().readBigUInt64LE().toString();
      child = spawn(exe, [handle], { windowsHide: true });
      child.stdin.on('error', () => {}); child.stderr.resume();
      const gone = () => { live = false; post(null); };
      child.on('error', gone); child.on('exit', gone);
      createInterface({ input: child.stdout }).on('line', line => {
        if (line === '!') { post({ error: true }); return; }
        const data = rimPacket(line); live = !!data; post(data);
      });
    }
    if (existsSync(exe)) start();
    else execFile(path.join(base, 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), ['/nologo','/unsafe','/out:' + exe,'/r:System.Runtime.dll','/r:System.Runtime.WindowsRuntime.dll','/r:' + path.join(wm,'Windows.Gaming.winmd'),'/r:' + path.join(wm,'Windows.Foundation.winmd'),src], { windowsHide: true }, start);
  } catch { /* keep ordinary gamepads available */ }
}