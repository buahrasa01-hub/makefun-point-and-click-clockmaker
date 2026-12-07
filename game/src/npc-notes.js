const CLOCKMAKER = 'Clockmaker (chime-note)';

const REMARKS = {
  drawerOpened: 'The bench drawer at last. I put the red oil where the lamplight could find it; I knew you would remember.',
  oilTaken: 'You found the red oil. I remember showing you how little a great clock needs when its teeth are dry.',
  clockOiled: 'You gave the great gears a drink. Hear that single honest chime? The brass key was waiting in the clock all along.',
  keyTaken: 'You took the little brass key from the plinth. Its teeth remember the loft hatch.',
  loftUnlocked: 'The loft hatch is open. I built those three keepers to follow the sky, not a guess.',
  chartRead: 'You found my chart. Sun first, then Moon, then Star; even a stubborn gear can learn the heavens.',
  gearsSolved: 'Sun, Moon, Star — just as the chart says. I remember that order from the night Wren first watched the telescope.',
  lensTaken: 'The lens is yours. I left the coil beside it because a distant truth is no use without a way to mend things.',
  telescopeSeen: 'You saw the broken rope through the lens. I remember the night I heard it snap, and did nothing quickly enough.',
  ropeTaken: 'You took the spare coil. The bell can be mended now; I remember leaving it by the telescope peg.',
  towerReached: 'You climbed to the roof. The bell is waiting, and the town below has waited longer than I should have asked.',
  ropeTied: 'You tied a new line to the bell. Good knot, Wren. I remember your mother teaching you that one.',
  mechanismWound: 'You wound the bell mechanism. One careful turn is enough; never force a clock to forgive you.',
  bellRung: 'There it is — the note I could not finish. You carried it farther than I ever could.',
};

export const recordClockmakerMemory = (world, event) => {
  if (!world.memory.includes(event)) world.memory.push(event);
};

export const clockmakerNoteFor = (world) => {
  const lastEvent = world.memory[world.memory.length - 1];
  if (lastEvent && REMARKS[lastEvent]) return { speaker: CLOCKMAKER, text: REMARKS[lastEvent] };
  if (!world.memory.length) {
    return { speaker: CLOCKMAKER, text: 'If you can hear this, the speaking tube still carries a voice. Start with the bench drawer; I left the oil where the lamplight rests.' };
  }
  return { speaker: CLOCKMAKER, text: `I remember ${world.memory.length} things you have set right. The last bell still has a note left in it.` };
};

export const currentObjective = (world) => {
  if (!world.drawerOpen) return 'Open the workbench drawer.';
  if (!world.oilTaken) return 'Take the oil can from the drawer.';
  if (!world.clockOiled) return 'Use the oil can on the great clock.';
  if (!world.brassKeyTaken) return 'Take the brass key dropped by the clock.';
  if (!world.loftUnlocked) return 'Use the brass key on the loft hatch.';
  if (!world.chartRead) return 'Read the star chart in the loft.';
  if (!world.gearsSolved) return `Turn the gears in order: Sun → Moon → Star (${world.gearProgress}/3).`;
  if (!world.lensTaken) return 'Take the lens from the open cabinet.';
  if (!world.windingKeyTaken) return 'Take the winding key beside the lens.';
  if (!world.telescopeSeen) return 'Fit the lens to the telescope and look through it.';
  if (!world.ropeTaken) return 'Take the hanging coil of rope.';
  if (!world.towerReached) return 'Climb the tower stairs.';
  if (!world.ropeTied) return 'Use the rope on the great bell.';
  if (!world.mechanismWound) return 'Use the winding key on the bell mechanism.';
  if (!world.bellRung) return 'Ring the great bell.';
  return 'The valley is listening.';
};

