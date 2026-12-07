import { clockmakerNoteFor, currentObjective, recordClockmakerMemory } from './npc-notes.js';

export const VERBS = ['look', 'use', 'take'];

const ITEM_NAMES = {
  oilCan: 'oil can', brassKey: 'brass key', lens: 'telescope lens', rope: 'coil of rope', windingKey: 'winding key',
};

const REFUSALS = {
  oilCan: 'That oil can would only make a mess here; it belongs on the dry clock gears.',
  brassKey: 'The brass key only fits the loft hatch. It will not persuade this mechanism.',
  lens: 'The lens can reveal distant things, but it cannot turn or tie anything here.',
  rope: 'A rope in the wrong place is just a very long mistake.',
  windingKey: 'The winding key is shaped for the bell mechanism, not this particular piece of trouble.',
};

export const createStoryPuzzles = (world, dialogue, inventory, character, scenes, audio) => {
  let busy = false;
  const isBusy = () => busy || dialogue.active || character.busy;
  const line = (text, speaker = 'Wren', done = null) => dialogue.sayNow(speaker, text, done);
  const after = (text, speaker = 'Wren', done = null) => dialogue.say(speaker, text, done);
  const remember = (event) => recordClockmakerMemory(world, event);
  const speakNote = () => {
    const note = clockmakerNoteFor(world);
    line(note.text, note.speaker);
  };

  const actAt = (hotspotId, verb, action) => {
    busy = true;
    const destination = scenes.standX(hotspotId);
    const beginAction = () => {
      character.act(hotspotId, verb, verb === 'take' ? .8 : .72, () => {
        busy = false;
        action();
      }, destination >= character.x ? 1 : -1);
    };
    if (character.isNear(hotspotId, scenes)) {
      beginAction();
      return;
    }
    character.walkTo(destination);
    const wait = window.setInterval(() => {
      if (character.isNear(hotspotId, scenes) && !character.moving) {
        window.clearInterval(wait);
        beginAction();
      }
    }, 40);
  };

  const enterScene = (sceneId, text) => {
    scenes.switchTo(sceneId);
    world.sceneId = sceneId;
    world.currentItem = null;
    inventory.select(null);
    character.walkTo(sceneId === 'tower' ? 1055 : 1084);
    line(text);
  };

  const deny = (itemId) => {
    line(REFUSALS[itemId] || `The ${ITEM_NAMES[itemId] || 'item'} is not quite the right tool for that.`);
    audio.deny();
  };

  const collect = (hotspotId, itemId, field, text, event = null) => {
    if (world[field]) { line(`I already put the ${ITEM_NAMES[itemId]} safely in my satchel.`); return; }
    actAt(hotspotId, 'take', () => {
      world[field] = true;
      inventory.add(itemId);
      world.currentItem = null;
      if (event) remember(event);
      audio.pickUp();
      line(text);
    });
  };

  const turnGear = (hotspotId) => {
    if (!world.chartRead) { line('These marks are a riddle. I should read the star chart before touching the gears.'); audio.deny(); return; }
    const sequence = ['gearSun', 'gearMoon', 'gearStar'];
    const expected = sequence[world.gearProgress];
    if (hotspotId !== expected) {
      const next = ['Sun', 'Moon', 'Star'][world.gearProgress];
      world.gearProgress = 0;
      audio.sequenceWrong();
      line(`Clunk! The ${hotspotId.slice(4).toLowerCase()} gear refuses. The chart says ${next} comes next; start again.`);
      return;
    }
    actAt(hotspotId, 'use', () => {
      world.gearProgress += 1;
      audio.sequenceStep(world.gearProgress);
      if (world.gearProgress < 3) {
        line(`${['Sun', 'Moon', 'Star'][world.gearProgress - 1]} turns with a bright click. Now the ${['Sun', 'Moon', 'Star'][world.gearProgress]}.`);
        return;
      }
      world.gearsSolved = true;
      world.cabinetOpen = true;
      remember('gearsSolved');
      audio.gears(); audio.secret();
      line('Sun, Moon, Star. The loft gears lock into the constellation and the telescope cabinet swings open.');
      after('Clockmaker (chime-note): “Just as the chart says. I remember how carefully you watched the stars.”');
    });
  };

  const ringBell = () => {
    if (!world.ropeTied) { line('The bell has no rope. I need the spare coil from the loft.'); return; }
    if (!world.mechanismWound) { line('The rope is ready, but the bell works are asleep. Wind the mechanism beside it.'); return; }
    if (world.bellRung) { line('The bell’s last note is still traveling over the rooftops. The town has answered.'); return; }
    actAt('greatBell', 'use', () => {
      world.bellRung = true; world.bellT = 3;
      remember('bellRung'); audio.bell();
      line('Wren pulls the new rope. The great bell answers with one deep, golden note that fills the night.');
      after('Clockmaker (chime-note): “There it is. You carried my unfinished song farther than I could.”');
      after('Across the valley, a second bell answers, then a third. Windows kindle one by one as the whole town wakes to the melody.');
      after('Wren smiles beneath the moon. The old clockmaker’s last bell has found its voice again.', 'Wren', () => {
        world.mode = 'ending'; inventory.select(null);
      });
    });
  };

  const lookAt = (hotspotId) => {
    const descriptions = {
      drawer: 'A brass-handled workbench drawer. A little red glint shows through the seam.',
      oilcan: 'A red oil can, just full enough for a stubborn clock.',
      grandfather: world.clockOiled ? 'The great clock ticks again. Its single chime left a brass key on the plinth.' : 'The great clock stopped at ten past five. Dust has gathered between its dry brass teeth.',
      clockKey: 'A brass key rests on the plinth, freshly dropped from the clockworks.',
      loftHatch: world.loftUnlocked ? 'The loft hatch is unlocked; a narrow ladder climbs into the rafters.' : 'A heavy loft hatch with a small, ancient keyhole.',
      window: 'Dusk drifts beyond the round window. Rooftops rise toward a dark bell tower.',
      bell: 'A little workshop bell, too small to carry the note the town needs.',
      starChart: world.chartRead ? 'The chart says SUN → MOON → STAR.' : 'A star chart pinned under a brass compass, its marks arranged in a clear line.',
      gearSun: 'A broad-toothed gear stamped with a sunburst.', gearMoon: 'A crescent-marked gear turns with a sleepy scrape.', gearStar: 'A many-pointed star is engraved on the largest gear.',
      telescope: world.telescopeSeen ? 'The lens reveals the broken rope high above the town.' : 'A long brass telescope points at the distant ridge and bell tower.',
      ropeCoil: 'A spare coil of pale rope hangs from a roof peg, looped twice and ready to travel.',
      cabinet: world.cabinetOpen ? 'Inside are a blue lens and a square-ended winding key.' : 'A cabinet with a star-shaped latch, held shut by the loft gears.',
      lensItem: 'A blue glass lens rests on velvet.', windingItem: 'A square-ended winding key rests beside the lens.',
      workshopHatch: 'A narrow ladder descends to the workshop.', towerStairs: 'A steep stair climbs toward the bell tower.',
      greatBell: 'The great brass bell hangs beneath the moon, its clapper waiting for a pull.',
      bellRope: world.ropeTied ? 'The new rope is tied to the clapper with a neat knot.' : 'The clapper is bare; its rope snapped clean through.',
      windMechanism: world.mechanismWound ? 'The bell mechanism is wound and humming.' : 'A square winding socket waits beside the bell.',
      parapet: 'Beyond the parapet, rooftops descend toward warm windows.', townBelow: 'A quiet town, scattered with golden windows, waits for the bell.',
      speakingTube: 'A brass speaking tube carries the clockmaker’s recorded chime-notes.',
    };
    line(descriptions[hotspotId] || 'Lamplight catches on the old brass; there is nothing to take.');
  };

  const handleVerb = (hotspotId, verb) => {
    if (isBusy()) return;
    const item = inventory.selected;
    if (hotspotId === 'speakingTube') { speakNote(); return; }
    if (verb === 'look' && hotspotId === 'starChart') {
      if (!world.chartRead) {
        world.chartRead = true; remember('chartRead'); audio.ding();
        line('The star chart reads SUN → MOON → STAR. “Click them in that order,” Wren whispers.');
        after('Clockmaker (chime-note): “Sun first, Moon second, Star last. I remember drawing that tiny sun in the margin.”');
      } else lookAt(hotspotId);
      return;
    }
    if (hotspotId.startsWith('gear')) {
      if (item) { deny(item); return; }
      if (verb === 'take') { line('The gears are fixed to the loft frame. The chart asks me to turn them in order.'); return; }
      turnGear(hotspotId); return;
    }
    if (hotspotId === 'drawer' && verb === 'take') {
      if (world.drawerOpen) { line(world.oilTaken ? 'Only dust and an unambitious spring remain in the drawer.' : 'The drawer is open. The red oil can waits inside.'); return; }
      actAt('drawer', 'take', () => {
        world.drawerOpen = 1; world.drawerTarget = 1; remember('drawerOpened'); audio.drawerOpen(); audio.reveal();
        line('The drawer groans open. A little red oil can glows in the lamplight.');
        after('Clockmaker (chime-note): “At last. I left the oil where the lamplight could find it.”');
      }); return;
    }
    if (hotspotId === 'oilcan' && verb === 'take') {
      if (!world.drawerOpen) { line('The oil can is still hidden behind the shut drawer front.'); return; }
      collect(hotspotId, 'oilCan', 'oilTaken', 'Wren lifts the red oil can. “One drop for every tired tooth.”', 'oilTaken'); return;
    }
    if (hotspotId === 'grandfather' && verb === 'use') {
      if (item !== 'oilCan') { if (item) deny(item); else line('The gears are dry. Select the red oil can and use it here.'); return; }
      if (!world.oilTaken) { line('I need to take the oil can from the workbench drawer first.'); return; }
      if (world.clockOiled) { line('The clock is ticking smoothly now; it has already given its single chime.'); return; }
      actAt(hotspotId, 'use', () => {
        world.clockOiled = true; world.clockKeyReady = true; world.gearsSpin = 2; world.chimeT = 2.7; remember('clockOiled');
        audio.oil(); audio.gears(); audio.clockStrike();
        line('A careful drop on each dry tooth. The clock catches, turns, and gives one clear chime. A brass key tumbles onto the plinth.');
        after('Clockmaker (chime-note): “You gave the gears a drink. Take the key they kept, then find the hatch above.”');
      }); return;
    }
    if (hotspotId === 'clockKey' && verb === 'take') {
      if (!world.clockKeyReady) { line('There is no key on the plinth yet; the clock has not chimed.'); return; }
      collect(hotspotId, 'brassKey', 'brassKeyTaken', 'The little brass key is warm from the clockworks. It fits the loft hatch.', 'keyTaken'); return;
    }
    if (hotspotId === 'loftHatch') {
      if (verb === 'use' && item === 'brassKey' && !world.loftUnlocked) {
        actAt(hotspotId, 'use', () => {
          world.loftUnlocked = true; remember('loftUnlocked'); audio.secret();
          line('The brass key turns. The hatch releases with a puff of dust and a ladder drops from the rafters.');
          after('Clockmaker (chime-note): “Up there, follow the chart before the gears.”');
          scenes.switchTo('loft');
          world.sceneId = 'loft';
          world.currentItem = null;
          inventory.select(null);
          character.walkTo(1084);
          after('Wren climbs into the gear loft, where giant wheels turn beneath the round moon window.');
        }); return;
      }
      if (world.loftUnlocked) { enterScene('loft', 'Wren climbs the familiar ladder into the gear loft.'); return; }
      if (item) deny(item); else line('The hatch is locked. I need the brass key the great clock dropped.');
      return;
    }
    if (hotspotId === 'cabinet' && verb === 'take') {
      line(world.cabinetOpen ? 'The cabinet is open. A blue lens and a square-ended winding key rest on the velvet shelf.' : 'The gear sequence holds the cabinet shut.'); return;
    }
    if (hotspotId === 'lensItem' && verb === 'take') {
      if (!world.cabinetOpen) { line('The cabinet is still locked.'); return; }
      collect(hotspotId, 'lens', 'lensTaken', 'The blue lens catches the moon and throws a bright star across Wren’s sleeve.', 'lensTaken'); return;
    }
    if (hotspotId === 'windingItem' && verb === 'take') {
      if (!world.cabinetOpen) { line('The cabinet is still locked.'); return; }
      collect(hotspotId, 'windingKey', 'windingKeyTaken', 'Wren takes the square-ended winding key. “This must wake the bell mechanism.”'); return;
    }
    if (hotspotId === 'telescope' && verb === 'use') {
      if (item !== 'lens') { if (item) deny(item); else line('The telescope is missing its blue lens. Select the lens and use it here.'); return; }
      if (world.lensFitted) { line('The lens is already seated in its brass ring.'); return; }
      actAt(hotspotId, 'use', () => { world.lensFitted = true; audio.reveal(); line('The blue lens clicks into place. The distant tower snaps into silver focus.'); }); return;
    }
    if (hotspotId === 'telescope' && verb === 'look') {
      if (!world.lensFitted) { line('Without its lens, the telescope turns every star into a pale smudge.'); return; }
      world.telescopeSeen = true; remember('telescopeSeen'); audio.secret();
      line('Through the glass, Wren sees the great bell above the town. Its rope is snapped; the clapper hangs silent.');
      after('Clockmaker (chime-note): “The spare coil is hanging beside you. I should have mended it myself.”'); return;
    }
    if (hotspotId === 'ropeCoil' && verb === 'take') {
      if (!world.telescopeSeen) { line('I should look through the telescope first and see what needs mending.'); return; }
      collect(hotspotId, 'rope', 'ropeTaken', 'Wren takes the coil. “This can give the bell its voice back.”', 'ropeTaken'); return;
    }
    if (hotspotId === 'towerStairs' && world.sceneId === 'loft') {
      if (!world.ropeTaken || !world.telescopeSeen || !world.windingKeyTaken) {
        line('I should take the spare rope and the winding key, then climb into the night.'); return;
      }
      world.towerReached = true; remember('towerReached');
      enterScene('tower', 'Wren climbs onto the bell-tower roof. The brass bell hangs between the moon and the sleeping town.'); return;
    }
    if ((hotspotId === 'towerStairs' && world.sceneId === 'tower') || (hotspotId === 'workshopHatch' && world.sceneId === 'loft')) {
      enterScene('loft', 'Wren returns to the gear loft, where the telescope keeps watch.'); return;
    }
    if ((hotspotId === 'greatBell' || hotspotId === 'bellRope') && verb === 'use') {
      if (item === 'rope') {
        if (!world.ropeTaken) { line('The spare coil is still hanging in the gear loft.'); return; }
        if (world.ropeTied) { line('The new line is already tied to the clapper.'); return; }
        actAt('greatBell', 'use', () => {
          world.ropeTied = true; remember('ropeTied'); audio.creak();
          line('Wren ties the new rope to the clapper and tests the knot. It holds.');
          after('Clockmaker (chime-note): “Your mother’s knot. I remember her hands were steadier than mine.”');
        }); return;
      }
      if (item) { deny(item); return; }
      ringBell(); return;
    }
    if (hotspotId === 'windMechanism' && verb === 'use') {
      if (item !== 'windingKey') { if (item) deny(item); else line('The square socket needs the winding key from the telescope cabinet.'); return; }
      if (world.mechanismWound) { line('The bell mechanism is already wound. The key can rest now.'); return; }
      actAt(hotspotId, 'use', () => {
        world.mechanismWound = true; remember('mechanismWound'); audio.wind(); audio.gears();
        line('The winding key turns once. Brass wheels engage behind the panel and the bell begins to hum.');
        after('Clockmaker (chime-note): “One turn, never more. Now let the bell answer.”');
      }); return;
    }
    if (verb === 'look') { lookAt(hotspotId); return; }
    if (verb === 'take') { line('That belongs to the room. I should leave it where the old clockmaker placed it.'); return; }
    if (verb === 'use' && item) { deny(item); return; }
    if (verb === 'use') { line('Choose an item from the satchel before using it.'); return; }
    line('The lamplight catches an old edge. There is nothing else to do here.');
  };

  const giveHint = () => {
    const hint = `Hint: ${currentObjective(world)}`;
    if (dialogue.active || character.busy) dialogue.say('Wren', hint);
    else line(hint);
    audio.boop();
  };

  return { get isBusy() { return isBusy(); }, handleVerb, giveHint };
};
