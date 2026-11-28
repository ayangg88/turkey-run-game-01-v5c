# The Great Turkey Heist

![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)
![reward](https://make.fun/badge/turkey-run-game-01/ayangg88/turkey-run-game-01-v5c/reward.svg)

A puzzle-platformer turkey escape game for the make.fun **turkey-run-game-01**
bounty: *make the best turkey escape game*. You are Giblet the turkey, and
Thanksgiving dinner is coming. The only way out of the farm is through it —
solve the farm, rescue your friends, and slip out the main gate while the
farmer is looking the other way.

> Play it free in your browser — no install, no network, just open
> `game/index.html`. Referral code: `ye9vf8mj`.

## The heist

Five rooms, one plan. The farm is a puzzle: every door has a catch, and every
friend you free opens the next step.

1. **The Coop** — free the caged turkey (she joins your escape line).
2. **The Barn** — the farmer patrols here. Knock over the corn sack and he
   cannot resist a snack; push a hay bale in front of the gatehouse door and
   he cannot get through at all.
3. **Kitchen Yard** — grab the brass key from the table while the carving
   knife slides back and forth, mind the oven (it flares in bursts — cross
   between them), and ring the dinner bell to pull the farmer away.
4. **Tool Shed** — push the fallen bale aside, unlock the padlocked crate
   with the brass key, and free the second turkey. She knows the knot on the
   gatehouse rope door.
5. **Gatehouse** — wait until the farmer leaves (or ring the bell), free the
   penned turkey, pull the gate lever, and walk out the main gate. ESCAPED!

Rescued turkeys follow you in a line. Your escape is rated with stars for
time, friends rescued, and feathers kept.

## How to play

| Key | Action |
| --- | --- |
| WASD / arrow keys | Move Giblet |
| Shift | Sprint (drains stamina, refills when you walk) |
| E (or click a nearby object) | Interact — rescue, ring, pull, knock over |
| P / Esc | Pause |
| M | Mute the farm sounds |
| R | Restart after being caught or escaping |

Watch out for: **the farmer** (touching him costs a feather and he tosses
you back — lose all 3 feathers and you are caught), **the hot oven** (its
heat flares — cross only between bursts), and **the carving knife** (time
your grab between its slides). Corn kernels are worth points; the plan panel
on the left tracks your seven objectives.

## Running it

Serve `game/` with any static server and open `http://localhost:8080`:

```sh
node serve.ts
```

or open `game/index.html` directly. Everything is plain static files — no
build step, no network requests, no libraries. Screenshot scenes are staged
by the game itself: open `?shot=start`, `?shot=play` or `?shot=end` to see
the title, a mid-heist kitchen moment, and the escape screen.

## Files

- `game/index.html` — the page, a 960×540 canvas.
- `game/src/config.js` — constants, palette, objectives.
- `game/src/world.js` — the five rooms, doors, bales, oven and knife.
- `game/src/player.js` — movement, sprint stamina, pushing hay bales.
- `game/src/farmer.js` — patrol routes, noise investigation, catching.
- `game/src/followers.js` — the rescued-turkey line trailing behind you.
- `game/src/game.js` — rules, objectives, hazards, win and caught screens.
- `game/src/render.js` — all canvas drawing, HUD, thought bubbles, screens.
- `game/src/audio.js` — synthesized WebAudio creaks, clucks and bells.
- `game/src/shots.js` — the autopilot that stages the screenshots.
- `game/src/main.js` — bootstrap and fixed-step loop.
- `screenshots/` — title, kitchen gameplay, and the escape screen.
- `main.ts` — hands `game/` and `screenshots/` to the make.fun grader.

Built for make.fun `turkey-run-game-01` — a turkey escaping becoming
Thanksgiving dinner, chased by the farmer, dodging the oven and the carving
knife. Good luck, Giblet.
