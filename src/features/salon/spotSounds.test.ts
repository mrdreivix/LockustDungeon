import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { SalonSpot } from '../../render/scenes/salonSpots';
import { SALON_SOUNDS } from '../sound/salonSoundSheet';
import type { SpriteCut } from '../sound/soundSprite';
import { pointAt, spotShow, tapSpot } from './spotFocus';
import { SOUNDING_SPOTS, spotPan, spotSoundPlan, type SalonSituation } from './spotSounds';

const evening: SalonSituation = { daylight: 0, activity: 'resting' };
const noon: SalonSituation = { daylight: 1, activity: 'resting' };
const studying: SalonSituation = { daylight: 0, activity: 'studying' };

describe('what the salon sounds like', () => {
  it('gives a sound to every thing with a show (the fire and the mouse have their own)', () => {
    for (const spot of SOUNDING_SPOTS) {
      assert.ok(spotSoundPlan(spot, evening), `${spot} is silent`);
    }
    assert.equal(spotSoundPlan('fire', evening), null);
    assert.equal(spotSoundPlan('armchair', evening), null);
  });

  it('only plays sounds that are on the sound sheet, never right away', () => {
    for (const situation of [evening, noon]) {
      for (const spot of SOUNDING_SPOTS) {
        const plan = spotSoundPlan(spot, situation)!;
        const names = [
          ...plan.sounds,
          ...plan.later,
          ...(plan.after ? [plan.after] : []),
          ...(plan.loop ? [plan.loop.sound] : []),
        ];
        assert.ok(names.length > 0, spot);
        for (const name of names) assert.ok(name in SALON_SOUNDS, `${spot}: ${name}`);
        if (plan.sounds.length > 0) {
          assert.ok(plan.delay >= 0.05, `${spot} would sound under a pointer just passing by`);
        }
        if (plan.loop) {
          const cut: SpriteCut = SALON_SOUNDS[plan.loop.sound];
          assert.equal(cut.loop, true, `${spot}: ${plan.loop.sound} is not made to loop`);
          assert.ok(plan.loop.delay >= 0.05, spot);
        }
      }
    }
  });

  it('loops the string lights and the fireflies, and switches the lamp on and off', () => {
    assert.equal(spotSoundPlan('garland', evening)?.loop?.sound, 'garland');
    assert.equal(spotSoundPlan('lantern', evening)?.loop?.sound, 'lantern');
    assert.deepEqual(spotSoundPlan('deskLamp', evening)?.sounds, ['lampOn']);
    assert.equal(spotSoundPlan('deskLamp', evening)?.after, 'lampOff');
  });

  it('ticks like a clock: quick ticks as the hands whirl, then tik-tak with the pendulum', () => {
    const clock = spotSoundPlan('clock', evening)!;
    assert.deepEqual(clock.sounds, ['clockWhirl']);
    assert.equal(clock.loop?.sound, 'clockTicks');
    assert.deepEqual(clock.loop?.sync, { phase: 0.5 }); // the pendulum's ends: 0.5 s, 1.5 s…
    assert.ok((clock.loop?.delay ?? 0) >= 1.4); // after the whirl
    assert.equal(SALON_SOUNDS.clockTicks.duration, 2); // tik, and tak a second later
  });

  it('rustles the plant\'s leaves', () => {
    assert.deepEqual(spotSoundPlan('plant', evening)?.sounds, ['leaves1', 'leaves2']);
  });

  it('hears shooting stars at night and birds by day', () => {
    assert.deepEqual(spotSoundPlan('window', evening)?.sounds, ['star1', 'star2']);
    assert.deepEqual(spotSoundPlan('window', noon)?.sounds, ['birds1', 'birds2']);
  });

  it('keeps quiet what does not move while Pufek studies', () => {
    assert.equal(spotSoundPlan('deskLamp', studying), null); // the lamp is on already
    assert.equal(spotSoundPlan('pufek', studying), null); // he only looks up
    assert.ok(spotSoundPlan('clock', studying));
  });

  it('sounds from where things stand', () => {
    const pan = (spot: SalonSpot) => spotPan(spot);
    assert.ok(pan('lantern') < -0.4);
    assert.ok(pan('plant') > 0.4);
    assert.ok(Math.abs(pan('pufek')) < 0.1);
  });
});

describe('spotShow', () => {
  it('starts when pointed at, lasts while pointed, and starts over with a tap', () => {
    const pointed = pointAt([], 'trophy', 5);
    assert.deepEqual(spotShow(pointed, 'trophy', 6), { since: 5, until: Infinity });
    assert.equal(spotShow(pointAt(pointed, null, 7), 'trophy', 7.1), null);
    const tapped = tapSpot([], 'trophy', 10);
    const show = spotShow(tapped, 'trophy', 10.5);
    assert.equal(show?.since, 10);
    assert.ok(show && show.until > 12 && Number.isFinite(show.until));
  });
});
