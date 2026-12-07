import { createWorkshopScene } from './scene-workshop.js';
import { createLoftScene } from './scene-loft.js';
import { createTowerScene } from './scene-tower.js';

const SCENES = {
  workshop: createWorkshopScene,
  loft: createLoftScene,
  tower: createTowerScene,
};

export const createScenes = () => {
  const scenes = Object.fromEntries(Object.entries(SCENES).map(([id, create]) => [id, create()]));
  let world = {};
  let activeId = 'workshop';

  return {
    get current() { return activeId; },
    setWorld(value) {
      world = value;
      activeId = SCENES[value.sceneId] ? value.sceneId : 'workshop';
      for (const scene of Object.values(scenes)) scene.setWorld(value);
    },
    switchTo(id) {
      if (!SCENES[id]) return false;
      activeId = id;
      world.sceneId = id;
      scenes[id].setWorld(world);
      scenes[id].setHover(null);
      return true;
    },
    update(dt, value, mouse) {
      world = value;
      scenes[activeId].update(dt, value, mouse);
    },
    render(ctx, value) { scenes[activeId].render(ctx, value); },
    hotspotAt(x, y) { return scenes[activeId].hotspotAt(x, y); },
    standX(id) { return scenes[activeId].standX(id); },
    setHover(id, label = null) { scenes[activeId].setHover(id, label); },
  };
};
