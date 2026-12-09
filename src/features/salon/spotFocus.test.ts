import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  REACTION_IN,
  REACTION_OUT,
  salonSpotAt,
  lookedAtSpot,
  spotReaction,
} from '../../render/scenes/salonSpots';
import { pointAt, spotActiveUntil, TAP_SECONDS, tapSpot } from './spotFocus';

describe('salonSpotAt', () => {
  it('finds the things painted in the salon', () => {
    assert.equal(salonSpotAt([128, 570]), 'fire');
    assert.equal(salonSpotAt([697, 412]), 'deskLamp');
    assert.equal(salonSpotAt([387, 146]), 'clock');
    assert.equal(salonSpotAt([600, 200]), 'window');
    assert.equal(salonSpotAt([418, 530]), 'pufek');
    assert.equal(salonSpotAt([104, 760]), 'lantern');
  });

  it('prefers the small thing in front of a big one', () => {
    assert.equal(salonSpotAt([535, 380]), 'sprout'); // the pot stands in the window
    assert.equal(salonSpotAt([111, 257]), 'portrait'); // it hangs in front of the map
  });

  it('finds nothing on a bare wall or floor', () => {
    assert.equal(salonSpotAt([470, 330]), null);
    assert.equal(salonSpotAt([20, 940]), null);
  });
});

describe('pointing with the mouse', () => {
  it('makes the pointed thing react, building up and dying away', () => {
    let focuses = pointAt([], 'fire', 10);
    assert.equal(spotReaction(focuses, 'fire', 10).level, 0);
    assert.equal(spotReaction(focuses, 'fire', 10 + REACTION_IN).level, 1);
    assert.equal(spotReaction(focuses, 'fire', 15).age, 5);

    focuses = pointAt(focuses, null, 20);
    const fading = spotReaction(focuses, 'fire', 20 + REACTION_OUT / 2).level;
    assert.ok(fading > 0 && fading < 1);
    assert.equal(spotReaction(focuses, 'fire', 20 + REACTION_OUT).level, 0);
  });

  it('moves from one thing to the next', () => {
    let focuses = pointAt([], 'fire', 0);
    focuses = pointAt(focuses, 'clock', 5);
    assert.equal(spotReaction(focuses, 'clock', 6).level, 1);
    assert.equal(spotReaction(focuses, 'fire', 6).level, 0);
    assert.equal(lookedAtSpot(focuses, 6)?.spot, 'clock');
  });

  it('keeps one moment while the pointer stays on the same thing', () => {
    const once = pointAt([], 'window', 0);
    assert.equal(pointAt(once, 'window', 3).length, 1);
    assert.equal(spotReaction(pointAt(once, 'window', 3), 'window', 4).age, 4);
  });

  it('forgets moments that have died away', () => {
    let focuses = pointAt([], 'fire', 0);
    focuses = pointAt(focuses, null, 1);
    focuses = pointAt(focuses, 'clock', 1 + REACTION_OUT + 1);
    assert.deepEqual(
      focuses.map((focus) => focus.spot),
      ['clock'],
    );
  });
});

describe('what Pufek looks at', () => {
  it('follows the latest tap, even while an earlier thing still reacts', () => {
    let focuses = tapSpot([], 'fire', 0);
    focuses = tapSpot(focuses, 'window', 0.6);
    assert.equal(spotReaction(focuses, 'fire', 1).level, 1);
    assert.equal(lookedAtSpot(focuses, 1)?.spot, 'window');
  });

  it('looks at nothing once everything has died away', () => {
    const focuses = tapSpot([], 'fire', 0);
    assert.equal(lookedAtSpot(focuses, TAP_SECONDS + REACTION_OUT), null);
  });
});

describe('tapping', () => {
  it('plays the show for a while on a touch screen', () => {
    const focuses = tapSpot([], 'trophy', 0);
    assert.equal(spotReaction(focuses, 'trophy', 1).level, 1);
    assert.equal(spotReaction(focuses, 'trophy', TAP_SECONDS + REACTION_OUT).level, 0);
  });

  it('starts the show over without dimming it', () => {
    let focuses = tapSpot([], 'clock', 0);
    focuses = tapSpot(focuses, 'clock', 2);
    const reaction = spotReaction(focuses, 'clock', 2.1);
    assert.equal(reaction.level, 1);
    assert.ok(Math.abs(reaction.age - 0.1) < 1e-9);
  });

  it('keeps going while the mouse stays on the clicked thing', () => {
    let focuses = pointAt([], 'garland', 0);
    focuses = tapSpot(focuses, 'garland', 1);
    assert.equal(spotReaction(focuses, 'garland', 1 + TAP_SECONDS + REACTION_OUT).level, 1);
    focuses = pointAt(focuses, null, 10);
    assert.equal(spotReaction(focuses, 'garland', 10 + REACTION_OUT).level, 0);
  });
});

describe('spotActiveUntil', () => {
  it('lasts while the spot is pointed at, and for a tap until its show ends', () => {
    const pointed = pointAt([], 'fire', 10);
    assert.equal(spotActiveUntil(pointed, 'fire', 11), Infinity);
    assert.equal(spotActiveUntil(pointed, 'clock', 11), null);
    const left = pointAt(pointed, null, 12);
    assert.equal(spotActiveUntil(left, 'fire', 12.1), null);
    const tapped = tapSpot([], 'fire', 20);
    assert.equal(spotActiveUntil(tapped, 'fire', 21), 20 + TAP_SECONDS);
    assert.equal(spotActiveUntil(tapped, 'fire', 20 + TAP_SECONDS + 0.1), null);
  });
});
