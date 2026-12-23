#!/bin/bash
# Builds "Tony Squawk.app" next to this file. Run it again if you move the game folder.
set -e; here="$(cd "$(dirname "$0")" && pwd)"; app="$here/Tony Squawk.app"; tmp="$(mktemp -d)"
cat > "$tmp/main.applescript" <<'END'
on run
	set res to POSIX path of (path to me) & "Contents/Resources/"
	try
		do shell script "/bin/bash " & quoted form of (res & "start.sh") & " 2>&1"
	on error why
		display dialog why with title "Tony Squawk" buttons {"OK"} default button 1 with icon caution
	end try
end run
END
osacompile -o "$tmp/Tony Squawk.app" "$tmp/main.applescript"; res="$tmp/Tony Squawk.app/Contents/Resources"
printf '%s' "$here" > "$res/home.txt"
cat > "$res/start.sh" <<'END'
#!/bin/bash
# Looks for the game beside the app first, then where it was when the app was made.
res="$(cd "$(dirname "$0")" && pwd)"; home="$(cd "$res/../../.." && pwd)"; [ -f "$home/launch.mjs" ] || home="$(cat "$res/home.txt")"
[ -f "$home/launch.mjs" ] || { echo "The game folder has moved. Put this app back inside it, next to launch.mjs."; exit 1; }
export PATH="$PATH:/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin:$HOME/.local/bin"; for n in "$HOME"/.nvm/versions/node/*/bin; do [ -x "$n/node" ] && PATH="$PATH:$n"; done
command -v node >/dev/null || { echo "Tony Squawk needs Node.js, which is free. Get it from nodejs.org, then open this again."; exit 1; }
cd "$home" && exec node launch.mjs
END
set="$tmp/icon.iconset"; mkdir "$set"; for s in 16 32 128 256 512; do sips -z $s $s "$here/icon-large.png" --out "$set/icon_${s}x$s.png" >/dev/null; sips -z $((s*2)) $((s*2)) "$here/icon-large.png" --out "$set/icon_${s}x$s@2x.png" >/dev/null; done
iconutil -c icns "$set" -o "$res/applet.icns"; rm -f "$res/Assets.car"; plutil -remove CFBundleIconName "$tmp/Tony Squawk.app/Contents/Info.plist" 2>/dev/null || true; plutil -replace CFBundleIdentifier -string local.tonysquawk.launcher "$tmp/Tony Squawk.app/Contents/Info.plist"
codesign --force --deep -s - "$tmp/Tony Squawk.app" 2>/dev/null; [ -d "$app" ] && rm -r "$app"; mv "$tmp/Tony Squawk.app" "$app"; rm -r "$tmp"; echo "Made $app"
