# 10. Updates

Every launcher runs `launch.mjs`, which calls `update.mjs` first:

1. Read `data/version.json` from the `main` branch on GitHub. No answer within 2.5 seconds, or no later number: start the game.
2. Download the branch as a `.tar.gz` and keep only names that belong to the game (`allowed`).
3. Check that the important files are there and that the launcher and servers can run.
4. Write everything into `.update/`, then swap file by file. If one swap fails, the old files go back.
5. Start the new launcher, which replaces the old server.

Files that a new version no longer has stay behind, unused. Nothing is updated while this computer hosts a LAN game, while `updates-off.txt` exists (the switch in Options), or with `NO_UPDATE=1`. A folder made with `git clone` updates with `git pull --ff-only`, which never overwrites your own changes.

## Node.js

The game needs Node.js 22 or newer. `get-node.sh` (Mac and Linux) looks in the usual places and takes the first one that is new enough. If there is none, it downloads the newest 22 from nodejs.org into `runtime/`, compares it with the fingerprint published there, and tries it before using it. On Windows the `.bat` looks and `get-node.ps1` downloads. Updates leave `runtime/` alone. To fetch it again, delete that folder. `test/get-node.test.mjs` tests the Mac and Linux side with a stand-in for nodejs.org; the Windows side has not been run on a real machine yet.

## Releasing one

1. Raise the number in `data/version.json`, `package.json` and `package-lock.json`. Without a higher number nobody gets the update.
2. `npm test`
3. Commit and push to `main`. Players get it the next time they start the game; GitHub can take five minutes to show the new number.

Whoever can push to `main` can run code on every player's computer. Keep two-factor sign-in on.

`test/update.test.mjs` plays GitHub on this computer: broken and cut short downloads, names that point outside the folder, and a swap that fails halfway.

A window that was open while an update arrived keeps running the old version until it is loaded again. The game looks for a newer version every three minutes and whenever the window comes to the front; the main menu then has a **Switch to version** button.
