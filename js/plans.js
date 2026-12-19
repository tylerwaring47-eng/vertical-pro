/* VERTICAL PRO — sports, goals and the personalized plan builder (rule-based; the AI coach can refine it) */
window.VPPlans = (function () {
  const I = (d) => `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const ICONS = {
    volleyball: I('<circle cx="24" cy="24" r="17"/><path d="M24 7c-2 8 0 14 6 18M41 24c-8-2-14 0-18 6M10 33c6-5 9-11 8-20"/>'),
    baseball: I('<circle cx="24" cy="24" r="17"/><path d="M14 11c4 8 4 18 0 26M34 11c-4 8-4 18 0 26"/><path d="M12 17l3 1M12 24h3M12 31l3-1M36 17l-3 1M36 24h-3M36 31l-3-1" stroke-width="1.8"/>'),
    basketball: I('<circle cx="24" cy="24" r="17"/><path d="M24 7v34M7 24h34M12 12c5 6 5 18 0 24M36 12c-5 6-5 18 0 24"/>'),
    football: I('<ellipse cx="24" cy="24" rx="19" ry="11" transform="rotate(-35 24 24)"/><path d="M17 31L31 17M21 23l4 4M24 20l4 4M18 26l4 4"/>'),
    soccer: I('<circle cx="24" cy="24" r="17"/><path d="M24 17l7 5-3 8h-8l-3-8z"/><path d="M24 17V8M31 22l8-3M28 30l5 7M20 30l-5 7M17 22l-8-3"/>'),
    track: I('<path d="M8 40h32M8 34h32" opacity=".5"/><path d="M13 30V14M35 30V14M11 14h26M11 20h26"/>'),
    tennis: I('<ellipse cx="20" cy="18" rx="10" ry="12" transform="rotate(-35 20 18)"/><path d="M14 12l12 12M12 18l10 10M18 10l10 10M27 27l11 11"/><circle cx="38" cy="12" r="4"/>'),
    softball: I('<circle cx="24" cy="24" r="17"/><path d="M13 12c5 7 5 17 0 24M35 12c-5 7-5 17 0 24"/><circle cx="24" cy="24" r="3" fill="currentColor" stroke="none"/>'),
    wrestling: I('<circle cx="24" cy="24" r="18"/><circle cx="24" cy="24" r="7"/><path d="M19 24h10"/>'),
    swimming: I('<circle cx="31" cy="15" r="4"/><path d="M10 24l9-6 7 5 6-3"/><path d="M6 33c4-3 8 3 12 0s8 3 12 0 8 3 12 0M6 40c4-3 8 3 12 0s8 3 12 0 8 3 12 0"/>'),
    golf: I('<path d="M20 40V8l14 6-14 6"/><ellipse cx="24" cy="40" rx="12" ry="3"/>'),
    hockey: I('<path d="M30 6L18 34c-1 3-3 4-6 4H6"/><ellipse cx="36" cy="38" rx="7" ry="3"/>'),
    other: I('<circle cx="24" cy="24" r="17"/><path d="M24 16v16M16 24h16"/>')
  };
  const G = (id, n, t) => ({ id, n, t });
  const SPORTS = [
    { id: 'volleyball', n: 'Volleyball', goals: [G('vert', 'Increase vertical jump', ['vert', 'power']), G('appr', 'Improve approach jump', ['vert', 'power', 'accel']), G('hit', 'Improve hitting power', ['throw', 'rot', 'upper', 'power']), G('lat', 'Improve lateral movement', ['lateral', 'agility']), G('react', 'Improve reaction time', ['react', 'agility']), G('str', 'Increase overall strength', ['strength', 'lower', 'upper']), G('sho', 'Improve shoulder strength and stability', ['shoulder', 'durability']), G('spd', 'Improve speed and explosiveness', ['speed', 'power'])] },
    { id: 'baseball', n: 'Baseball', goals: [G('velo', 'Increase throwing velocity', ['throw', 'rot', 'upper']), G('bat', 'Improve bat speed', ['rot', 'power']), G('rot', 'Improve rotational power', ['rot', 'power']), G('spd', 'Improve sprint speed', ['speed', 'accel']), G('arm', 'Improve throwing-arm durability', ['shoulder', 'durability']), G('str', 'Improve overall strength', ['strength', 'lower', 'upper']), G('agi', 'Improve agility', ['agility', 'lateral'])] },
    { id: 'basketball', n: 'Basketball', goals: [G('vert', 'Increase vertical jump', ['vert', 'power']), G('first', 'Improve first-step quickness', ['accel', 'agility']), G('lat', 'Improve lateral speed', ['lateral', 'agility']), G('spd', 'Improve sprint speed', ['speed', 'accel']), G('jend', 'Improve jumping endurance', ['vert', 'react', 'endur']), G('str', 'Increase strength', ['strength', 'lower', 'upper']), G('exp', 'Improve explosiveness', ['power', 'vert'])] },
    { id: 'football', n: 'Football', goals: [G('acc', 'Improve acceleration', ['accel', 'speed']), G('str', 'Increase strength', ['strength', 'lower', 'upper']), G('spd', 'Improve sprint speed', ['speed']), G('exp', 'Improve explosiveness', ['power', 'vert']), G('agi', 'Improve agility and change of direction', ['agility', 'lateral']), G('pow', 'Improve power', ['power', 'horiz'])] },
    { id: 'soccer', n: 'Soccer', goals: [G('spd', 'Improve sprint speed', ['speed']), G('end', 'Improve endurance', ['endur']), G('acc', 'Improve acceleration', ['accel', 'speed']), G('agi', 'Improve agility', ['agility', 'lateral']), G('lstr', 'Improve lower-body strength', ['lower', 'strength']), G('bal', 'Improve balance and stability', ['balance', 'core'])] },
    { id: 'track', n: 'Track and Field', goals: [G('spd', 'Improve sprint speed', ['speed']), G('acc', 'Improve acceleration out of the blocks', ['accel']), G('jump', 'Increase jumping power (jumps events)', ['vert', 'horiz', 'power']), G('throw', 'Improve throwing power (throws events)', ['throw', 'rot', 'upper', 'power']), G('send', 'Improve speed endurance', ['endur', 'speed']), G('str', 'Increase overall strength', ['strength', 'lower']), G('ham', 'Make hamstrings more resilient', ['durability'])] },
    { id: 'tennis', n: 'Tennis', goals: [G('first', 'Improve first-step quickness', ['accel', 'agility']), G('lat', 'Improve lateral movement', ['lateral', 'agility']), G('serve', 'Increase serve power', ['throw', 'shoulder', 'rot']), G('ground', 'Improve groundstroke power', ['rot', 'power']), G('end', 'Improve match endurance', ['endur']), G('sho', 'Improve shoulder durability', ['shoulder', 'durability']), G('bal', 'Improve balance and stability', ['balance', 'core'])] },
    { id: 'softball', n: 'Softball', goals: [G('velo', 'Increase throwing velocity', ['throw', 'rot', 'upper']), G('bat', 'Improve bat speed', ['rot', 'power']), G('rot', 'Improve rotational power', ['rot', 'power']), G('spd', 'Improve base-running speed', ['speed', 'accel']), G('arm', 'Improve throwing-arm durability', ['shoulder', 'durability']), G('str', 'Improve overall strength', ['strength', 'lower', 'upper']), G('agi', 'Improve agility', ['agility', 'lateral'])] },
    { id: 'wrestling', n: 'Wrestling', goals: [G('str', 'Increase overall strength', ['strength', 'lower', 'upper']), G('shot', 'Improve explosive shots and takedowns', ['power', 'horiz', 'accel']), G('pull', 'Improve grip and pulling strength', ['upper', 'strength']), G('cond', 'Improve match conditioning', ['endur']), G('core', 'Improve core strength', ['core']), G('bal', 'Improve balance and hip control', ['balance', 'lower'])] },
    { id: 'swimming', n: 'Swimming', goals: [G('pull', 'Improve pulling power in the water', ['upper', 'shoulder', 'throw']), G('start', 'Improve starts and turns', ['horiz', 'vert', 'power']), G('sho', 'Improve shoulder durability', ['shoulder', 'durability']), G('core', 'Improve core stability', ['core']), G('end', 'Improve endurance', ['endur']), G('str', 'Increase overall strength', ['strength', 'upper', 'lower'])] },
    { id: 'golf', n: 'Golf', goals: [G('club', 'Increase clubhead speed', ['rot', 'power']), G('rot', 'Improve rotational power', ['rot']), G('core', 'Improve core stability', ['core']), G('bal', 'Improve balance and stability', ['balance']), G('mob', 'Improve hip and back resilience', ['durability', 'balance']), G('str', 'Increase overall strength', ['strength', 'lower'])] },
    { id: 'hockey', n: 'Hockey', goals: [G('stride', 'Improve skating stride power', ['lateral', 'power', 'lower']), G('acc', 'Improve acceleration', ['accel']), G('lat', 'Improve lateral power', ['lateral', 'agility']), G('shot', 'Improve shot power', ['rot', 'upper', 'power']), G('end', 'Improve shift endurance', ['endur']), G('str', 'Increase strength', ['strength', 'lower', 'upper']), G('bal', 'Improve balance on your edges', ['balance', 'core'])] },
    { id: 'other', n: 'Other', goals: [G('jump', 'Increase jumping ability', ['vert', 'power']), G('spd', 'Improve sprint speed', ['speed', 'accel']), G('agi', 'Improve agility', ['agility', 'lateral']), G('str', 'Increase overall strength', ['strength', 'lower', 'upper']), G('pow', 'Improve power and explosiveness', ['power']), G('end', 'Improve endurance', ['endur']), G('core', 'Improve core stability', ['core']), G('res', 'Improve injury resilience', ['durability', 'shoulder'])] }
  ];

  /* positions: id, name, qualities (most important first), focus, two coaching cues, heavy = extra strength volume */
  const Q = (id, n, t, f, c1, c2, o) => Object.assign({ id, n, t, f, c: [c1, c2] }, o || {});
  const POS = {
    volleyball: [
      Q('oh', 'Outside Hitter', ['vert', 'throw', 'rot', 'shoulder', 'power'], 'approach jumping, arm swing power and shoulder durability for high hitting volume', 'Drive off the floor like your last approach step', 'Whip from the hips first, then the arm, like a hitting swing'),
      Q('opp', 'Opposite', ['vert', 'throw', 'power', 'shoulder', 'rot'], 'max vertical, right-side hitting power and blocking', 'Explode up as if closing a block on the right side', 'Fast arm, loose shoulder, finish through the ball'),
      Q('mb', 'Middle Blocker', ['vert', 'react', 'lateral', 'power', 'strength'], 'repeat quick jumps, fast lateral blocking footwork and quick-attack explosiveness', 'Quick off the ground, like reading the setter and going', 'Push sideways hard, then get straight up'),
      Q('set', 'Setter', ['agility', 'core', 'shoulder', 'vert', 'balance'], 'quick feet to the ball, a stable core for clean sets and jump setting', 'Light, quick feet, like getting under a tight pass', 'Stay tall and braced, like a jump set'),
      Q('lib', 'Libero / Defensive Specialist', ['lateral', 'agility', 'react', 'accel', 'core'], 'low lateral movement, first-step reaction and core control for digging', 'Stay low and push from the outside foot', 'React fast, then reset your base')
    ],
    baseball: [
      Q('p', 'Pitcher', ['throw', 'rot', 'shoulder', 'durability', 'lower'], 'leg drive and hip-to-shoulder rotation for velocity, plus arm care', 'Load the back hip like your leg lift, then drive', 'Rotate from the hips first; the arm follows'),
      Q('c', 'Catcher', ['strength', 'lower', 'durability', 'rot', 'throw'], 'leg strength and hip mobility for hours in the crouch, and a quick pop-up throw', 'Strong legs out of the squat, like popping up to throw', 'Fast transfer: hips turn, then throw'),
      Q('if', 'Infielder', ['agility', 'lateral', 'accel', 'rot', 'throw'], 'first-step quickness, lateral range and rotational throwing on the move', 'Explode sideways, like ranging into the hole', 'Quick hips through the throw'),
      Q('of', 'Outfielder', ['speed', 'accel', 'throw', 'rot', 'power'], 'top-end speed for range, quick jumps on the ball and a strong arm', 'Drive the knees like chasing a ball in the gap', 'Crow-hop power: hips, then arm'),
      Q('dh', 'Designated Hitter', ['rot', 'power', 'strength', 'lower', 'core'], 'bat speed and rotational power from strong legs and core', 'Turn hard from the back hip, like a swing', 'Brace the core so the hips can rotate fast')
    ],
    basketball: [
      Q('pg', 'Point Guard', ['accel', 'agility', 'lateral', 'speed', 'core'], 'first-step quickness, change of direction and on-ball defense', 'Explode on the first step, like blowing past a defender', 'Sit low and slide, like guarding the ball'),
      Q('sg', 'Shooting Guard', ['accel', 'vert', 'agility', 'lateral', 'balance'], 'quick bursts off screens, elevation on the jump shot and lateral defense', 'Burst, like coming off a screen', 'Land balanced, ready to shoot again'),
      Q('sf', 'Small Forward', ['vert', 'power', 'accel', 'lateral', 'strength'], 'all-around explosiveness: finishing at the rim, slashing and guarding multiple positions', 'Jump off two feet like finishing at the rim', 'Stay strong through contact'),
      Q('pf', 'Power Forward', ['strength', 'vert', 'power', 'upper', 'lower'], 'strength in the post, rebounding power and repeat jumps', 'Second jump fast, like a tip-in', 'Strong base, like holding position in the post'),
      Q('c', 'Center', ['strength', 'vert', 'upper', 'power', 'lower'], 'size and strength in the paint, rim protection and rebounding', 'Get big and strong off the floor, like contesting a shot', 'Own your space, like boxing out'),
    ],
    football: [
      Q('qb', 'Quarterback', ['rot', 'throw', 'shoulder', 'core', 'agility'], 'rotational throwing power, a durable arm and pocket movement', 'Hips lead, then the shoulders, like your throwing motion', 'Quick feet, like sliding in the pocket'),
      Q('rb', 'Running Back', ['accel', 'power', 'strength', 'agility', 'lower'], 'burst through the hole, cutting and leg drive through contact', 'Explode, like hitting the hole', 'Low pad level, drive the legs'),
      Q('wr', 'Wide Receiver', ['speed', 'accel', 'vert', 'agility', 'react'], 'top speed, sharp route breaks and high-point catches', 'Sprint mechanics: knees up, arms drive', 'Sink the hips and cut, like breaking a route'),
      Q('te', 'Tight End', ['strength', 'power', 'speed', 'upper', 'accel'], 'blocking strength plus enough speed to get open', 'Strong hands and hips, like a drive block', 'Burst off the line into your route'),
      Q('ol', 'Offensive Line', ['strength', 'lower', 'upper', 'power', 'core'], 'max strength, a powerful first step and hand strength', 'Drive from the hips, like coming off the ball', 'Brace hard; strong through the whole rep', { heavy: 1 }),
      Q('dl', 'Defensive Line', ['power', 'strength', 'accel', 'lower', 'upper'], 'explosive get-off, hand power and strength to shed blocks', 'Explode out of your stance', 'Violent hands, like shedding a block', { heavy: 1 }),
      Q('lb', 'Linebacker', ['power', 'strength', 'accel', 'lateral', 'agility'], 'downhill power, tackling strength and lateral pursuit', 'Trigger fast, then drive', 'Shuffle and stay square, like scraping to the ball'),
      Q('db', 'Defensive Back', ['speed', 'lateral', 'agility', 'accel', 'react'], 'backpedal-to-sprint transitions, hip turns and closing speed', 'Flip the hips and go', 'React and break on the ball'),
      Q('k', 'Kicker / Punter', ['power', 'rot', 'balance', 'core', 'durability'], 'leg swing power, hip mobility and single-leg balance', 'Plant leg strong and stable', 'Snap through from the hip')
    ],
    soccer: [
      Q('gk', 'Goalkeeper', ['lateral', 'vert', 'react', 'power', 'core'], 'explosive diving and lateral push-offs, jumping for crosses and reaction speed', 'Push off sideways, like diving to the corner', 'Jump and reach high, like claiming a cross'),
      Q('cb', 'Center Back', ['strength', 'vert', 'power', 'accel', 'lower'], 'aerial duels, physical strength and short recovery sprints', 'Jump strong, like winning a header', 'Strong base through contact'),
      Q('fb', 'Fullback / Wingback', ['endur', 'speed', 'accel', 'lateral', 'agility'], 'repeat sprints up and down the flank and 1v1 defending', 'Sprint and recover, again and again', 'Low and patient, then explode'),
      Q('cm', 'Central Midfielder', ['endur', 'agility', 'accel', 'core', 'balance'], 'the engine: endurance, quick turns and holding off pressure', 'Quick turn, like receiving on the half-turn', 'Strong core to hold off a challenge'),
      Q('w', 'Winger', ['speed', 'accel', 'agility', 'lateral', 'endur'], 'top speed, quick cuts in 1v1s and repeat sprints', 'Burst past your defender', 'Sharp cut, then accelerate'),
      Q('st', 'Striker', ['accel', 'power', 'speed', 'vert', 'strength'], 'acceleration in the box, shooting power and holding up the ball', 'Explode, like getting across your defender', 'Powerful hips, like striking the ball')
    ],
    track: [
      Q('spr', 'Sprints (100–400 m)', ['speed', 'accel', 'power', 'vert', 'lower'], 'block starts, max velocity and elastic stiffness', 'Big push, like driving out of the blocks', 'Quick ground contacts, stay tall'),
      Q('hur', 'Hurdles', ['speed', 'balance', 'accel', 'power', 'core'], 'speed between hurdles, hip mobility and rhythm', 'Attack, like the lead leg going over', 'Snap the trail leg through'),
      Q('mid', 'Middle Distance (800–1600 m)', ['endur', 'speed', 'durability', 'core', 'uni'], 'speed endurance, a strong kick and injury resilience', 'Smooth and relaxed, like a race pace', 'Finish strong, like your last 200'),
      Q('dist', 'Distance', ['endur', 'durability', 'uni', 'core', 'balance'], 'running economy, single-leg strength and injury prevention', 'Stable hips over the stance leg', 'Light, quick feet'),
      Q('jmp', 'Jumps', ['vert', 'power', 'horiz', 'speed', 'react'], 'takeoff power, approach speed and reactive stiffness', 'Stiff ankle, fast off the ground, like a takeoff', 'Drive the knee up hard'),
      Q('thr', 'Throws', ['power', 'strength', 'rot', 'throw', 'upper'], 'total-body power, strength and rotation for distance', 'Legs, then hips, then arm, like a throw', 'Stay braced and finish tall', { heavy: 1 })
    ],
    tennis: [
      Q('base', 'Baseliner', ['lateral', 'endur', 'rot', 'agility', 'core'], 'side-to-side movement, rotational groundstroke power and long-rally endurance', 'Push off the outside foot, like covering the baseline', 'Rotate from the hips, like a forehand'),
      Q('all', 'All-Court Player', ['accel', 'agility', 'rot', 'throw', 'lateral'], 'moving forward and side to side, plus power on every shot', 'First step fast, like moving to a drop shot', 'Hips lead the swing'),
      Q('net', 'Serve-and-Volley / Net Player', ['throw', 'shoulder', 'accel', 'react', 'vert'], 'serve power, quick hands and fast reactions at the net', 'Explode up, like your serve', 'Split step, then react')
    ],
    softball: [
      Q('p', 'Pitcher', ['rot', 'power', 'lower', 'durability', 'shoulder'], 'leg drive off the rubber, hip rotation and arm care', 'Drive off the back leg, like your push off the rubber', 'Rotate fast through release'),
      Q('c', 'Catcher', ['strength', 'lower', 'durability', 'rot', 'throw'], 'leg strength and hip mobility for the crouch and a quick throw', 'Pop up from your legs', 'Quick hips into the throw'),
      Q('if', 'Infielder', ['agility', 'lateral', 'accel', 'rot', 'throw'], 'first-step quickness, range and throwing on the move', 'Explode sideways to the ball', 'Hips through the throw'),
      Q('of', 'Outfielder', ['speed', 'accel', 'throw', 'rot', 'power'], 'sprint speed, jumps on the ball and a strong arm', 'Drive the knees, chase it down', 'Crow-hop power into the throw')
    ],
    wrestling: [
      Q('light', 'Lightweight', ['accel', 'power', 'agility', 'endur', 'upper'], 'speed on shots, relative strength and a deep gas tank', 'Fast level change, like a shot', 'Keep the pace high'),
      Q('mid', 'Middleweight', ['power', 'strength', 'endur', 'upper', 'core'], 'a mix of power, strength and conditioning', 'Drive through, like finishing a takedown', 'Strong grip, strong core'),
      Q('heavy', 'Heavyweight', ['strength', 'power', 'upper', 'lower', 'core'], 'maximum strength, hip power and control on top', 'Heavy hips, drive forward', 'Stay braced and strong', { heavy: 1 })
    ],
    swimming: [
      Q('sfr', 'Sprint Freestyle', ['power', 'upper', 'vert', 'horiz', 'shoulder'], 'explosive starts and turns, pulling power and shoulder health', 'Explode, like coming off the block', 'Long, strong pull'),
      Q('dfr', 'Distance Freestyle', ['endur', 'shoulder', 'durability', 'core', 'upper'], 'shoulder endurance, a stable core and efficient pulling', 'Smooth and controlled', 'Keep the core tight, like a long glide'),
      Q('back', 'Backstroke', ['shoulder', 'core', 'upper', 'rot', 'durability'], 'shoulder mobility, core rotation and strong underwaters', 'Rotate through the core', 'Shoulders stay healthy and controlled'),
      Q('breast', 'Breaststroke', ['power', 'lower', 'vert', 'core', 'strength'], 'a powerful kick, hip strength and timing', 'Snap the legs together, like your kick', 'Drive from the hips'),
      Q('fly', 'Butterfly', ['power', 'upper', 'core', 'shoulder', 'vert'], 'upper-body power, core undulation and shoulder durability', 'Powerful pull, like your fly stroke', 'Tight core through the whole rep'),
      Q('im', 'Individual Medley', ['endur', 'power', 'shoulder', 'core', 'upper'], 'all-around strength and endurance for every stroke', 'Strong and steady', 'Control the shoulders')
    ],
    hockey: [
      Q('c', 'Center', ['accel', 'lateral', 'endur', 'rot', 'power'], 'faceoff strength, two-way skating and quick starts', 'Explode, like the first strides after a faceoff', 'Push sideways, like a crossover'),
      Q('w', 'Winger', ['accel', 'speed', 'rot', 'lateral', 'power'], 'speed on the rush and shot power', 'Drive hard, like a breakaway', 'Rotate through, like a one-timer'),
      Q('d', 'Defense', ['strength', 'lateral', 'power', 'rot', 'core'], 'strength along the boards, backward and lateral skating, and a hard shot', 'Strong base, like battling in the corner', 'Push sideways, like pivoting backward'),
      Q('g', 'Goalie', ['lateral', 'balance', 'core', 'react', 'durability'], 'lateral push power, hip mobility and reaction speed', 'Push hard sideways, like a butterfly slide', 'Stay balanced and set')
    ]
  };
  const CUET = {"volleyball.mb": ["vert", "lateral"], "baseball.c": ["strength", "throw"], "baseball.if": ["agility", "throw"], "baseball.of": ["speed", "throw"], "baseball.dh": ["rot", "core"], "basketball.sf": ["vert", "strength"], "basketball.pf": ["vert", "strength"], "basketball.c": ["vert", "strength"], "football.qb": ["rot", "agility"], "football.rb": ["accel", "strength"], "football.wr": ["speed", "agility"], "football.te": ["strength", "accel"], "football.dl": ["power", "upper"], "football.lb": ["power", "lateral"], "football.k": ["balance", "rot"], "soccer.cb": ["vert", "strength"], "soccer.fb": ["endur", "lateral"], "soccer.cm": ["agility", "core"], "soccer.w": ["speed", "agility"], "soccer.st": ["accel", "rot"], "track.dist": ["uni", "endur"], "tennis.base": ["lateral", "rot"], "tennis.all": ["accel", "rot"], "tennis.net": ["throw", "react"], "softball.p": ["power", "rot"], "softball.c": ["strength", "throw"], "softball.if": ["agility", "throw"], "softball.of": ["speed", "throw"], "wrestling.light": ["accel", "endur"], "wrestling.mid": ["power", "core"], "wrestling.heavy": ["strength", "core"], "swimming.dfr": ["upper", "core"], "swimming.back": ["rot", "shoulder"], "swimming.fly": ["upper", "core"], "swimming.im": ["upper", "shoulder"], "hockey.w": ["accel", "rot"]};
  Object.keys(POS).forEach(sid => POS[sid].forEach(p => { p.ct = CUET[sid + '.' + p.id] || p.t.slice(0, 2); }));
  /* which exercise types a cue about a quality can go on */
  const CUESLOT = { vert: ['jump', 'power'], react: ['jump', 'power'], horiz: ['jump', 'power'], power: ['jump', 'power'], speed: ['speed', 'cond'], accel: ['speed', 'jump'], endur: ['speed', 'cond'], agility: ['agility'], lateral: ['agility', 'uni'], rot: ['rot'], throw: ['rot', 'upperP'], strength: ['strL', 'hinge'], lower: ['strL', 'hinge', 'uni'], upper: ['push', 'pull', 'upperP'], core: ['core'], balance: ['uni', 'core'], uni: ['uni'], shoulder: ['shoulder'], durability: ['shoulder'] };
  const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
  const AGES = [['u15', 'Under 15'], ['15', '15–17'], ['18', '18–24'], ['25', '25–34'], ['35', '35+']];
  const DAYSN = [2, 3, 4, 5, 6];
  const DURS = [['20', '20–30 minutes', 4], ['30', '30–45 minutes', 5], ['45', '45–60 minutes', 6], ['60', '60–75 minutes', 7]];
  const EQUIP = [['gym', 'Full gym'], ['db', 'Dumbbells'], ['bb', 'Barbells and weight plates'], ['band', 'Resistance bands'], ['kb', 'Kettlebells'], ['mb', 'Medicine balls'], ['pull', 'Pull-up bar'], ['box', 'Plyometric boxes'], ['none', 'No equipment']];
  const SEASONS = [['off', 'Offseason'], ['pre', 'Preseason'], ['in', 'In season'], ['none', 'Not currently competing']];

  /* exercise metadata: slot type, equipment (any of; [] = none needed), qualities, minimum level, barbell */
  const M = (slot, eq, t, o) => Object.assign({ slot, eq, t, lvl: 0 }, o || {});
  const META = {
    boxjump: M('jump', ['box'], ['vert', 'power', 'lower']),
    depth: M('jump', ['box'], ['vert', 'react', 'power'], { lvl: 1, young: 0 }),
    approach: M('jump', [], ['vert', 'power', 'accel'], { sports: ['volleyball'] }),
    jumpsquat: M('jump', [], ['vert', 'power', 'lower']),
    bound: M('jump', [], ['lateral', 'agility', 'balance', 'power']),
    broadjump: M('jump', [], ['horiz', 'accel', 'power']),
    calf: M('acc', [], ['vert', 'react', 'durability']),
    sprint: M('speed', [], ['speed', 'accel']),
    tempo: M('cond', [], ['endur']),
    shuffle: M('agility', [], ['lateral', 'agility']),
    shuttle: M('agility', [], ['agility', 'accel', 'lateral']),
    backsquat: M('strL', ['bb'], ['strength', 'lower', 'vert'], { bb: 1 }),
    trapbar: M('strL', ['gym'], ['strength', 'lower', 'vert', 'accel'], { bb: 1 }),
    gobletsquat: M('strL', ['db', 'kb'], ['strength', 'lower']),
    bss: M('uni', [], ['strength', 'lower', 'balance']),
    stepup: M('uni', [], ['strength', 'lower', 'balance']),
    latlunge: M('uni', [], ['lateral', 'lower', 'balance', 'strength']),
    rdl: M('hinge', ['bb'], ['strength', 'lower', 'speed', 'durability'], { bb: 1 }),
    slrdl: M('hinge', [], ['balance', 'lower', 'durability']),
    glutebridge: M('hinge', [], ['lower', 'durability', 'speed']),
    nordic: M('hinge', [], ['speed', 'durability'], { lvl: 1, young: 0 }),
    kbswing: M('power', ['kb'], ['power', 'vert', 'accel']),
    hangclean: M('power', ['bb'], ['power', 'vert'], { lvl: 1, bb: 1, young: 0 }),
    scoop: M('power', ['mb'], ['power', 'vert']),
    pushpress: M('upperP', ['bb'], ['upper', 'power', 'strength'], { bb: 1 }),
    slam: M('upperP', ['mb'], ['power', 'upper', 'core', 'throw']),
    chestpass: M('upperP', ['mb'], ['upper', 'power']),
    rotthrow: M('rot', ['mb'], ['rot', 'power', 'throw', 'core']),
    chop: M('rot', ['band'], ['rot', 'core']),
    pullup: M('pull', ['pull'], ['upper', 'strength']),
    dbrow: M('pull', ['db', 'kb'], ['upper', 'strength', 'shoulder']),
    pulldown: M('pull', ['band'], ['upper', 'shoulder', 'throw']),
    pushup: M('push', [], ['upper', 'strength']),
    dbbench: M('push', ['db'], ['upper', 'strength']),
    er9090: M('shoulder', ['band'], ['shoulder', 'durability', 'throw']),
    pallof: M('core', ['band'], ['core', 'rot', 'balance']),
    deadbug: M('core', [], ['core']),
    plank: M('core', [], ['core'])
  };
  const SLOTS = {
    L: { title: 'Lower-Body Power and Strength', sh: 'Lower', s: ['jump', 'strL', 'uni', 'hinge', 'core', 'acc', 'power'] },
    U: { title: 'Upper Body and Rotational Power', sh: 'Upper', s: ['upperP', 'rot', 'push', 'pull', 'shoulder', 'core', 'rot'] },
    S: { title: 'Speed, Agility and Reactive Jumps', sh: 'Speed', s: ['speed', 'agility', 'jump', 'hinge', 'core', 'uni', 'acc'] },
    F: { title: 'Full-Body Power and Core', sh: 'Power', s: ['power', 'jump', 'pull', 'uni', 'shoulder', 'core', 'agility'] },
    C: { title: 'Agility and Conditioning', sh: 'Agility', s: ['agility', 'speed', 'cond', 'uni', 'core', 'shoulder', 'jump'] },
    T: { title: 'Total-Body Strength and Jumps', sh: 'Strength', s: ['jump', 'strL', 'push', 'pull', 'hinge', 'core', 'rot'] },
    L2: { title: 'Single-Leg Strength and Balance', sh: 'Legs', s: ['jump', 'uni', 'hinge', 'uni', 'core', 'acc', 'agility'] }
  };
  const SPLIT = { 2: ['T', 'F'], 3: ['L', 'U', 'S'], 4: ['L', 'U', 'S', 'F'], 5: ['L', 'U', 'S', 'F', 'C'], 6: ['L', 'U', 'S', 'L2', 'F', 'C'] };
  const FALLBACK = { strL: ['uni'], hinge: ['uni'], upperP: ['push', 'rot'], rot: ['core'], power: ['jump'], pull: ['shoulder', 'push'], push: ['pull'], shoulder: ['core'], cond: ['agility', 'speed'], acc: ['core'], speed: ['agility'], agility: ['speed'], uni: ['hinge'], jump: ['speed'], core: ['shoulder'] };

  function eqSet(ans) { const e = ans.eq || []; return e.includes('gym') ? ['gym', 'db', 'bb', 'band', 'kb', 'mb', 'pull', 'box'] : e.filter(x => x !== 'none'); }
  function available(ans) {
    const eq = eqSet(ans), young = ans.age === 'u15', lv = ans.lvl || 0, sp = ans.sports || [];
    return Object.keys(META).filter(id => {
      const m = META[id];
      if (m.eq.length && !m.eq.some(k => eq.includes(k) || (k === 'gym' && (ans.eq || []).includes('gym')))) return false;
      if (m.lvl > lv) return false;
      if (young && (m.young === 0 || (m.bb && lv < 1))) return false;
      if (m.sports && !m.sports.some(s => sp.includes(s))) return false;
      return true;
    });
  }
  function goalWeights(ans) {
    const w = {};
    (ans.sports || []).forEach(sid => {
      const sp = SPORTS.find(s => s.id === sid); if (!sp) return;
      (ans.goals[sid] || []).forEach(gid => { const g = sp.goals.find(x => x.id === gid); if (g) g.t.forEach((t, k) => { w[t] = (w[t] || 0) + (k === 0 ? 2 : 1); }); });
    });
    posOf(ans).forEach(p => p.t.forEach((t, k) => { w[t] = (w[t] || 0) + (k === 0 ? 4 : k === 1 ? 3 : k === 2 ? 2 : 1); }));
    return w;
  }
  const posOf = ans => (ans.sports || []).flatMap(sid => ((ans.pos || {})[sid] || []).map(pid => (POS[sid] || []).find(p => p.id === pid)).filter(Boolean));
  const posText = ans => (ans.sports || []).map(sid => { const ps = ((ans.pos || {})[sid] || []).map(pid => (POS[sid] || []).find(p => p.id === pid)).filter(Boolean); return ps.length ? ps.map(p => p.n).join(' / ') : ''; }).filter(Boolean).join(', ');
  function rx(id, slot, ans) {
    const lv = ans.lvl || 0, inS = ans.season === 'in';
    const P = {
      jump: [3 + (lv === 2 ? 1 : 0), '3–5', 75], speed: [5, '15–20 yd', 75], agility: [4, id === 'shuffle' ? '10 yd each way' : '1 rep', 60], cond: [6, '60 yd', 45],
      strL: lv === 0 ? [3, '8', 90] : lv === 1 ? [4, '5', 120] : [4, '4', 150], uni: [3, '6–8 per leg', 60], hinge: [3, '6–8', 75],
      power: [3 + (lv === 2 ? 1 : 0), '5', 75], upperP: [3, '5', 75], rot: [3, '5 per side', 45], push: [3, '6–10', 75], pull: [3, '6–10', 75],
      shoulder: [2, '12 per side', 30], core: [2, '10', 30], acc: [2, '10 per leg', 45]
    }[slot] || [3, '8', 60];
    let [sets, reps, rest] = P;
    const R = { depth: '3', approach: '2', bound: '5 per side', broadjump: '3', boxjump: '3', kbswing: '10', hangclean: '3', scoop: '4', pushpress: '5', slam: '5', chestpass: '6', pullup: '5–8', pulldown: '12', plank: '30–45 sec', deadbug: '10', pallof: '10 per side', chop: '10 per side', er9090: '12 per side', nordic: '4–6', glutebridge: '10 per leg', slrdl: '8 per leg', latlunge: '6 per side', stepup: '8 per leg', calf: '10 per leg', rdl: '6–8', dbrow: '8 per arm', gobletsquat: lv === 0 ? '8–10' : '6–8' };
    if (R[id]) reps = R[id];
    if (id === 'nordic') sets = 2;
    if (inS && ['strL', 'uni', 'hinge', 'push', 'pull', 'cond', 'jump', 'speed'].includes(slot)) sets = Math.max(2, sets - 1);
    if (ans.age === 'u15' && slot === 'strL') { reps = '8–10'; rest = 90; }
    return { sets, reps, rest };
  }
  function pick(slot, ok, w, used, dayUsed, ans) {
    const tryS = [slot].concat(FALLBACK[slot] || []);
    for (let pass = 0; pass < 2; pass++) for (const sl of tryS) {
      const c = ok.filter(id => META[id].slot === sl && !dayUsed.has(id) && (pass || !used.has(id)));
      if (!c.length) continue;
      const score = id => META[id].t.reduce((s, t) => s + (w[t] || 0), 0) + (used.has(id) ? -3 : 0) + (META[id].sports ? 2 : 0) + (META[id].bb && (ans.lvl || 0) >= 1 ? 1 : 0) + (sl !== slot ? -2 : 0);
      c.sort((a, b) => score(b) - score(a) || a.localeCompare(b));
      return { id: c[0], slot: sl };
    }
    const any = ok.filter(id => !dayUsed.has(id) && ['core', 'push', 'pull', 'uni', 'hinge', 'jump', 'rot', 'shoulder', 'acc'].includes(META[id].slot) && !used.has(id))
      .concat(ok.filter(id => !dayUsed.has(id) && ['core', 'push', 'uni', 'hinge', 'acc'].includes(META[id].slot)));
    return any.length ? { id: any[0], slot: META[any[0]].slot } : null;
  }
  function phasesFor(season) {
    if (season === 'in') return [
      { weeks: [1, 2], name: 'Settle In', txt: 'Learn the movements and find your working weights. Keep sessions short so you stay fresh for games.' },
      { weeks: [3, 4, 5], name: 'Maintain', txt: 'Hold on to strength and power during the season. Stay 2–3 reps away from failure, and shorten a session after a hard game.' },
      { weeks: [6], name: 'Sharpen', txt: 'Keep the weights crisp and fast. Quality over quantity.' },
      { weeks: [7], name: 'Recover and Retest', txt: 'Half the normal sets. Retest your key numbers and recover for the rest of the season.' }];
    if (season === 'pre') return [
      { weeks: [1, 2], name: 'Prime', txt: 'Groove technique and build work capacity with moderate weights.' },
      { weeks: [3, 4, 5], name: 'Power Build', txt: 'Shift toward speed and power. Add 5–10 lb to main lifts only when every rep stays fast and clean.' },
      { weeks: [6], name: 'Peak', txt: 'Highest intensity, slightly less volume. Move fast and stay sharp for the season.' },
      { weeks: [7], name: 'Deload and Retest', txt: 'Half the normal sets. Retest, recover and get ready to compete.' }];
    return [
      { weeks: [1, 2], name: 'Learning', txt: 'Learn the movements. Keep weights moderate. Focus on proper technique.' },
      { weeks: [3, 4, 5], name: 'Building', txt: 'Add 5–10 lb to the main lifts each week when technique stays solid. Keep prioritizing movement quality.' },
      { weeks: [6], name: 'Peak', txt: 'Your heaviest planned training week. Don\u2019t trade movement quality for heavier loads.' },
      { weeks: [7], name: 'Deload and Retest', txt: 'Perform half the normal sets. Retest your key numbers and compare them with Week 1.' }];
  }
  function warmupFor(ans) {
    const eq = eqSet(ans), w = [{ id: 'rope', dose: '2 minutes' }, { id: 'legswing', dose: '10 per leg each way' }, { id: 'lunge', dose: '5 per side' }, { id: 'hipcirc', dose: '8 each way' }];
    if (eq.includes('band')) w.push({ id: 'pullapart', dose: '1 × 15' });
    w.push({ id: 'pogo', dose: '2 × 15' });
    if ((ans.sports || []).includes('volleyball')) w.push({ id: 'approach70', dose: '2 jumps at about 70% effort' });
    return w;
  }
  const durOf = ans => (DURS.find(d => d[0] === ans.dur) || DURS[1]);
  const sportNames = ans => (ans.sports || []).map(s => s === 'other' ? (ans.other || 'Other sport') : (SPORTS.find(x => x.id === s) || {}).n).filter(Boolean);

  /* rule-based plan: always works, even offline */
  function generate(ans) {
    const ok = available(ans), w = goalWeights(ans), nEx = durOf(ans)[2], split = SPLIT[ans.days] || SPLIT[4], used = new Set();
    const days = split.map(k => {
      const T = SLOTS[k], dayUsed = new Set(), its = [];
      for (const sl of T.s) {
        if (its.length >= nEx) break;
        const p = pick(sl, ok, w, used, dayUsed, ans); if (!p) continue;
        dayUsed.add(p.id); used.add(p.id);
        its.push(Object.assign({ id: p.id, slot: p.slot }, rx(p.id, p.slot, ans)));
      }
      const a = its[its.length - 2], b = its[its.length - 1];
      if (a && b && ['shoulder', 'core', 'acc'].includes(a.slot) && ['shoulder', 'core', 'acc'].includes(b.slot)) { a.ss = 'A'; b.ss = 'A'; }
      return { title: T.title, sh: T.sh, focus: k, items: its };
    });
    // make sure the athlete's top priorities show up somewhere
    const top = Object.keys(w).sort((x, y) => w[y] - w[x]).slice(0, 3);
    top.forEach(t => {
      if (days.some(d => d.items.some(i => META[i.id].t.includes(t)))) return;
      const cand = ok.filter(id => META[id].t.includes(t) && !used.has(id))[0]; if (!cand) return;
      const d = days[days.length - 1], k = d.items.findIndex(i => i.slot === 'acc' || i.slot === 'core');
      const it = Object.assign({ id: cand, slot: META[cand].slot }, rx(cand, META[cand].slot, ans));
      if (k >= 0) d.items[k] = it; else if (d.items.length) d.items[d.items.length - 1] = it;
      used.add(cand);
    });
    const names = sportNames(ans), ps = posOf(ans);
    // position coaching: cue the first exercise each day that trains the position's top qualities
    if (ps.length) days.forEach((d, k) => {
      const p = ps[k % ps.length];
      [0, 1].forEach(j => { const sl = CUESLOT[p.ct[j]] || []; const it = d.items.find(i => !i.note && sl.includes(i.slot)); if (it) it.note = p.c[j]; });
    });
    if (ps.some(p => p.heavy) && (ans.lvl || 0) >= 1) days.forEach(d => d.items.forEach(i => { if (i.slot === 'strL' || i.slot === 'hinge') i.sets = Math.min(5, i.sets + 1); }));
    const p1 = ps.length === 1 ? ps[0] : null, one = names.length === 1;
    return {
      name: p1 && one ? `${p1.n.split(' / ')[0]} ${names[0]} Plan` : (names.length > 2 ? 'Multi-Sport' : names.join(' + ')) + ' Performance Plan',
      summary: `${ans.days} days a week for ${names.join(', ')}${ps.length ? ' (' + posText(ans) + ')' : ''}. ${p1 ? 'Focus: ' + p1.f + '.' : ps.length ? 'Built around your positions and goals.' : 'Built around your goals.'} ${durOf(ans)[1].replace(' minutes', '-minute')} sessions.`,
      days: days.map(d => ({ title: d.title, sh: d.sh, items: d.items.map(i => ({ id: i.id, sets: i.sets, reps: i.reps, rest: i.rest, note: i.note || undefined, ss: i.ss || undefined })) }))
    };
  }

  /* make an AI-written plan safe to use: only known, allowed exercises and sane numbers */
  function validate(ai, draft, ans) {
    const ok = new Set(available(ans)), n = (SPLIT[ans.days] || SPLIT[4]).length, nEx = durOf(ans)[2];
    const str = (v, max) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
    const num = (v, lo, hi, d) => { const x = Math.round(Number(v)); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; };
    if (!ai || typeof ai !== 'object' || !Array.isArray(ai.days) || ai.days.length !== n) return null;
    let fixes = 0;
    const days = ai.days.map((d, k) => {
      const base = draft.days[k], seen = new Set(), its = [];
      const src = Array.isArray(d && d.items) ? d.items.slice(0, nEx + 1) : [];
      src.forEach((it, j) => {
        let id = it && typeof it.id === 'string' ? it.id.trim() : '';
        if (!ok.has(id) || seen.has(id)) { fixes++; const alt = base.items.find(b => !seen.has(b.id)); if (!alt) return; id = alt.id; it = Object.assign({}, alt, { note: '' }); }
        seen.add(id);
        const dflt = base.items.find(b => b.id === id) || rx(id, META[id].slot, ans);
        its.push({ id, sets: num(it.sets, 1, 6, dflt.sets), reps: str(String(it.reps == null ? '' : it.reps), 24) || dflt.reps, rest: num(it.rest, 15, 240, dflt.rest), note: str(it.note, 160) || undefined, ss: it.ss === 'A' || it.ss === 'B' ? it.ss : undefined });
      });
      while (its.length < Math.max(3, nEx - 1)) { const alt = base.items.find(b => !seen.has(b.id)); if (!alt) break; seen.add(alt.id); its.push(Object.assign({}, alt)); fixes++; }
      const ssN = {}; its.forEach(i => { if (i.ss) ssN[i.ss] = (ssN[i.ss] || 0) + 1; }); its.forEach(i => { if (i.ss && ssN[i.ss] !== 2) delete i.ss; });
      return { title: str(d && d.title, 44) || base.title, sh: str(d && d.short, 10) || base.sh, items: its };
    });
    return { name: str(ai.name, 48) || draft.name, summary: str(ai.summary, 320) || draft.summary, tips: Array.isArray(ai.tips) ? ai.tips.map(t => str(t, 200)).filter(Boolean).slice(0, 4) : [], days, fixes };
  }

  return { POS, posOf, posText, ICONS, SPORTS, LEVELS, AGES, DAYSN, DURS, EQUIP, SEASONS, META, available, goalWeights, generate, validate, phasesFor, warmupFor, durOf, sportNames, eqSet };
})();
