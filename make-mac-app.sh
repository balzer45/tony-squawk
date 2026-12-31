#!/bin/bash
# Builds "Tony Squawk.app" next to this file. Run it again if you move the game folder.
set -e; here="$(cd "$(dirname "$0")" && pwd)"; app="$here/Tony Squawk.app"; tmp="$(mktemp -d)"
cat > "$tmp/main.applescript" <<'END'
on run
	set res to POSIX path of (path to me) & "Contents/Resources/"
	set go to "/bin/bash " & quoted form of (res & "start.sh")
	try
		if (do shell script go & " need") is "yes" then display notification "Getting Node.js, which the game runs on. About 50 MB, only this once." with title "Tony Squawk"
		do shell script go & " 2>&1"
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
cd "$home" || exit 1; [ -f get-node.sh ] || { echo "Some of the game is missing. Download it again."; exit 1; }; . ./get-node.sh
find_node && have=1 || have=; if [ "$1" = need ]; then [ -n "$have" ] && echo no || echo yes; exit 0; fi
[ -n "$have" ] || fetch_node || { echo "Could not get Node.js: $NODE_WHY. Try again, or install version 22 or newer from nodejs.org."; exit 1; }
exec "$NODE" launch.mjs
END
set="$tmp/icon.iconset"; mkdir "$set"; for s in 16 32 128 256 512; do sips -z $s $s "$here/icon-large.png" --out "$set/icon_${s}x$s.png" >/dev/null; sips -z $((s*2)) $((s*2)) "$here/icon-large.png" --out "$set/icon_${s}x$s@2x.png" >/dev/null; done
iconutil -c icns "$set" -o "$res/applet.icns"; rm -f "$res/Assets.car"; plutil -remove CFBundleIconName "$tmp/Tony Squawk.app/Contents/Info.plist" 2>/dev/null || true; plutil -replace CFBundleIdentifier -string local.tonysquawk.launcher "$tmp/Tony Squawk.app/Contents/Info.plist"
codesign --force --deep -s - "$tmp/Tony Squawk.app" 2>/dev/null; [ -d "$app" ] && rm -r "$app"; mv "$tmp/Tony Squawk.app" "$app"; rm -r "$tmp"; echo "Made $app"
