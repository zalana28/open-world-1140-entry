// The Saltroad gazetteer: every named place, road bell, neighbour and errand in the vale.
// World units are metres-ish; the vale is 4800 x 3600, crossed on foot, by sail-cart, or by skiff.
export const WORLD = { w: 4800, h: 3600 };
export const START = { x: 1500, y: 2050 };

export const LANDMARKS = [
  { id: 'brinewick', name: 'Brinewick Town', x: 1420, y: 1980, kind: 'town', blurb: 'Salt merchants, a windmill, and the courier post.' },
  { id: 'lighthouse', name: 'Gullspire Lighthouse', x: 4320, y: 680, kind: 'lighthouse', blurb: 'Its lamp answers the nine road bells.' },
  { id: 'lake', name: 'Mirror Lake', x: 3550, y: 1020, kind: 'lake', blurb: 'Still water, reed beds, one patient skiff.' },
  { id: 'pinewood', name: 'Hushpine Forest', x: 760, y: 760, kind: 'forest', blurb: 'Pines so tall the wind arrives late.' },
  { id: 'peak', name: 'Widow Peak', x: 620, y: 420, kind: 'peak', blurb: 'Snow in every month, goats in most.' },
  { id: 'ruins', name: 'Sunken Forum', x: 2550, y: 3050, kind: 'ruins', blurb: 'A drowned market of pillars and salt.' },
  { id: 'flats', name: 'The White Flats', x: 3650, y: 2750, kind: 'flats', blurb: 'A sea that forgot to be water.' },
  { id: 'dunes', name: 'Amber Dunes', x: 900, y: 3050, kind: 'dunes', blurb: 'Hills that walk a little every year.' },
  { id: 'canyon', name: 'Throat Canyon', x: 2450, y: 620, kind: 'canyon', blurb: 'Red rock, one rope bridge, good echoes.' },
  { id: 'oasis', name: 'Palmshade Oasis', x: 1650, y: 2950, kind: 'oasis', blurb: 'Dates, shade, and the best well on the road.' },
  { id: 'mill', name: 'Brinewick Windmill', x: 1780, y: 1720, kind: 'mill', blurb: 'Grinds salt finer than snow.' },
  { id: 'dock', name: 'Reed Dock', x: 3180, y: 1420, kind: 'dock', blurb: 'Take the skiff. Bring it back. Mostly.' },
];

// The nine road bells: ring each one (walk up, press E) to light the Saltroad for night travellers.
export const BELLS = [
  { id: 'bell-town', name: 'Town Bell', x: 1560, y: 1900 },
  { id: 'bell-mill', name: 'Mill Bell', x: 1860, y: 1810 },
  { id: 'bell-bridge', name: 'Bridge Bell', x: 2330, y: 1560 },
  { id: 'bell-pine', name: 'Pine Bell', x: 980, y: 1080 },
  { id: 'bell-peak', name: 'Peak Bell', x: 820, y: 560 },
  { id: 'bell-canyon', name: 'Canyon Bell', x: 2520, y: 820 },
  { id: 'bell-dock', name: 'Dock Bell', x: 3100, y: 1500 },
  { id: 'bell-oasis', name: 'Oasis Bell', x: 1760, y: 2880 },
  { id: 'bell-forum', name: 'Forum Bell', x: 2650, y: 2960 },
];

// Neighbours wander their home patch and share a line when you press E beside them.
export const NPCS = [
  { name: 'Mayor Sella', role: 'mayor', x: 1470, y: 1930, home: 130, coat: '#7a3b5e', line: 'Courier! The road bells have gone dark. Ring all nine and the vale can travel by night again.' },
  { name: 'Bram the Miller', role: 'miller', x: 1810, y: 1790, home: 90, coat: '#8a6a35', line: 'Wind is free, salt is patient, and my mill is neither. Mind the sail-cart, she pulls left.' },
  { name: 'Old Fen', role: 'fisher', x: 3140, y: 1460, home: 80, coat: '#2e5e63', line: 'Skiff is yours, courier. Mirror Lake keeps what it catches, so steer kind.' },
  { name: 'Keeper Wren', role: 'keeper', x: 4240, y: 800, home: 90, coat: '#33518f', line: 'Nine bells, one lamp. When the last bell rings I will answer from the Gullspire.' },
  { name: 'Tova', role: 'goatherd', x: 900, y: 700, home: 170, coat: '#5d7a35', line: 'The goats know every shortcut in the Hushpines. They just refuse to publish.' },
  { name: 'Pell', role: 'merchant', x: 1380, y: 2110, home: 110, coat: '#a04a2a', line: 'Salt for the Forum, dates for the town, gossip for everyone. The road provides.' },
  { name: 'Sister Anka', role: 'pilgrim', x: 2600, y: 3000, home: 120, coat: '#6b5b95', line: 'The Sunken Forum still holds its market days. Only the prices have drowned.' },
  { name: 'Juno', role: 'child', x: 1590, y: 2140, home: 150, coat: '#c2577a', line: 'When I grow up I will drive the sail-cart so fast the bells ring themselves!' },
];

// The errand chain. Each step points the route line at a real place in the world.
export const QUESTS = [
  { title: 'The Dark Road', task: 'Speak with Mayor Sella in Brinewick Town', target: { x: 1470, y: 1930 }, kind: 'talk', npc: 'Mayor Sella', reward: 10,
    done: 'Sella presses the courier seal into your palm. "Nine bells, courier. Start with ours."' },
  { title: 'First Bell', task: 'Ring the Town Bell by the plaza', target: { x: 1560, y: 1900 }, kind: 'bell', bell: 'bell-town', reward: 15,
    done: 'The Town Bell speaks, and every window in Brinewick lights at once.' },
  { title: 'Salt for the Miller', task: 'Carry the salt sack to Bram at the windmill', target: { x: 1810, y: 1790 }, kind: 'talk', npc: 'Bram the Miller', reward: 20,
    done: 'Bram hefts the sack. "Take my sail-cart. East road, mind the bridge."' },
  { title: 'East by Sail-Cart', task: 'Drive the sail-cart east and ring the Bridge Bell', target: { x: 2330, y: 1560 }, kind: 'bell', bell: 'bell-bridge', reward: 25,
    done: 'Canvas cracking, you cross the river. The Bridge Bell rings over the water.' },
  { title: 'The Fisher’s Skiff', task: 'Meet Old Fen at Reed Dock on Mirror Lake', target: { x: 3140, y: 1460 }, kind: 'talk', npc: 'Old Fen', reward: 20,
    done: 'Fen unties the skiff. "Keeper Wren waits at the Gullspire. Row true."' },
  { title: 'Across Mirror Lake', task: 'Sail the skiff to Keeper Wren at Gullspire Lighthouse', target: { x: 4240, y: 800 }, kind: 'talk', npc: 'Keeper Wren', reward: 40,
    done: 'Wren takes the parcel and looks south. "Five bells still dark, courier."' },
  { title: 'Bells of the South', task: 'Ring the Oasis Bell at Palmshade', target: { x: 1760, y: 2880 }, kind: 'bell', bell: 'bell-oasis', reward: 30,
    done: 'Palm shadows sway. The Oasis Bell answers the lake behind you.' },
  { title: 'The Last Bell', task: 'Ring the Forum Bell in the Sunken Forum', target: { x: 2650, y: 2960 }, kind: 'bell', bell: 'bell-forum', reward: 50,
    done: 'Pillar to pillar the note travels. Somewhere north, a lamp wakes.' },
  { title: 'Light the Whole Road', task: 'Ring every remaining road bell (9 in all)', target: { x: 4320, y: 680 }, kind: 'allbells', reward: 100,
    done: 'Nine bells, one lamp. The Saltroad glows from peak to flats. You did that.' },
];

export const CONTROLS = [
  ['W A S D / Arrows', 'Walk · steer the sail-cart and skiff'],
  ['Shift', 'Sprint (drains stamina)'],
  ['E', 'Talk · ring a bell · board or leave a vehicle'],
  ['M', 'Open the vale map'],
  ['Mouse wheel', 'Zoom the camera'],
  ['Click map / world', 'Drop a personal waypoint'],
  ['H', 'Help'], ['P / Esc', 'Pause'], ['Enter', 'Begin / confirm'],
];
