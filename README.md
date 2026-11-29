# EMBER FIST

A two-player versus fighting game for one keyboard, drawn entirely in code on
an HTML5 canvas — no libraries, no build step, no network requests. Ash, the
tall ember knight with long reach and a fireball, duels Gale, the quick storm
rogue with a gap-closing dash, on a lantern-lit forge bridge at dusk. Best of
three rounds, 60-second timer, block chip damage, an unblockable sweep, jump
attacks, hitstop, screen shake and fully synthesised WebAudio sound.

## Controls

| Action | Player 1 (Ash) | Player 2 (Gale) |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | , (or Numpad1) |
| Heavy | G | . (or Numpad2) |
| Special | H | / (or Numpad3) |
| Sweep (beats block) | S + G | ↓ + . |
| Pause | Esc or P | — |
| Mute | M | — |

## Run

```
node serve.ts
```

Then open http://localhost:8080. Deterministic screenshot scenes are available
via query string, e.g. `?shot=title`, `?shot=fight`, `?shot=ko`,
`?shot=rematch`, with `&seed=N` for reproducibility.

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/shibadogcap-ops/makefun-best-two-player-fighting-game-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/shibadogcap-ops/makefun-best-two-player-fighting-game-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
