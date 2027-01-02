# Laro design guide

Every game, old or new, follows this page. If a game needs something that is not here, add it here first, then use it.

## The idea

**Toy Manila.** Laro is one small world, built like a set of toys: the UST campus, Dapitan, España, Lacson, P. Noval, Plaza Mayor, Manila Bay, jeepneys, tricycles, carinderias and sari-sari stores. The same eighteen characters live in it and play every game. A student who walks past a game should think "that is our street" before "that is a game".

Warm and funny, never mean. Jokes are about heavy traffic, hell week and free soup, not about people.

## Two categories, one look

| | Med Games | Casual Games |
|---|---|---|
| What belongs here | Medicine, diagnosis, exams, hospital and campus duty | Racing, action, sports, puzzles, party games |
| Card colour | Teal `#0f8f83`, white and mint stripes | Red `#e8303a`, stripes in all jeepney colours |
| How-to card | Teal top | Red top |
| Everything else | Same | Same |

In `games.js` every game has `kind: 'med'` or `'casual'` and `where:` (its place in the world).

## Colours

| Name | Code | Used for |
|---|---|---|
| Ink | `#1d1a16` | Every outline and hard shadow, text on light colours |
| Cream | `#fff6e0` | Sheets, score bar, normal buttons |
| Gold | `#ffc917` | The one main button, first place, things to pick up |
| Red | `#e8303a` | Fire, danger, Casual Games |
| Blue | `#1f6fe0` | Second team, room code |
| Leaf | `#1c9a55` | Ready, correct, go |
| Teal | `#0f8f83` | Med Games |
| Night, dusk | `#1d1450`, `#3a1d72` | Behind menus |

The colours for buildings, roads and grass are in `laro.js` under `C`. Seat colours are in `COL` and always come with a shape next to them, so nobody has to tell colours apart.

## Type

- **Lilita One** for titles, scores and big words in a game. White or gold with an ink line.
- **Figtree** for everything you read. 800 on buttons, 500 in text. Never under 15 px on a phone.
- Sentence case. Short words. No emoji. Filipino where a student would say it ("Tara, laro tayo!"), English for instructions.

## Drawing

1. An ink line all round: 5 to 7 units on the 1600 × 900 stage, and the same look in 3D.
2. Flat colour with **one** darker shade. No gradients on objects; skies and deep backgrounds may have one.
3. Light from the upper right. Shadows fall to the lower left.
4. Round corners. Toys have no sharp edges.
5. No photos, no realistic textures, no seal or logo of the university.

Flat games borrow their places from `laro.js` (`L.place(c, 'main', x, y, size)`), 3D games from `laro3.js`. A new building is drawn once there, not inside a game.

### Which technique

- **2D from above** for party games where everyone shares one screen.
- **3D toys** (`toy()` material and ink outline) for games with depth: driving, flying, sports, aiming.
- **Pixels** only in Pixel Panic, because it happens inside an old computer. Its frame and menus are normal Laro.

## The winner picture

`poster.js` draws a "Congratulations!" tarpaulin over the street: 1080 × 1350, campus colour, a funny degree for every game, the barkada below. A new game needs two lines in `DEG`. Jokes are about the game, never about a person. Each screen draws its own picture, so a selfie stays on the phone it was taken with.

## Characters

All eighteen are in `cast.js`, once as a flat drawing and once as colours for the 3D heads in `head.js`.

- A head of 50 units, wider than high. Big eyes with a white spark, small mouth, pink cheeks.
- In 3D: large round head, small body, short legs, ink outline.
- A character is **who** you are; the seat colour is **which player** you are. Show both: clothes or a ring in the seat colour.
- Names are Filipino food or a friendly nickname. No names of real people in the code or the game.
- New character: flat drawing first, add the `skin` entry, then look at it with `castsheet` in all sizes.

## Screens

Every game goes through the same steps, and gets them for free from the shell:

1. **How-to card**: name, place, three short steps, everyone who plays. Skipped with a tap.
2. **3, 2, 1, Laro!**
3. **Score bar** on top: face, name, score. A game returns its number from `hud(p, s)`. Use `board: 1` only if the game draws its own, in the same cream and ink.
4. **Pause** button in the corner (or Escape, or the phone): Keep playing, Restart, Exit game, with the controls and settings below.
5. **Results**: podium in front of the Main Building, list, new badges, Play again, Pick another game.
6. **Leaderboard and badges** are kept on the device.

Do not build your own version of any of these.

## Buttons and the phone

- Cream button, 3 px ink line, 4 px hard shadow. Pressed: it moves down and the shadow shrinks.
- One gold button on a screen: what most people want next.
- At least 46 px high. Big buttons for what you press while looking at the TV.
- The phone must work upright and sideways.

## Movement and sound

- 80 ms for presses, 200 to 350 ms for things that appear, with a small bounce.
- **Less motion** in Settings (and on the device) turns off shaking, flashes, confetti and bounces. Check `calm` before you add one.
- Sounds are made in `tunes.js`. Same event, same sound in every game: pick up, hit, win, lose. Buzzes go through `buzz.js`.

## Speed

- Draw what stands still once, then reuse it. Only moving things are drawn every frame.
- A game's files load when it is opened. Keep a 2D game under 60 kB and a card picture under 65 kB.
- Test on a phone with a slow connection and on a computer without a graphics card.

## Before a game goes in

- [ ] Has `kind`, `where`, three how-to steps, `how`, `small`, `keys`
- [ ] Uses the shared places, characters, score bar, pause and results
- [ ] Works with the keyboard, one phone and eight phones, and with computer players
- [ ] Looks right at 1600 × 900, 1024 × 640 and on a phone upright and sideways
- [ ] Works with Less motion and Big names and scores switched on
- [ ] Saved progress from older versions still opens
- [ ] Card picture made from the real game, 960 × 540 and 480 × 270

## Campuses
Four campuses and a neutral team, in `campus.js`: España (gold, arch), Diliman (maroon, lantern star), Katipunan (blue, church roof), Taft (green, train), Barkada (purple, friends). They carry the names of their areas. Never draw a real school's seal, logo, mascot or statue.
- The mark always stands next to the colour, so nobody has to tell colours apart.
- Buildings, signs and colours for a hosted game are in `venue.js`. España has no theme of its own: it is the original drawing.
- Suntukan sa Kanto has a console pad: a dark body, the stick on the left, four round buttons in a diamond (Special on top, Kick right, Punch below, Grab left) and two shoulder buttons (Asar left, Block right). The same four colours stand for the same four buttons everywhere: on the phone, over the picture on phones only, on the start card and in the move list (`moves` in `games.js`). A button that can't be used is grey, never hidden.
- Every fight starts with "Choose your fighter", also after Play again: one card each with the character, what they are good at and the three powers (`tells`, `does` and `pow` in `games.js`), then Ready. The card on the big screen and the one on the phone are the same drawing (`fCard`). After that comes the card with the controls.
- The idea behind its rules: a grab beats a block, a block beats a punch, a punch beats a grab. Every fighter has a first power (Special), a second power (Forward and Special) and a super. Names live in `pow` in `games.js`, the second powers themselves in `DUO` in `fight.js`.
- The street corners of Suntukan sa Kanto are in `corners.js`. The crowd is plain and small, so the fighters stand out. Keep the sky behind the health bars calm.

## Sports
Body Play has its own shelf and purple cards: Stop Dance and Paintball Campus. These games use the big screen's camera, and every one of them also works with a phone.

Sports have their own shelf and blue cards: bowling, tennis, bonk boxing, sumo and soccer. Things that get knocked over may look worried, never hurt: the pins of Bowling sa Barangay have faces and smile again once they stand.

## Fights
Cartoon hits only: stars, sparks, crossed eyes. No blood, no weapons that cut. The five swords in Itaga Mo sa Bato are toys (rattan sticks, a wooden kampilan, a giant barbecue, a walis tambo, a parol) and a hit only marks the stone, never the fighter. Every move has a wind-up you can see, and every special is food, gossip or a slipper.

## Stop Dance
`dance.js` has the rules and the stage, `groove.js` turns a phone, a finger or the keys into dancing, `body.js` does the same for the camera. `dances: 1` in `games.js`.

- One lead dancer on a box in the middle shows the move, and its name and how to do it stand above in words. Twelve moves, each with a Filipino name: `MOVES` in `games.js`. None of the last five comes back. A new one needs a pose in `dance.js`, a rule in `follows()` in `body.js`, and a way (side, up, round, diag). `build/movesim.js` shows whether the camera and the phone can tell it from the others.
- Three ways to be out: moving in the freeze, not dancing, and missing the moves until the meter is empty. One missed move is never the end, and everybody has one extra chance, the heart over their head. The word over a dancer says which it is.
- It must work with the sound off: gold and purple while the music plays, ice blue when it stops, and a big word for both.
- Be generous. Somebody who stops within half a second is never out, a new move has more than a second and a half to catch up, and who leaves the picture is asked back first.
- Fifteen rounds at most, and a new song every round. The eight songs in `tunes.js` are our own: no melody, words or name of a known song. Songs that players pick stay on their device.

## Games seen through your own eyes

Paintball Campus (`splat.js`, controls in `eye.js`). `fps: 1` and `far: 1` in `games.js`: every phone draws its own view, also next to a TV, and the TV shows the match from outside.

- Paint only. Nobody is hurt: whoever is out gets covered in paint, sits down and waves.
- Middle of the picture stays free: cross, paint left and shields at the bottom, map top left, score top middle.
- Turning the phone always has a thumb next to it that does the same. Ask about motion once, in one sentence.
- On campus: covers are air cushions, jeepneys and carts in the colours of the campus, never logos or statues.

### The big paint battle (6.2)

Bakbakan sa Campus: `clash.js` has the four maps, the blasters and Light the Parol, `splat.js` the rules and the picture. `go: 1` in `games.js`.

- The big screen shows what the players see: one picture for one player, shared fairly for more (`rects` in `splat.js`). The phone is the pointer (`aim.js`), the left thumb walks, and each thing the body can do has a button too.
- With the camera: step closer to walk on, step back to stop, step aside, jump, bend the knees **deep** to duck, lean to peek, both hands up for the payong. Bending a little does nothing, so nobody ducks by accident.
- Maps follow the real grounds, made much smaller: the gate, the hall, the oval, the field and the train are where a student looks for them. They carry the names of the areas. No school names, seals, logos or statues. The shapes come from OpenStreetMap, so the About page names it.
- Every wall is the same height for everybody, and every place has at least two ways in. Chest-high things are safe when you duck, and low ones can be jumped on.
- Paint only, here too. The giant parol is a lantern that is lit or put out, never anything that could hurt somebody.

### The camera of the big screen

- Only the big screen (laptop, tablet, TV) ever uses a camera, never a phone. Every place that mentions it says "Big screen only".
- Off until somebody switches it on, off again back home. The little window shows stick figures in team colours, never the picture itself.
- Everything the body can do also has a button on the phone.
- Switching it on opens the guide (`#dcam`, drawn by `guide()` in body.js): how to stand, who plays with their body, and the four moves as moving pictures. A move is ticked once the camera has seen it. Later it is one tap away, before the game and in the pause menu.
- It remembers the colour of everybody's shirt (24 numbers a person, read in mp/work.js) to tell people apart after they cross or come back. When two shirts look alike it says so and goes by position. Colours are forgotten when the camera goes off.
- Siopao is the mascot to protect. It has no school, and paint is the worst that happens to it.
- Games that can use it are in Body Play (`cam: 1`, kind `cam` in `games.js`) and have a small cream badge with a camera on their card.

## Small signs on the home page (6.1.1)
Cards say how a game is played with `howTags` in `index.html`: Camera (the big screen's camera sees you), Pointer (you aim with the phone), Motion (you move the phone). They come from `cam`, `point`, `swing`, `dances` and `fps` in `games.js`. Two tags on one card are icons only.
"Plays offline too" shows once `sw.js` says that every file is kept. Only the computer itself works without internet: joining with phones needs it.
"Support us" (`GIVE` in `index.html`): an empty list hides the button. The QR code is a picture without the account holder's details around it.

## Different networks (6.1.3)

- A direct line is always tried first and always wins. If none comes through after about 1.5 seconds, `Detour` in `net.js` carries the same messages over public MQTT services, and the direct line takes over if it still comes through. A direct line that breaks is replaced the same way, without leaving the game.
- **Two roads at once.** Every message goes over the two quickest services; the first copy counts. So one slow or dead service is never seen. A service that goes quiet is asked after 0.8 seconds, and a new line is made next to the old one before that is given up.
- **Nobody is dropped for a silence.** A player whose phone is quiet counts as away (the computer plays for them) and gets the seat back by itself. Only after a minute is the line given up.
- **Silence counts, not the line.** The phone and the first screen may each stand on a service the other one can't reach just then, and both lines look fine. So after 1.5 seconds without a word from the other side, every service that ever worked is tried again at once, without waiting for its turn.
- **Coming in takes one trip.** Coming in, listening and the first word go out together. A service that doesn't like that is asked step by step the next time.
- **A page that closes says goodbye** with a parcel that lies ready, so the other side knows within a tenth of a second. Without a goodbye (a crash) the phone looks for a new way after about 3.5 seconds, next to the old link. It never ends a link by itself.
- **After a gap everything is sent once more** (`again`, `say('hole')`), and the picture waits for it, so no phone ever plays on with half of the truth.
- **Even play** (`mirror.js`): a friend's phone plays what came a little behind. How far is found from the last twenty seconds: long enough for nearly all messages, no longer. When one is late, things go on as they moved for up to 0.16 seconds. The wait changes little by little, so nothing jumps.
- The phone says so when it is on the long way round, and how long the delay is (`lineSay` in `index.html`).
- Each link has its own random place and key. They travel with the introduction, so the message services only see scrambled data.
- These services are free, public and mostly far away: no promise, and never as quick as the same Wi-Fi. A relay of our own (`self.RELAY`, TURN) is better when there is one.
- Tests: `build/roadsim.js` plays hours of trouble within a minute with the real code and a made-up clock. `build/farround.sh` runs everything about joining and staying in, on the same and on different networks. Before a release it runs three times. A test only counts as passed when it ended with 0: one that never started says nothing at all. First ports stay below 31500, higher ones are handed out to outgoing connections.

### The own player at once (6.2)

- On phones only, a friend's phone draws a game that another phone runs, so everything there is late by the way there and back. On a long way (over about 0.13 seconds) the friend's phone carries the game on for itself (`leader()` in `mirror.js`): it copies each state that comes, plays it forward with the thumbs since then, and draws only the own player, the own shots and, in soccer, the ball near the own player from that copy. Everybody else is drawn as the first phone has them.
- The first phone decides everything: hits, points and who is out. The copy makes no sound, keeps nothing and is thrown away at the next state. What differs fades within about a tenth of a second.
- `lead` in `games.js` says for each game which numbers of the player it is about. A game without it (quiz, motion, fighting) works as before. On the same Wi-Fi it is never on.
- It switches itself off for the match when a copy takes too long or makes an error, and it waits when nothing came for 1.3 seconds.
- Open Road does the same with its own laws (`mine1()` in `road.js`): where the race has the own car is held against where this phone had it at that very moment, not against where it is now. The other cars are drawn as far ahead as their speed takes them.
- When something is missing (`torn`) the phone asks for everything anew, and a race in Open Road goes on without being built again.
- Tests: `build/leadsim.js` (all games, without a browser), `build/leadplay.js` and `build/leadroad.js` (real browsers).
