# Laro 6.3: audit

What was checked after 6.2, what was wrong, what changed, and what is still open. The tests ran in Chromium on a computer without a graphics card, with simulated phones. What needs real devices is listed at the end.

## Problems found and fixed

| How bad | Problem | Cause | Fix |
|---|---|---|---|
| High | 3D games left graphics memory behind after every round | Shapes that are drawn many times in one go (crowds, trees, houses) keep their places in a buffer of their own, and that one was never given back | One place now gives back everything a 3D world holds (`scrap` in `tools.js`). The last world also goes when everybody is back home |
| High | Scanning the QR code again, or closing and opening the page, left a second player with the same name | The old page lives on in another tab, or counts as there for some seconds. A new page had a new id | One phone is one player: each phone has a random id for the big screen only, and the page looked at last counts. Score and place go along. Private tabs are matched by name once the old page falls silent |
| High | One phone that never finished its setup held up everybody for four minutes | The count waited for every phone | As soon as somebody is ready, the others get 45 seconds, shown on the big screen. The first phone can tap Start now |
| High | A game that ended while it was paused could stop before its results | The places were told to the phones before they were known | The places are worked out first |
| Medium | A mistake inside a game could leave a frozen picture | Nothing looked after it | One bad picture is skipped and reported. After 45 in a row everybody goes back home, with Try again |
| Medium | Stop Dance was the slowest flat game | Its background was drawn twice for every picture, the second time resized | It is drawn once, as sharp as the screen, and only copied after that |
| Medium | Bowling drew its street and lane anew for every picture | Same | Only while the camera moves |
| Medium | Each new round of a 3D game made all its graphics programs again | They went together with the old world | They are kept until the next world is ready |
| Low | Reload in the paint battles could do nothing right after a shot, on a slow line | The phone decided by itself whether the blaster was full, with a number that was still on its way | The phone always asks, the big screen decides |
| Low | The results on a friend's phone could report an error | A picture without a size yet | It waits until it is on the screen |
| Low | Paintball kept the old figure in memory when somebody changed their character | It was taken out, but not given back | Given back |

## Before and after

| What | 6.2 | 6.3 |
|---|---|---|
| Graphics buffers left behind after four rounds: Turbo | 1670 | 0 |
| Planes, Tennis, Bonk, Bang, Paintball, Campus battle | 932, 160, 104, 92, 152, 88 | 0 each |
| Next round of Turbo ready after | 1.3 s | 0.7 s |
| Next round of Campus battle | 1.0 s | 0.55 s |
| Next round of Tennis | 1.0 s | 0.35 s |
| Stop Dance, processor slowed down four times | 25 pictures a second | 54 |
| Bowling, processor slowed down four times | 31 pictures a second | about 50 |
| Same phone opens the page again | two players, for good | one player at once |
| One phone never gets ready | 240 s | 45 s, or Start now |

Measured and left as it was, because it was good: first visit under 500 KB on a computer and 220 to 290 KB on a phone; a phone as controller works 1 to 55 ms a second; all flat games reach 60 pictures a second on a normal processor.

## How it was tested

- `marathon.js`: 22 games in fast forward to their own end, twice each, with one player who never touches anything. Results, again, home.
- `chaos.js`: random taps, reloads, closed pages, pauses, starts and ends, with six phones and a big screen, and with phones only.
- `fuzz.js`: a phone that sends nonsense in every field. The big screen played on in all 17 games it was tried in.
- `gpumem.js`, `again3d.js`, `bench.js`, `paint.js`, `phonecost.js`, `load.js`: the numbers above.
- `twice.js`, `stall.js`, `trip.js`, `quickgone.js`: each fix has its own test.
- After that the whole earlier round, and the connection tests with slow, rough and blocked networks.

## Known limits

- Everything above was simulated. Real iPhones, Android phones, iPads, TVs, Safari, motion sensors, cameras with real people and two real networks still need a try by hand.
- The speed of 3D games on real graphics cards can't be measured here. Only the work around them can.
- Two networks that block each other meet through free public services. Those add 0.2 to 0.45 seconds. An own relay would be quicker.
- A friend who leaves while a 3D game is loading stays in the list for up to 20 seconds, because a busy phone looks the same.
- Without a graphics card, a 3D world can take 20 to 60 seconds to start. That was the same in 6.2.
- If nobody at all finishes the pointer setup, the game waits up to four minutes.
