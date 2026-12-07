// puzzles.js — "The Clockmaker's Last Bell": the puzzle state machine.
//
// Chain: open the drawer -> take the oil can -> oil the grandfather clock ->
// the clock chimes and drops the winding key -> take it -> ring the brass bell ->
// the ending screen. Verbs: Look / Use / Take. Every hotspot answers Look, and
// actions with an item selected are handled through Use.

import { ITEMS } from './inventory.js';

export const VERBS = ['look', 'use', 'take'];

export const createPuzzles = (world, dialogue, inventory, character, scene, audio) => {
  let busy = false;
  let hintTimer = 0;
  let line = null;

  const setBusy = (v) => { busy = v; };
  const isBusy = () => busy || dialogue.active || character.busy;

  const speaker = (s) => dialogue.say('Wren', s);
  const sayNow = (s, done) => dialogue.sayNow('Wren', s, done);

  const say = (s, done) => {
    dialogue.say('Wren', s, done);
  };

  const walkAnd = (hotId, cb) => {
    const sx = scene.standX(hotId);
    if (!character.isNear(hotId, scene)) {
      character.walkTo(sx);
    }
    let waitInt = null;
    const wait = () => {
      if (character.isNear(hotId, scene) && !character.moving) {
        window.clearInterval(waitInt);
        cb();
      }
    };
    waitInt = window.setInterval(wait, 50);
    wait();
  };

  const act = (hotId, type, dur, onEnd) => {
    const sx = scene.standX(hotId);
    const faceDir = sx > character.x ? 1 : -1;
    character.act(hotId, type, dur, () => {
      setBusy(false);
      if (onEnd) onEnd();
    }, faceDir);
  };

  const finishLine = (done) => {
    // wait for dialogue to drain, then run the callback
    const drain = window.setInterval(() => {
      if (!dialogue.active) {
        window.clearInterval(drain);
        if (done) done();
      }
    }, 60);
  };

  // ---- verb handlers -----------------------------------------------------

  const hotInfo = {
    drawer: {
      look: () => speaker('A workbench drawer, brass-handled. Dad always kept the oil where the light could find it.'),
      useOil: () => { deny('drawer', 'oil'); },
      useWinding: () => deny('drawer', 'windingKey'),
      useBrass: () => deny('drawer', 'brassKey'),
      takeClosed: () => {
        sayNow('The drawer is shut tight. I take the brass handle and give it a firm tug.', () => {
          world.drawerTarget = 1;
          audio.drawerOpen();
          audio.reveal();
        });
        say('It slides open with a groan of old wood — and there, glinting in the lamplight, is the red oil can.', null);
      },
      take: () => (world.drawerOpen ? hotInfo.drawer.takeOpen() : hotInfo.drawer.takeClosed()),
      takeOpen: () => {
        if (!world.oilTaken) {
          sayNow('That red oil can — just where the old clockmaker said. I\'ll take it.', () => {
            world.oilTaken = true;
            inventory.add('oilCan');
            audio.pickUp();
          });
        } else {
          speaker('Nothing else in here worth taking. Just dust and a worn-out spring.');
        }
      },
    },
    oilcan: {
      look: () => speaker('A little red oil can, dented and proud. The old clockmaker\'s hands kept it warm.'),
      useOil: () => deny('oilcan', 'oilCan'),
      useWinding: () => deny('oilcan', 'windingKey'),
      useBrass: () => deny('oilcan', 'brassKey'),
      take: () => {
        if (!world.oilTaken) {
          sayNow('The oil can. The clock won\'t speak without it.', () => {
            world.oilTaken = true;
            inventory.add('oilCan');
            audio.pickUp();
          });
        } else {
          speaker('Already in my satchel.');
        }
      },
    },
    window: {
      look: () => speaker('Dusk is gathering over the rooftops. Somewhere out there, a bell will answer ours.'),
      use: () => speaker('I press my palm to the cold glass. The town lights blink back at me, patient as stars.'),
      take: () => speaker('I\'m not about to haul the whole window off its frame.'),
    },
    grandfather: {
      look: () => speaker('The great clock. It stopped this afternoon at ten past five, and the whole workshop fell quiet with it.'),
      useOil: () => {
        if (!world.clockOiled) {
          sayNow('I\'ll open the little door and oil the great gears — gently, like I was taught.', () => {
            world.clockOiled = true;
            audio.oil();
            audio.gears();
            world.gearsSpin = 2;
          });
          say('The mechanism groans, then sighs, then begins to turn. Something inside is waking up.', () => {
            say('There — a soft tick. And now, a louder one. The clock is breathing again.', () => {
              say('It chimes! Three clear notes, like the old clockmaker tuning his throat.', () => {
                world.chimeT = 2.4;
                world.clockKeyReady = true;
                audio.chime();
              });
              say('...and look — a winding key has fallen onto the plinth. It must have been hidden in the works.', () => {});
            });
          });
        } else if (!world.clockKeyReady) {
          speaker('The clock is ticking again. It just needs a moment to find its voice.');
        } else {
          speaker('The clock keeps its steady tick. The winding key waits on the plinth.');
        }
      },
      useWinding: () => {
        if (world.clockKeyReady) {
          sayNow('I fit the winding key to the clock\'s little door and turn it twice, then tuck the key away.', () => {
            audio.tick(); audio.tick();
          });
        } else {
          deny('grandfather', 'windingKey');
        }
      },
      useBrass: () => deny('grandfather', 'brassKey'),
      take: () => {
        if (!world.clockKeyReady) {
          speaker('The works are sealed behind the case. A key would be somewhere inside, if the clock would only let it go.');
        } else {
          sayNow('I lift the winding key from the plinth. It\'s warm, as if the clock just let go of it.', () => {
            world.clockKeyTaken = true;
            inventory.add('windingKey');
            audio.pickUp();
          });
        }
      },
    },
    bell: {
      look: () => speaker('The brass bell, waiting on its bracket. The old clockmaker\'s bell. It hasn\'t rung in years.'),
      useWinding: () => {
        if (!world.clockKeyTaken) {
          speaker('The bell doesn\'t take a key. It takes a strong arm — and the right reason.');
        } else if (!world.bellRung) {
          sayNow('I take hold of the rope and ring the brass bell. Once. Twice. It shakes the dusk itself.', () => {
            world.bellT = 1.5;
            world.bellRung = true;
            audio.bell();
          });
          say('The sound rolls out over the rooftops like a wave of light.', () => {
            say('And from the far end of town, a second bell answers. Then a third. The whole valley is chiming now.', () => {
              say('Wren smiles: the old clock has a voice again.', () => {
                world.mode = 'ending';
                inventory.select(null);
              });
            });
          });
        } else {
          speaker('The bell still sings. Far off, the other bells answer it.');
        }
      },
      useOil: () => deny('bell', 'oilCan'),
      useBrass: () => deny('bell', 'brassKey'),
      take: () => speaker('It\'s bolted to its bracket — and I think the bell would miss its voice.'),
    },
  };

  // When the drawer is open, the oil can inside becomes a distinct hotspot
  const drawerOrOil = () => (world.drawerOpen ? 'oilcan' : 'drawer');

  const lookup = (hotId) => hotInfo[hotId];
  const deny = (hotId, itemId) => {
    const it = ITEMS[itemId]?.name ?? 'that';
    speaker(`The ${it} doesn't belong here. I should keep looking.`);
    audio.deny();
  };

  // ---- public API ---------------------------------------------------------

  return {
    isBusy,
    hint(dt) {
      hintTimer += dt;
      if (hintTimer > 1) hintTimer = 1;
      return hintTimer;
    },
    resetHint() { hintTimer = 0; },
    handleVerb(hotId, verb) {
      if (isBusy()) return;
      const id = hotId === 'drawer' ? drawerOrOil() : hotId;
      const h = lookup(id);
      if (!h) return;
      const walkId = (verb === 'take' && world.drawerOpen) ? 'drawer' : id;

      if (verb === 'use') {
        const itemId = inventory.selected;
        if (!itemId) {
          speaker('I need to choose something from my satchel first.');
          audio.deny();
          return;
        }
        const key = useKey(itemId);
        const fn = h[key];
        if (!fn) {
          speaker('I don\'t think that\'s the right tool for the job.');
          audio.deny();
          return;
        }
        setBusy(true);
        world.currentItem = itemId;
        const doUse = () => {
          act(id, 'use', 0.9, () => {
            world.currentItem = null;
            fn();
          });
        };
        walkAnd(walkId, doUse);
        return;
      }

      const fn = h[verb];
      if (!fn) {
        speaker('Hm, not much to do there right now.');
        return;
      }
      setBusy(true);
      const doAct = () => {
        act(id, verb, verb === 'take' ? 0.9 : 0.8, () => fn());
      };
      walkAnd(walkId, doAct);
    },

    // Direct item-on-hotspot resolution for the pointer "use" flow and hints.
    expected(hotId, itemId) {
      const id = hotId === 'drawer' ? drawerOrOil() : hotId;
      const h = lookup(id);
      const key = useKey(itemId);
      return !!h?.[key];
    },

    handleClick(x, y, verb) {
      const id = scene.hotspotAt(x, y);
      if (!id) return false;
      this.handleVerb(id, verb);
      return true;
    },

    giveHint() {
      if (isBusy()) { dialogue.say('Wren', 'One thing at a time — I\'m in the middle of something.'); return; }
      const clue = makeClue(world);
      if (clue === 'bell') {
        dialogue.say('Wren', 'The brass bell, of course! It only needs a strong arm and a good reason.');
      } else if (clue === 'oil') {
        dialogue.say('Wren', 'The clock\'s gears are bone dry. Something to oil them with... where did I see a red can?');
      } else if (clue === 'key') {
        dialogue.say('Wren', 'The clock chimes, and maybe it will give back what it took. A key, I think.');
      } else if (clue === 'drawer') {
        dialogue.say('Wren', 'The drawer under the bench — give its brass handle a firm tug.');
      } else {
        dialogue.say('Wren', 'A bell, a clock, and a locked drawer. The old clockmaker\'s last riddle.');
      }
      audio.boop();
    },

    update(dt) { /* timer state lives in the world */ },
  };
};

function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// item id -> handler suffix on hotspot objects (useOil, useWinding, useBrass)
const ITEM_USE_SUFFIX = { oilCan: 'Oil', windingKey: 'Winding', brassKey: 'Brass' };
function useKey(itemId) { return 'use' + (ITEM_USE_SUFFIX[itemId] ?? cap(itemId)); }

function makeClue(world) {
  if (world.clockKeyTaken && !world.bellRung) return 'bell';
  if (world.clockOiled && !world.clockKeyReady) return 'key';
  if (world.oilTaken && !world.clockOiled) return 'clock';
  if (world.drawerOpen && !world.oilTaken) return 'oil';
  if (!world.drawerOpen) return 'drawer';
  return 'clock';
}
