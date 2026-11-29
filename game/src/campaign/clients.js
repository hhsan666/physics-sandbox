// The people of Driftmark Skyport who hire the guild. Each client has a look (drawn by
// render/portraits.js), a voice and lines for every beat of a contract.

export const CLIENTS = {
  brine: {
    id: 'brine', name: 'Captain Odessa Brine', title: 'Sky-ferry captain', species: 'heron',
    coat: '#24476b', accent: '#f2f2ea',
    lines: {
      intro: 'My ferry tram hauls salt to the east dock. The old span fell into the clouds. Build me a new one!',
      build: 'Triangles, apprentice. Squares fold like wet paper.',
      start: 'Easy now... ten tons of nerve and two crates of salt.',
      crisis: "She's buckling! Do something, quick!",
      win: 'Smooth as a tailwind. The harbour owes you a drink.',
      lose: 'Into the clouds again... I can still hear the gulls laughing.',
    },
  },
  kettle: {
    id: 'kettle', name: 'Granny Kettle Sootworth', title: 'Tea merchant', species: 'tortoise',
    coat: '#7b3a55', accent: '#f6d38a',
    lines: {
      intro: 'Three crates of Gale-Leaf tea, dear, across Teacup Gap. Mind the old pillar in the middle.',
      build: 'Lean on the pillar, dear. It has held up the gap for nine hundred years.',
      start: 'Gently! That tea is older than you.',
      crisis: 'Oh my stars, the crates are sliding!',
      win: 'Not a leaf spilled. Have a biscuit, you earned it.',
      lose: 'Well. The cloud-fish will be drinking tea tonight.',
    },
  },
  hobb: {
    id: 'hobb', name: 'Mayor Hobb Tumble', title: 'Mayor of Gullpoint', species: 'badger',
    coat: '#3f5a2e', accent: '#d9b44a',
    lines: {
      intro: 'Gullpoint needs its lamp back up high, nine metres, and the gale will not wait for us.',
      build: 'Wide feet, narrow top. Every tower in my town that lasted looked like a triangle.',
      start: 'Here comes the gust... hold, hold!',
      crisis: 'It is leaning! The lamp is leaning!',
      win: 'The ships can see us again! A statue, I say. Of you. Small one.',
      lose: 'Ah. Well. Candles it is, then.',
    },
  },
  quill: {
    id: 'quill', name: 'Professor Quill Featherby', title: 'Weather scholar', species: 'owl',
    coat: '#6b4f8a', accent: '#e8c05a',
    lines: {
      intro: 'My weather probe must reach Far Shelf, twenty-eight metres east. Wings, thrusters, balloons: your choice!',
      build: 'Lift beats weight, and thrust beats drag. Mostly.',
      start: 'Ignition! Write down everything!',
      crisis: 'We are losing altitude! Fascinating! Terrible!',
      win: 'A perfect landing! Well, a landing. Data is data!',
      lose: 'Inconclusive. Let us call it a very fast descent experiment.',
    },
  },
  fennick: {
    id: 'fennick', name: 'Pip & Pell Fennick', title: 'Rail engineers', species: 'fennec',
    coat: '#b8662e', accent: '#ffd24a',
    lines: {
      intro: 'The Ironhorn engine weighs as much as a whale. Eighteen metres of nothing. Good luck!',
      build: 'Iron deck, steel ribs, and rope to the spires. That is what Gran built.',
      start: 'Full steam! Hold your ears!',
      crisis: 'The deck is groaning, Pell! It is groaning!',
      win: 'Ha! She crossed! Pell owes me a week of chores.',
      lose: 'That was LOUD. Again! Again!',
    },
  },
  ashby: {
    id: 'ashby', name: 'Forewoman Basalt Ashby', title: 'Quarry boss', species: 'salamander',
    coat: '#7a2e1f', accent: '#ffb347',
    lines: {
      intro: 'Cinder Reach does not wait for anyone. Bring down what is old, raise what is new, and mind my cottage.',
      build: 'Old timber fails at its feet. Hit the legs on the side you want it to fall.',
      start: 'Fire in the hole! Everybody back!',
      crisis: 'It is going the wrong way! Do something!',
      win: 'Ha! Flat as a griddle, and the cottage untouched. You can work here.',
      lose: 'Still standing. The old mill laughs at us again.',
    },
  },
  tolly: {
    id: 'tolly', name: 'Tolly Brassbell', title: 'Keeper of the Ember Bell', species: 'mole',
    coat: '#3d3352', accent: '#e8b04a',
    lines: {
      intro: 'The Ember Bell warns the whole reach when the vents wake. It must hang high and ring true.',
      build: 'Bells swing, apprentice. A tower that cannot sway a little will crack a lot.',
      start: 'Here comes the gale off the vents...',
      crisis: 'The bell is swinging wide! Too wide!',
      win: 'DONG! Every miner in the reach heard that. Thank you.',
      lose: 'That was a very loud bell to drop.',
    },
  },
  ada: {
    id: 'ada', name: 'Guildmaster Ada Ironwhistle', title: 'Guild head', species: 'hare',
    coat: '#2c3e50', accent: '#e67e22',
    lines: {
      intro: 'The free yard is yours. Every part, no budget. Break things and learn why.',
      build: 'Green is calm, yellow is working, red is about to go.',
      start: 'Let us see what holds.',
      crisis: 'Red members! Brace it or let it fall!',
      win: 'Good engineering is a quiet bridge.',
      lose: 'Every snap teaches something. Look at the graph.',
    },
  },
};

export function clientOf(contract) {
  return CLIENTS[contract.client] ?? CLIENTS.ada;
}

/** What the client says on this contract: its own lines where the contract has them. */
export function linesOf(contract) {
  return { ...clientOf(contract).lines, ...(contract.lines ?? {}) };
}
