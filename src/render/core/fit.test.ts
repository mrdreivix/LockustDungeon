import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fitScene } from './fit';

const scene = { width: 800, height: 1000 };

describe('fitScene', () => {
  it('contain: shows the whole scene, centred', () => {
    assert.deepEqual(fitScene(scene, { width: 400, height: 800 }, 'contain'), {
      scale: 0.5,
      offsetX: 0,
      offsetY: 150,
    });
  });

  it('cover: fills the box and crops evenly by default', () => {
    assert.deepEqual(fitScene(scene, { width: 400, height: 400 }, 'cover'), {
      scale: 0.5,
      offsetX: 0,
      offsetY: -50,
    });
  });

  it('cover: the focus point decides which part stays visible', () => {
    const bottom = fitScene(scene, { width: 400, height: 400 }, 'cover', { x: 0.5, y: 1 });
    assert.equal(bottom.offsetY, -100);
    const top = fitScene(scene, { width: 400, height: 400 }, 'cover', { x: 0.5, y: 0 });
    assert.equal(top.offsetY, 0);
  });
});
