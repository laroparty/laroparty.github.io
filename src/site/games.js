// Every game's name, texts and buttons, and the small helpers a phone needs. The page loads this first, so the lobby shows at once.
// A game's own file, with its rules and pictures, follows when it is needed and starts from these values. The cards show them in this order.
(globalThis.MV ||= {}).games = 16;
const Games = (() => {
  const INK = '#1d1a16';
  const point = { btn: 'Fire', ctl: 'point', point: 1, few: 1, wide: 1, hold: 1, acts: [['load', 'Reload', 'R']], actOn: o => o[4] < 1 && o[0] < o[1], actName: () => 'Reload' };
  const swing = { btn: 'Swing', ctl: 'swing', swing: 1, pair: 1, board: 1, wide: 1, hold: 1, solid: 1 };
  const ITEMS = [['rocket', 'Rocket'], ['bubble', 'Bubble'], ['jelly', 'Jelly'], ['ball', 'Bouncy ball'], ['bee', 'Angry bee'], ['storm', 'Thundercloud'], ['mega', 'Mega']];

  // Zombie Fort. Guns: name, damage, time between shots, bullets, spread. Walls: name, strength. The other lists are prices, and KEEP the strength of the keep.
  const GUNS = [['Pistol', 14, .3, 1, .03], ['Shotgun', 12, .5, 6, .34], ['Machine gun', 13, .1, 1, .09], ['Minigun', 15, .05, 1, .13], ['Laser cannon', 46, .12, 1, .02]], GUNC = [0, 120, 280, 650, 1300];
  const WALLS = [['Wood fence', 110], ['Stone wall', 240], ['Steel wall', 480], ['Fortress', 950]], WALLC = [0, 220, 520, 1100], KEEP = [420, 600, 850, 1300], ARMC = [90, 220, 480], TURC = [150, 200, 250, 300, 500, 950], ZAPC = [300, 650, 1200];
  const int = v => Math.max(0, Math.floor(+v || 0));
  // What can be bought, for the shop on the big screen and on the phones.
  // x = [walls, turrets, turret level, zapper, mines left, anything damaged, seconds left, level, shop time], m = [points, gun, armour]
  const shop = (x, m) => {
    const [wl, tn, tl, zl, mn, dam, , lv] = x.map(int), [, gun, arm] = m.map(int), L = [];
    L.push(['gun', GUNS[gun + 1]?.[0] || GUNS[4][0], gun > 3 ? 'Best gun' : 'Your gun', GUNC[gun + 1] || 0]); L.push(['walls', WALLS[wl + 1]?.[0] || WALLS[3][0], wl > 2 ? 'Strongest walls' : 'Walls and keep', WALLC[wl + 1] || 0]);
    L.push(['turret', tn < 4 ? 'Auto turret' : 'Turret upgrade', tn < 4 ? tn + ' of 4 built' : tl > 1 ? 'Fully upgraded' : 'All four hit harder', TURC[tn + tl] || 0]); L.push(['zap', 'Zapper', zl > 2 ? 'Full power' : zl ? 'More lightning' : 'Lightning tower', ZAPC[zl] || 0]);
    L.push(['mines', 'Land mines', mn > 11 ? 'Field is full' : 'Six more outside', mn > 11 ? 0 : 90]); L.push(['armour', 'Armour', arm > 2 ? 'Best armour' : 'More health for you', ARMC[arm] || 0]); L.push(['fix', 'Repair', dam ? 'Mend walls and keep' : 'Nothing is broken', dam ? 50 + lv * 10 : 0]);
    return L.map(([k, n, d, c]) => ({ k, n, d, c }));
  };

  // few: starts without computer players, pair: for two, fill: computer players fill up to this many, board: no row of names on top,
  // solid: draws its own floor, hold: waits out the countdown, wide: a big card, rate: how often phones hear from the big screen (ms),
  // now: no countdown, quiz: questions with four answers on the phone
  const all = {
    grim: {
      name: 'Grim Rounds', how: '1,000 GIHO and ID-Rheuma questions against the clock. Get one wrong and it\u2019s the razor, the shark or Lola\u2019s slipper.', btn: 'Answer', ctl: 'quiz', small: 'Tap the right answer in time', bgc: '#2a2140', board: 1, hold: 1, wide: 1, quiz: 1, now: 1, jing: 1, img: 'grim', TRAPS: 22,
      LEVELS: ['Novice', 'Amateur', 'Pro', 'Legend'],
      RANKS: [['Clerk', 0], ['Junior intern', 25], ['Senior intern', 75], ['Resident', 150], ['Chief resident', 300], ['Fellow', 500], ['Consultant', 750], ['Department chair', 1000]]
    },
    quack: {
      name: 'Who\u2019s the Quack?', how: 'Med students on the UST campus. One is a fake doctor. Find the Quack before everyone is knocked out.', btn: 'Use', ctl: 'stick', small: 'Your phone hides your secret role', bgc: '#1b2f2a', board: 1, solid: 1, hold: 1, wide: 1, secret: 1, fill: 6, rate: 45, jing: 1, img: 'quack',
      keys: 'Arrow keys to walk, space to use things, F for the map', touch: 'Slide a finger to walk. Your secret role comes next.'
    },
    // Blasters: name, bullets, time between shots, reach, damage. all: hits everything in reach, auto: keeps firing while held
    bang: {
      ...point, name: 'Merienda Trouble', how: 'Your phone is the blaster. Point, fire, and dip it to reload and duck the pies.', solid: 1, bgc: INK, img: 'bang', small: 'Point your phone and fire', keys: 'Mouse to aim, click to fire, R to reload and duck', jing: 1,
      GUNS: [{ n: 'Popper', mag: 8, cd: .15, near: 16, dmg: 1 }, { n: 'Scatter', mag: 6, cd: .45, near: 80, dmg: 2, all: 1 }, { n: 'Buzzer', mag: 45, cd: .085, near: 22, dmg: 1, auto: 1 }, { n: 'Boomer', mag: 4, cd: .6, near: 30, dmg: 3, all: 1, blast: 210 }]
    },
    pixel: {
      ...point, name: 'Pixel Panic', how: 'Five retro games in a Dapitan computer shop. Point your phone and zap the glitch bugs.', bgc: '#0a0620', small: 'Point your phone, five retro games', retro: 1, keys: 'Mouse to aim, click to fire, R to reload',
      GUNS: [{ n: 'Zapper', mag: 12, cd: .14, near: 5, dmg: 1 }, { n: 'Wide beam', mag: 8, cd: .36, near: 18, dmg: 2, all: 1 }, { n: 'Turbo', mag: 50, cd: .08, near: 6, dmg: 1, auto: 1 }, { n: 'Mega bomb', mag: 4, cd: .6, near: 36, dmg: 4, all: 1 }]
    },
    bowl: { ...swing, pair: 0, solid: 0, bowl: 1, name: 'Bowling sa Barangay', how: 'Your phone is the ball. Swing your arm and knock down ten nervous pins in the street.', bgc: '#2b2350', img: 'bowl', small: 'Swing your phone like a bowling ball', btn: 'Roll', acts: [['ch', 'Cheer', 'C']], keys: 'Arrows move and aim. Hold space for power, or flick the ball with the mouse', touch: 'Slide to move, then flick the ball up the lane' },
    dance: { name: 'Stop Dance', how: 'Copy the lead dancer while the music plays. Freeze when it stops. Miss the moves or move in the freeze, and your extra chance is gone. The next time, you are out.', bgc: '#5a2a86', img: 'dance', small: 'Copy the dance, then freeze', btn: 'Dance', ctl: 'dance', hold: 1, board: 1, dances: 1, cam: 1, rate: 60, acts: [['mo', 'Dance with the phone', '']], actOn: () => 1, actName: () => 'Dance with the phone', keys: 'Copy the lead dancer: move the mouse or tap the arrow keys the same way. Let go to freeze', touch: 'Copy the lead dancer with the phone in your hand, or with your finger',
      // The dances: name, what to do, which way a hand goes (side, up, round)
      MOVES: [['Kaway', 'Both hands up, side to side', 'side'], ['Lipad', 'Both arms up and down, like wings', 'up'], ['Akyat', 'One arm up, one down, then switch', 'up'], ['Kembot', 'Arms low, swing side to side', 'side'], ['Ikot', 'Roll your hands in front of you', 'round'], ['Turo', 'One arm points up, then down', 'up'], ['Puso', 'Hands make a heart over your head, and sway', 'side'], ['Palakpak', 'Open your arms wide, then clap', 'side'], ['Taas', 'Both hands high, and pump them up', 'up'], ['Eroplano', 'Arms wide, tip left and right', 'up'], ['Disko', 'Point up to the side, then down across', 'diag'], ['Lasso', 'One hand circles over your head', 'round']] },
    clash: { name: 'Bakbakan sa Campus', how: 'The big paint battle, on campuses laid out like the real ones. See it through your own eyes, point with your phone, and light the giant parol before the other team stops you.', bgc: '#3b2a5c', img: 'clash', small: 'Point at the big screen', go: 1, hp: 6, tgt: 'target', fxn: ['pop', 'scatter', 'boomer'], GUNS: [{ n: 'Rapid', mag: 24, cd: .135, auto: 1 }, { n: 'Scatter', mag: 6, cd: .8, auto: 1 }, { n: 'Long shot', mag: 5, cd: 1.05, auto: 1 }], btn: 'Shoot', ctl: 'stick', solid: 1, hold: 1, board: 1, even: 1, fill: 8, fps: 1, cam: 1, modes: [['parol', 'Light the Parol', 'Light it, or keep it dark. First to 4 rounds'], ['tdm', 'Team Tag', 'First team to 30 tags'], ['elim', 'Last Team Standing', 'One life a round, first to 4'], ['flag', 'Capture the Flag', 'Bring home 3 flags']], keys: 'WASD to walk, mouse to aim, click to shoot. Space jumps, C ducks, R reloads, 1 2 3 or Tab change blasters, X opens the payong, E throws a balloon', touch: 'Left thumb walks. Move your phone to aim' },
    splat: { name: 'Paintball Campus', how: 'Paintball through your own eyes. Turn your phone to aim, hide behind the jeepney, and paint the other team.', bgc: '#2c5a3c', img: 'splat', small: 'Your phone is your eyes', btn: 'Shoot', ctl: 'stick', solid: 1, hold: 1, board: 1, even: 1, fill: 6, far: 1, fps: 1, cam: 1, modes: [['elim', 'Team Elimination', 'One life a round, first to 3'], ['flag', 'Capture the Flag', 'Bring home 3 flags'], ['univ', 'University Wars', 'Every campus for itself'], ['terr', 'Territory Control', 'Hold the three spots'], ['masc', 'Protect the Mascot', 'Keep your Siopao clean'], ['solo', 'Last Player Standing', 'Everybody for themselves']], keys: 'WASD to walk, mouse to aim, click to shoot. R reloads, C ducks, X opens the payong, E throws a balloon', touch: 'Left thumb walks. Move your phone to aim' },
    tennis: { ...swing, name: 'Sunny Smash', how: 'Your phone is the racket. Swing it to play tennis on the campus court, for one or two.', bgc: '#8fd3f7', img: 'tennis', small: 'Swing your phone like a racket', keys: 'Click where you want the ball to go, or space with the arrow keys', touch: 'Tap where you want the ball to go' },
    bonk: { ...swing, bat: 1, name: 'Bonk Boxing', how: 'Your phone is the bat. Bonk your rival in the fiesta ring, and hold it up or sideways as a shield.', bgc: '#241f4a', img: 'bonk', small: 'Swing your phone like a bat', keys: 'Click left, right or high to swing. Hold the down arrow to block swings, or the up arrow to block chops', touch: 'Tap left, right or high to swing. Hold to block, high up for chops' },
    itaga: { ...point, few: 0, blade: 1, board: 1, fill: 2, tgt: 'target', name: 'Itaga Mo sa Bato', how: 'Your phone points the sword. Sweep to cut, and carve your win in stone.', bgc: '#241f4a', img: 'taga', small: 'Point your phone like a sword', btn: 'Dodge', acts: [['dg', 'Dodge', 'D'], ['wn', 'Change sword', 'C']], keys: 'Sweep the mouse across your rival to cut. Put it on their line to block. Click to dodge', touch: 'Slide across your rival to cut. Put your finger on their line to block',
      GUNS: ['Rattan sticks', 'Wooden kampilan', 'Giant barbecue', 'Walis tambo', 'Parol sword'].map(n => ({ n, mag: 1, cd: .2 })) },
    turbo: {
      name: 'Turbo Karts', how: 'Drift, grab gifts and blast rivals around España, Dapitan by night and Manila Bay.', img: 'turbo', btn: 'Drift', ctl: 'stick', bgc: INK, hold: 1, solid: 1, acts: [['item', 'Item', 'E']], keys: 'Arrow keys steer, hold space to drift, E uses your item', ITEMS,
      actOn: o => o[0] > 0, actName: o => o[0] > 0 ? 'Use ' + (ITEMS[o[0] - 1]?.[1] || 'item').toLowerCase() : o[0] < 0 ? 'Opening gift…' : 'Drive into a gift'
    },
    planes: {
      name: 'Airplane War Zone', how: 'Dogfight over Manila Bay. Guns, missiles and flares. Most points wins.', img: 'planes', btn: 'Fire', ctl: 'stick', bgc: INK, hold: 1, solid: 1, acts: [['miss', 'Missile', 'E'], ['flare', 'Flares', 'Q'], ['dash', 'Boost', 'F']], keys: 'WASD to fly, space to fire, E missile, Q flares, F boost',
      actOn: (o, i) => o[i] > 0, actName: (o, i) => ['Missile ' + o[0], 'Flares ' + o[1], 'Boost'][i], kick: () => [.19, 14]
    },
    kart: { name: 'Trike Rally', how: 'Three laps around the campus oval. Save your boost for the straights.', btn: 'Boost', ctl: 'steer', bgc: '#53b266' },
    tanks: { name: 'Jeepney Tanks', how: 'Traffic jam on España! Hold to fire. Shots bounce once. First to 7 pops wins.', goal: 7, btn: 'Fire', ctl: 'stick', bgc: '#534f64', kick: () => [.5, 32] },
    sumo: { name: 'Halo\u2011Halo Shove', how: 'Shove rivals off the melting ice, into the milk. Win 3 rounds.', goal: 3, btn: 'Dash', ctl: 'stick', bgc: '#d4a8e3' },
    paint: { name: 'Paint Party', how: 'Cover the campus plaza in your colour. Splat to blast rivals. Most paint wins.', btn: 'Splat', ctl: 'stick', bgc: '#f8f2e5', hold: 1 },
    trails: { name: 'Pancit Trails', how: 'Never touch a noodle on the bilao. Jump when trapped. Outlast the rest.', btn: 'Jump', ctl: 'steer', bgc: '#1b4e3e', hold: 1 },
    potato: { name: 'Hot Kamote', how: 'Pass the kamote before it blows up the carinderia. Last one standing wins.', btn: 'Dash', ctl: 'stick', bgc: '#f0d6a8', hold: 1 },
    soccer: { name: 'Kalye Soccer', how: 'Street football, two teams, one ball. Bump it or kick it. First to 5 goals wins.', goal: 5, btn: 'Kick', ctl: 'stick', bgc: '#585266', hold: 1, even: 1 },
    suntukan: {
      name: 'Suntukan sa Kanto', how: 'One on one on the corner. Punch, kick, grab, block, and throw a flying tsinelas.', img: 'fight', btn: 'Punch', ctl: 'stick', bgc: '#3b2b5c', hold: 1, board: 1, fight: 1, fill: 2,
      acts: [['kick', 'Kick', 'K'], ['spec', 'Special', 'L'], ['grab', 'Grab', 'U'], ['block', 'Block', 'I'], ['taunt', 'Asar', 'O']],
      modes: [['one', 'One on one', 'With three or more, the winner stays'], ['war', 'Campus Battle', 'Two campus teams, up to four each']],
      keys: 'A and D walk, W jumps, S ducks. J punch, K kick, L special, U grab, hold I to block, O taunt', touch: 'Left thumb moves. Punch, Kick, Special and Grab on the right, and hold Block above them',
      // The phone asks this as well. o: bar full, power rested, fighting now, hits taken, health, being held
      actOn: (o, i) => o[2] && (i !== 1 || o[0] || o[1]), actName: (o, i) => i === 1 && o[0] ? 'Super!' : i === 2 && o[5] ? 'Break!' : ['Kick', 'Special', 'Grab', 'Block', 'Asar'][i],
      // First power, second power (toward the rival) and super
      pow: {
        manang: ['Flying tsinelas', 'Walis spin', 'Tsinelas storm'], marites: ['Chismis shout', 'Surprise visit', 'Breaking chismis'], barako: ['Hot coffee splash', 'Coffee rush', 'Coffee flood'], turon: ['Caramel roll', 'Sugar slam', 'Caramel cyclone'],
        bibingka: ['Flaming palayok', 'Kain muna', 'Raining palayok'], halo: ['Ice storm', 'Slippery ice', 'Halo\u2011halo blizzard'], kwek: ['Bouncing kwek', 'Tusok\u2011tusok', 'Kwek\u2011kwek party'], pandesal: ['Hot bread headbutt', 'Pan de Salo', 'Fresh from the oven']
      },
      does: { manang: 'hits both sides and sends shots back', marites: 'appears behind your rival', barako: 'five seconds faster and stronger', turon: 'jumps on your rival', bibingka: 'eats and gets some health back', halo: 'ice on the floor that trips', kwek: 'six quick pokes', pandesal: 'catches a hit and gives it back' },
      // For choosing a fighter: what they are good at, and what the first power and the super do
      tells: {
        manang: ['Fights from far away', 'the slipper flies out and comes back', 'eight slippers in a row'], marites: ['Tricky, stuns and surprises', 'a loud rumor that stuns', 'three loud rumors in a row'],
        barako: ['Strong at middle distance', 'hot coffee that leaves a puddle', 'a wave of coffee over the floor'], turon: ['Fast and close', 'rolls into your rival', 'rolls and bounces off the walls'],
        bibingka: ['Slow fire, can heal', 'a hot pot that leaves a fire', 'six hot pots from the sky'], halo: ['Freezes and trips', 'ice that slows your rival', 'twelve balls of ice'],
        kwek: ['Bouncing shots and quick pokes', 'an egg that bounces off walls', 'three bouncing eggs'], pandesal: ['Strong up close', 'runs in with the head first', 'three headbutts in a row']
      },
      like: { kape: 'pandesal', tablea: 'pandesal', mangga: 'pandesal', espasol: 'marites', sago: 'halo', pares: 'barako', latik: 'turon', polvoron: 'kwek', pandan: 'bibingka', kutsinta: 'manang' },
      // On the card before the fight
      quick: [['Heavy punch', 'hold [Punch]'], ['Dash', 'flick the stick twice'], ['$1', '[Forward] [Special]'], ['Uppercut', '[Down] [Special]'], ['Super', '[Special] when the bar is full'], ['Get out of a grab', '[Grab]']],
      // The move list: what it is called, and how. Words in square brackets are drawn as buttons
      moves: [
        ['Attack', [['Combo', '[Punch] [Punch] [Punch]'], ['Heavy punch', 'hold [Punch], let go'], ['Kick', '[Kick]'], ['Sweep', '[Down] [Kick]'], ['Flying kick', '[Up] [Kick]'], ['Grab and throw', 'close, [Grab]'], ['Throw behind', '[Grab], then [Back]']]],
        ['Defend', [['Block', 'hold [Block] or [Back]'], ['Block low', '[Block] [Down]'], ['Perfect block', '[Block] just before the hit'], ['Break free', '[Grab] when you are grabbed'], ['Dash', '[Forward] [Forward]'], ['Step back', '[Back] [Back]']]],
        ['Powers', [['$0', '[Special]'], ['$1', '[Forward] [Special]'], ['Uppercut', '[Down] [Special]'], ['Dive bomb', '[Up] [Special]'], ['$2', '[Special] with a full bar'], ['Asar (taunt)', '[Asar] fills the bar a little']]]
      ]
    },
    fort: {
      name: 'Zombie Fort', how: 'It\u2019s hell week. Hold the Arch of the Centuries with guns, walls and turrets.', btn: 'Fire', ctl: 'stick', bgc: '#285e4e', hold: 1, aim: 1, acts: [['shop', 'Shop', 'B'], ['nade', 'Grenade', 'E'], ['mend', 'Mend wall', 'Q']], keys: 'WASD to move, mouse or space to fire, B for the shop',
      shop, kick: o => { const g = GUNS[o?.[1]] || GUNS[0]; return [Math.max(.1, g[2]), g[2] > .2 ? 30 : 16]; }, table: { GUNS, GUNC, WALLS, WALLC, KEEP, ARMC, TURC, ZAPC }
    }
  };
  // Where each game belongs. kind: med or casual, icon: a drawing of ui.js, where: its place in the LARO world, steps: the three things the how-to-play card says
  const INFO = {
    grim: ['med', 'scythe', 'UST Hospital, night duty', ['Read the question on the big screen', 'Tap your answer before time runs out', 'Three mistakes and Dr. Grim gets you']],
    quack: ['med', 'duck', 'UST campus', ['Do your duties around the campus', 'Watch who acts strangely', 'Call a meeting and vote the Quack out']],
    bang: ['casual', 'pie', 'Lacson Avenue saloon', ['Point your phone at the screen', 'Tap to fire', 'Dip it to reload and duck the pies']],
    pixel: ['casual', 'bug', 'A computer shop on Dapitan', ['Point your phone at the screen', 'Tap to zap the glitch bugs', 'Dip it to reload']],
    bowl: ['sports', 'pins', 'A lane in the street', ['Point at the screen and hold the ball', 'Swing back, then forward to roll it', 'Twist your wrist to curve it']],
    dance: ['cam', 'note', 'The campus dance floor', ['Copy the lead dancer while the music plays', 'Freeze when the music stops', 'Everybody has one extra chance']],
    clash: ['cam', 'clash', 'The whole campus', ['Point with your phone, left thumb walks', 'Hide, jump on things, change blasters', 'Light the giant parol, or guard it']],
    splat: ['cam', 'splat', 'The campus field', ['Left thumb walks, the phone aims', 'Duck behind things and reload', 'Three hits and you are out']],
    tennis: ['sports', 'tennis', 'The campus court', ['Hold your phone like a racket', 'Swing when the ball is close', 'Early goes across, late goes straight']],
    bonk: ['sports', 'glove', 'The fiesta ring at Plaza Dapitan', ['Swing your phone to bonk', 'Hold it up to block swings', 'Hold it sideways to block chops']],
    itaga: ['casual', 'sword', 'The old stone on campus', ['Sweep fast across your rival to cut', 'Put your sword on their line to block', 'Win the round and carve it in stone']],
    turbo: ['casual', 'wheel', 'España, Dapitan, Manila Bay', ['Steer with the stick, it drives by itself', 'Hold Drift in the curves for a boost', 'Drive into gifts and use them']],
    planes: ['casual', 'plane', 'Manila Bay', ['Steer your plane with the stick', 'Hold Fire when a rival is in front', 'Drop flares when a missile follows you']],
    kart: ['casual', 'wheel', 'The campus oval', ['Steer left and right, it drives by itself', 'Stay off the grass', 'Save your boost for the straights']],
    tanks: ['casual', 'tank', 'España Boulevard at rush hour', ['Drive with the stick', 'Hold Fire. Shots bounce once', 'First to 7 pops wins']],
    sumo: ['sports', 'halo', 'A giant halo\u2011halo', ['Walk with the stick', 'Dash to shove the others off', 'The ice melts, so stay in the middle']],
    paint: ['casual', 'paint', 'Plaza Mayor', ['Walk to paint the floor', 'Splat paints a big spot and blasts rivals', 'Most paint at the end wins']],
    trails: ['casual', 'noodle', 'A bilao of pancit', ['Steer left and right, you never stop', 'Don\u2019t touch any noodle', 'Jump over one when you are trapped']],
    potato: ['casual', 'potato', 'A carinderia on P. Noval', ['Run from whoever holds the kamote', 'Bump into someone to pass it on', 'Don\u2019t hold it when it blows']],
    soccer: ['sports', 'soccer', 'A street off Dapitan', ['Run with the stick', 'Bump the ball or kick it', 'First team to 5 goals wins']],
    suntukan: ['casual', 'fist', 'A street corner near you', ['Grab beats Block, Block beats Punch, Punch beats Grab', 'Forward and Special is your second power', 'Fill the bar, then Special is your Super']],
    fort: ['casual', 'zombie', 'The Arch of the Centuries', ['Walk with the stick, drag Fire to aim', 'Spend your points in the shop', 'Keep the Arch standing']]
  };
  // On the phone of a friend far away, the own player follows the thumbs at once (leader() in mirror.js). k: what of that player, m: further off than this it jumps,
  // own: lists with what that player fired and who is named there (and when it began, where that is how it flies), ball: a ball everybody plays with
  for (const [L, k, m] of [['kart tanks sumo paint trails potato soccer fort', 'px py a', 260], ['turbo', 'X Y Z a', 24], ['planes', 'X Y Z yaw pit roll', 50], ['splat clash', 'X Y Z', 9]]) for (const g of L.split(' ')) if (all[g]) all[g].lead = { k: k.split(' '), m };
  for (const [L, own] of [['tanks', [['sh', 'o']]], ['fort', [['bs', 'p'], ['nades', 'p']]], ['turbo', [['shots', 'p'], ['jelly', 'p']]], ['planes', [['bs', 'p'], ['ms', 'p']]], ['splat clash', [['balls', 'by', 't0']]]]) for (const g of L.split(' ')) if (all[g]) all[g].lead.own = own;
  all.soccer.lead.ball = 'ball';
  all.bang.team = all.fort.team = 1; // team: everyone wins or loses together
  for (const k in all) { const [kind, icon, where, steps] = INFO[k]; const o = Object.assign(all[k], { kind, icon, where, steps }); o.ph = o.point || o.go ? 'Pointer' : o.swing || o.dances || o.fps ? 'Motion' : ''; /* what the phone is, for the small tags on the cards */ }
  return all;
})();
if (typeof module === 'object') module.exports = Games;
