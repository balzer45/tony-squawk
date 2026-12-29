#!/bin/bash
# Tony Squawk as an application of its own. The first time, it downloads the application frame (about 110 MB). Everything else is the same game.
cd "$(dirname "$0")" || exit 1
source ./get-node.sh
find_node || fetch_node
if [ -z "$NODE" ]; then echo "Tony Squawk needs Node.js 22 or newer. $NODE_WHY"; read -r -p "Press Return to close."; exit 1; fi
"$NODE" tools/desktop.mjs
