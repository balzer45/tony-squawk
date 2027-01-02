# 2. Physics and controllers

Units are metres, seconds and radians. Constants live in `src/sim/tuning.js`; values below are the un-upgraded bird.

Heading ψ gives forward = (sin ψ, cos ψ) in the xz plane. `u` is speed along the beak, `w` is sideways speed, `s` is distance along the track, `d` is metres right of centre.

## Legs as an engine

```
ratio   = |u| / vMax                      vMax = 48 m/s (107 mph)
rpm     = ratio / gearTop[gear]           gearTop = .18 .36 .56 .78 1
torque  = 0.7 + 0.3 sin(π · clamp(rpm, 0, 1))
a_drive = throttle · gearAccel[gear] · torque · (shifting ? 0.45 : 1)
                                          gearAccel = 23 19 15 11 7.5
cadence = 2.4 + 4.2 · rpm   steps/s       stride length = u / cadence
```

Shift up above 96% of a gear, down below 82% of the previous one. Each upshift drops cadence and lengthens the stride: that is the engine note.

Drag is solved rather than guessed, so `vMax` means exactly what it says:

```
a_drag = k·u² · (drafting ? 0.62 : 1) + (0.02 + surface drag + bump loss)·u
k      = (gearAccel[4] · 0.7 − 0.02·vMax) / vMax²
```

Measured: 0 to 90% of top speed in 6.4 s.

## Grip and slip

```
slip β  = atan2(w, |u|)
a_lat   = μ · sin(1.5 · atan(8·|β|))      peaks near 12°, then falls away
μ       = 27 · surface.grip · (1 + downforce · ratio²)
yaw cap = min(|u| / 6, 0.97·μ / |u|)
```

Each step removes at most `a_lat·dt` of sideways speed and returns 85% of that energy to forward speed. Two assists keep it friendly: lock that would deepen a slide fades out between 14° and 32°, and countersteer is never reduced.

## Drift state machine

```
          press drift, grounded             land, still held, steered, > 14 m/s
  NONE ───────────────────────────▶ HOP ───────────────────────────────▶ DRIFT
   ▲                                 │ land otherwise                      │
   └─────────────────────────────────┴───── release, too slow, airborne ◀──┘
                                            tier ≥ 1 fires a burst;
                                            a wall hit cancels with no burst
```

Direction locks at the hop. While drifting, the stick picks a line inside that direction:

```
t      = (steer·dir + 1) / 2              0 = countersteer, 1 = full lock
a_c    = 38 · surface.drift · lerp(0.25, 1, t)
turn   = min(a_c / v, 1.7)                 rotates the velocity vector
body   = travel angle + lerp(20°, 36°, t)  inside the turn; model leans 45°
scrub  = lerp(1.0, 3.2, t)  m/s²
charge += dt · (0.6 + 0.8 · |β| / 0.62)
```

| Tier | Charge | Burst | Speed limit | Lasts |
|---|---|---|---|---|
| 1 Mini-Dash | 0.9 | blue | ×1.12 | 0.7 s |
| 2 Turbo-Squawk | 2.1 | orange | ×1.20 | 1.3 s |
| 3 Super-Flamingo Surge | 3.6 | magenta | ×1.30 | 2.1 s |

Boosts push with `clamp(3·(limit − u), 0, 20)`. A weaker burst never shortens a stronger one. After release, the beak swings back toward the direction of travel for 0.2 s so you exit along the road.

## Brakes, draft, nitro, air

- **Brake:** `24·(0.5 + 0.5·grip) + 0.006·u²`. The second term is the flared wings. 45 m/s to rest takes 1.4 s. Held at a standstill for 0.15 s, it becomes a backwards shuffle, up to 9 m/s.
- **Draft:** sit 2.5 to 16 m behind a bird, within 2.2 m sideways, for 1.5 s. Drag drops 38% and the tank fills. Pulling out fires a ×1.17 slingshot for 1 s.
- **Nitro:** burns 0.34 of a tank per second at ×1.27. Drifts, drafts, pads and clean landings refill it.
- **Jumps:** the bird leaves the ground whenever its ballistic path rises above the road. Gravity is 22, or 14 gliding. The nose floats up by itself; ease forward to match the slope. The stick flies the bird like an airplane: forward brings the path down, back holds it up a little longer (never below 30% of the gliding gravity), and Aero makes both stronger, along with steering in the air (`airTurn`). A dive levels out close above the ground: it never ends in a stumble, but only easing off in time makes it a clean landing.
- **Big flights:** the path over a gap is the same for everybody, and `climb` lets the stick go above and below it (`airReach`), with room that closes before the far side, so nobody falls short. Sideways the bird follows the road below, on whichever side the stick asks for.

| Landing error | Result |
|---|---|
| Under 12° | Clean: +5% speed, +0.06 tank |
| 12° to 34° | Lose up to 12% on heavy impacts |
| Over 34° | Stumble: lose 18% |

## Surfaces

| Surface | Grip | Drift | Drag | Measured top speed |
|---|---|---|---|---|
| Asphalt | 1.00 | 1.00 | 0 | 48 m/s |
| Wet sand | 0.80 | 1.12 | 0.012 | 46 |
| Boardwalk | 0.95 | 0.95 | 0.006 | rough |
| Lagoon | 0.88 | 0.95 | 0.050, none while boosting | 42 |
| Ash | 0.82 | 1.16 | 0.014 | |
| Lava | 0.84 | 0.90 | 0.110, none while boosting | |
| Ice | 0.38 | 0.72 | 0 | |
| Snowbank | 0.55 | 0.72 | 0.240 | |
| Deep mud | 0.62 | 0.70 | 0.260 | 29 |

## Controllers

DualSense, DualSense Edge and DualShock 4 all use the browser's standard mapping. A pad claims a seat when any button is pressed. If it drops out, the race pauses and the same pad gets its seat back.

There are four seats and two keyboard layouts. Players 1 and 2 own a layout each. When either of them holds a pad, their layout passes to player 3 or 4 if that player has none. So four players need at least two pads.

**Controllers screen.** Each seat lights up while its pad is in use. Left or right moves that pad to the next seat and swaps it with whoever is there. With a mouse, click two seats. *Start over* empties every seat; pads then sit down in the order they are pressed. Nothing is highlighted when the screen opens, so testing a button cannot press anything by accident. Options or Esc leaves it.

| Action | Pad | WASD keys | Arrow keys |
|---|---|---|---|
| Sprint / brake | R2 / L2, analog | W / S | Up / Down |
| Steer | Left stick | A D | Left Right |
| Drift | R1 or Circle | Space | Right Shift |
| Nitro | Cross | Left Shift | Enter |
| Look behind | Square | Q | , |
| Squawk (rattles rivals within 13 m) | Triangle | E | . |
| Camera | D-pad up, touchpad | C | M |
| Reset to track | D-pad down | R | Backspace |
| Fly down / up | Stick forward / back | G / T | ] / [ |

**On a touch screen** the buttons on the glass are one more standard pad, "Touch screen" at index 32 (`GLASS`). `touchPad.js` fills it in and `InputManager` seats it first while nobody holds a real one, so a game needs no code of its own for touch. `touchLayout.js` says which buttons each game shows, and the words on them; a new move or game needs its line there, and `test/touch.test.mjs` notices when it is missing. A screen whose tiles are buttons publishes them as `ses.tiles` (`{ b, x, y, w, h }` in points). Anything drawn on screen asks `H.glass` whether thumbs cover the lower corners. Try it on a computer with `?touch`.

In party mode: left stick moves, right stick aims, Cross jumps (hold to glide), Circle or R1 dashes, R2 fires. Each game shows its controls first.

```
stick   = sign(v) · clamp((|v| − deadzone) / (0.97 − deadzone), 0, 1) ^ curve
trigger = clamp((v − 0.04) / 0.92, 0, 1)
```

**In the two car games** (`src/motor/hands.js`) the Car garage has three settings per player: *Stick feel* (Calm, Normal, Quick), *Gear buttons* (Cross and Square, or R1 and L1, which moves the pit call to Cross) and *Vibration*. The car never turns its front wheels much past the angle at which they grip best, because a stick cannot tell you when that is. Racing wheels skip all of this.

**Racing wheels** are in `src/input/wheels.js`, by name and by USB number: Logitech, Thrustmaster, Fanatec, Simagic, Moza (every base; the buttons follow Moza's own numbering of the ES wheel, where PL is button 34 and R is button 35) and PXN (V9, V10, V12, V12 Lite, VD6). Nobody has published where Moza and PXN put their pedals, so those layouts are marked `unsure`: the game guesses, learns from the first word of each pedal at which end it rests, and says where to go if the guess is wrong. *Set up your wheel and pedals* in the Car garage asks for the wheel, both pedals, the paddles and the buttons one by one (`WHEEL_ASKS` in `pads.js`). The wheel is turned to full lock and held there: that measurement (`lock` in its map) makes full lock really full lock, and *Steering lock* in the garage sets the degrees, 180 to 1200. While setting up, the screen lists every button and axis it can see, so a button the browser cannot read is easy to spot. A pedal axis that floats or jitters never holds setup back, and is never taken for a button or a paddle: those bind to real buttons or a hat only, and a pedal counts once it is pressed and held still for a moment. Once force feedback is connected, `src/input/usb.js` also listens to the wheel's own USB input reports and adds the buttons they carry, so buttons past the browser's 32-button gamepad limit (the ES wheel's PL and R) still work, in the desktop app too. A wheel that passes itself off as an Xbox controller gets *Your controller is a racing wheel*. The Windows x64 desktop app also has a native reader (see 13). Native setup waits until you bind a control or skip it. The R3 PC tester saw buttons through 36, steering on A1 and pedal travel on A3 and A6. Confirm which pedal is gas during setup.

**Force feedback** is in `src/input/force.js` and needs Chrome, Chromium or Edge: they hand messages to a USB device once the player has allowed it (Car garage, *Connect force feedback of a wheel*). Logitech's classic wheels get their own short messages. Every other wheel is asked for its description; if it speaks USB PID (usage page 0x0F: Moza, PXN and many direct drive bases), one constant force is made in it and only its strength is sent, about sixty times a second. For Windows wheels without a native match, a Moza wheel is offered its official SDK (constant force through `desktop/moza.cjs`, downloads checked into `runtime/moza`); if that is not usable, USB PID is tried. PXN and the other wheels use USB PID. A wheel can show up as several USB devices; the one that speaks force is tried first, and one that Windows refuses no longer stops the others. On Windows, Chrome scrambles the choices of a HID list and can turn a constant force into a silent other effect, so the known lists are put back into the order USB PID gives them; a flag a wheel declares as 0..0 still means one bit, and a gamepad name without a maker number is never refused force. The force dies by itself after a second, and the game lets go after 0.3 seconds without driving, so a frozen or closed window never leaves a wheel pulling. It changes by at most a quarter per message. When a wheel is connected, a soft push finds out which way is right; the player can also swap it. `forceOf` says what a car gives, in the way of the sims (self-aligning torque first, as in Assetto Corsa and Automobilista 2): a pull to the middle that grows with cornering and goes light when the front slides, a fast shiver while the tires scrub, a small low force boost so the middle is not dead, resistance against swinging, and the road under the front tires. On Linux the browser may only reach the wheel after `Wheel force feedback (Linux).sh` has written its rule. Not tried on a real wheel yet.

**Rumble.** Each source asks for a low (left motor) and high (right motor) level. The loudest wins, sent as 90 ms effects every 45 ms because each new effect replaces the last.

| Source | Low | High |
|---|---|---|
| Rough ground | pulses with stride | light |
| Drift tier 0 to 3 | 0.05 → 0.35 | 0.12 → 0.72 |
| Wall hit | up to 1.0 | up to 0.7, fades over 260 ms |
| Boost | 0.8 jolt, then 0.3 | 0.4 |
| Geyser | 1.0 | 0.8 |

**Trigger effects (DualSense).** The ordinary controller API cannot reach the adaptive triggers, so `dualsense.js` writes to the controller through WebHID, by cable or Bluetooth. `triggers.js` decides what they feel like; it reads the simulation and changes nothing.

| Where | Left trigger | Right trigger |
|---|---|---|
| Racing | Stiffer with speed, chatters when the brake bites | A spring; kicks on a gear change, hums in a drift and on nitro |
| Beak Ops, battle royale | Light pull, heavier with a scope | A click per shot, hammering on automatic, loose when empty |
| Beak Brawl | Stiffer as your guard wears down | A short snap |
| Sports | Basketball: firm while guarding | Stiffens as your breath runs out, a wall when it is gone |
| Golf | | Pulls harder as the swing winds up |

It needs Chrome or Edge, a page on this computer (`localhost`) and one real click to pick the controller. Effects are only sent when they change, never more than the controller can take, and let go on pause, in menus and when switched off. Rumble works without any of this. Fine haptics are not used.

**Light bar (DualSense).** Once a controller is connected for its trigger effects, its light bar glows in the body color of its player's flamingo, in menus too. It travels in the same message as the trigger effects, is sent only when it changes, and goes back to a faint blue when the game closes. *DualSense light in your color* in the options switches it off by itself. With several DualSense pads, each one gets its color once its player has moved a stick, and the color follows when seats are swapped. `glowOf` turns feathers into lamp colors: the lamps mix light, so a color sent as it is would look pale. Over Bluetooth the controller plays a light show of its own when it joins, so the game ends that first, and once more eleven seconds later. Only tried with a pretend controller, not with a real one.

**The menu cursor.** One free cursor works every menu: the main menu, the pages behind it, the pause menu, the garage, cutscenes, the cloud window, talks with flamingos and the lists in Flamingo Party (`src/ui/menuPointer.js`). The left stick moves it. It slows down over anything that can be pressed, and when the stick is let go close to a button it settles on it. Cross presses what is lit, and over nothing it does nothing. Cross held on a slider drags it. Pushing against the top or bottom of a long list scrolls it, and so does the right stick. The D-pad still steps from button to button, and the cursor comes along and rests at the right-hand end, beside the words. Circle goes back. A new page starts on its usual button; a page that is only drawn again leaves the cursor where it is. Mouse movement or a key hides it. *Menu cursor* in the options sets its speed, or switches it off so that the stick steps too.

In a talk every player has a cursor inside their own view (`PanePointer`), and the mouse or a finger can pick an answer as well. What it is on travels to the host as `at` (see `ROW` in `hang.js`). The on-screen keyboard, taking seats, choosing sides and picking a way on the board keep controls of their own.

**Menus: mouse or controller.** Whichever was used last is in charge. The game draws its own highlight (`.lit`), because browsers hide theirs after a click. After the mouse, the first controller press shows where you are and the next one acts; in a cutscene it goes straight to **Next**.

### Wheel tuning

In the Car garage choose the series and Wheel tuning. With a wheel assigned, Wheel controls allows single-button changes and swaps without a full recalibration. In either car race, pause and select Wheel tuning and your local seat. Changes apply on resume. Separate profiles live in local preferences per seat and series. Physical rotation, master force and direction are shared across the two series for the player. Match rotation to the driver. Start low. If the steering pushes away from center, pause and reverse the force direction. A preset replaces that series' adjustments. The output limit combines master strength and overall force.

The game uses signed lateral force at the two front contact patches, averaged over the physics substeps. Front scrub, braking lock and loose ground reduce the restoring pull. Network guests without the local tire model use lateral acceleration. Feedback includes steering damping and friction, soft end stops, tire scrub, road, curbs and contact. These are estimates without measured race-car steering data. Setup and force feedback are separate. Browsers can also read packed WebHID button usages after USB permission.
