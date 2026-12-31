# Finds a Node.js that can run the game, and fetches one when this computer has none, or only an old one. The Mac and Linux launchers load this from the game folder.
# Fetched means the official build from nodejs.org, checked against the fingerprint published there. It goes into runtime/ in this folder and nowhere else: no password, nothing else on the computer changes.
NODE= NODE_WHY= NODE_FROM="${NODE_FROM:-https://nodejs.org/dist/latest-v22.x}"
good_node() { [ -x "$1" ] && [ "$("$1" -p 'parseInt(process.versions.node)' 2>/dev/null || echo 0)" -ge 22 ] 2>/dev/null; }
# Sets NODE to the first one that is new enough.
find_node() {
  local n; NODE=
  while IFS= read -r n; do if [ -n "$n" ] && good_node "$n"; then NODE="$n"; return 0; fi; done <<END
$(type -aP node)
$PWD/runtime/node
/opt/homebrew/bin/node
/usr/local/bin/node
/snap/bin/node
$HOME/.local/bin/node
$HOME/.volta/bin/node
$HOME/.local/share/fnm/aliases/default/bin/node
$HOME/.local/share/mise/shims/node
$(ls -d "$HOME"/.nvm/versions/node/*/bin/node 2>/dev/null)
END
  return 1
}
get_file() { if command -v curl >/dev/null; then curl -fsSL --retry 2 -o "$2" "$1"; else wget -q -O "$2" "$1"; fi; }
fingerprint() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d ' ' -f 1; }
# Downloads one into runtime/ and sets NODE. When that fails, NODE_WHY says why.
fetch_node() {
  local os arch sum name tmp
  case "$(uname -s)" in Darwin) os=darwin ;; Linux) os=linux ;; *) NODE_WHY="this kind of computer is not supported"; return 1 ;; esac
  case "$(uname -m)" in arm64|aarch64) arch=arm64 ;; x86_64|amd64) arch=x64; [ "$os" = darwin ] && [ "$(sysctl -n hw.optional.arm64 2>/dev/null)" = 1 ] && arch=arm64 ;; *) NODE_WHY="there is no build for this processor"; return 1 ;; esac
  command -v curl >/dev/null || command -v wget >/dev/null || { NODE_WHY="neither curl nor wget is on this computer"; return 1; }
  tmp="$(mktemp -d "$PWD/runtime.XXXXXX")" || { NODE_WHY="the game folder cannot be written to"; return 1; }
  if ! get_file "$NODE_FROM/SHASUMS256.txt" "$tmp/sums"; then NODE_WHY="nodejs.org did not answer. Is this computer online?"
  elif ! read -r sum name <<END || [ -z "$name" ]
$(grep -E " node-v[0-9.]+-$os-$arch\.tar\.gz\$" "$tmp/sums")
END
  then NODE_WHY="there is no build for this computer"
  elif ! get_file "$NODE_FROM/$name" "$tmp/node.tar.gz"; then NODE_WHY="the download stopped halfway"
  elif [ "$(fingerprint "$tmp/node.tar.gz")" != "$sum" ]; then NODE_WHY="the download was damaged"
  elif ! tar -xzf "$tmp/node.tar.gz" -C "$tmp" "${name%.tar.gz}/bin/node" "${name%.tar.gz}/LICENSE"; then NODE_WHY="the download could not be unpacked"
  elif ! good_node "$tmp/${name%.tar.gz}/bin/node"; then NODE_WHY="it does not run on this version of your system"
  else mkdir -p runtime && mv -f "$tmp/${name%.tar.gz}/LICENSE" runtime/node-license.txt && mv -f "$tmp/${name%.tar.gz}/bin/node" runtime/node && NODE="$PWD/runtime/node"; fi
  rm -rf "$tmp"; [ -n "$NODE" ]
}
