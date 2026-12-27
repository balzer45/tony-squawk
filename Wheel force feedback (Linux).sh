#!/bin/bash
# Lets the browser reach your racing wheel, so the game can push back. Linux allows that only to the administrator until a rule says otherwise.
# It writes one small file with that rule, for Logitech, Moza and PXN wheels only. To undo it, delete that file again.
FILE=/etc/udev/rules.d/70-tony-squawk-wheel.rules
echo "This writes $FILE, which lets you, the person at the screen, use force feedback of Logitech, Moza and PXN wheels in the browser."
echo "It asks for your password, because it changes a system setting."
{ echo '# Tony Squawk: force feedback of racing wheels in the browser. Delete this file to undo it.'; for v in 046d 346e 11ff 36e6; do echo "KERNEL==\"hidraw*\", ATTRS{idVendor}==\"$v\", TAG+=\"uaccess\""; done; } | sudo tee "$FILE" > /dev/null && sudo udevadm control --reload-rules && sudo udevadm trigger --subsystem-match=hidraw \
  && echo "Done. Unplug the wheel, plug it in again, and connect it in the Car garage. It works in Chrome, Chromium and Edge, not in Firefox." || echo "That did not work. Nothing else was changed."
[ -t 0 ] && read -r -p "Press Enter to close."
