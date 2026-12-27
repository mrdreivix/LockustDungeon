"""The sounds of digging through things in the dungeons' rooms, in one sheet.

From the player's sounds in docs/komnaty/sklad/: piasek.wav (piasek_delikatny_3, sand trickling
down with every puff of dust) and drewno.wav (skrzynka_klik_2, a knock on wood, for wooden
things: crates, barrels, planks), as they are, one after another with a short silence between.
Writes src/assets/sounds/dig-sounds.wav and prints where each sound lies (for digSounds.ts).

Run from the repository root: python3 art/v43/dig_sounds.py (numpy).
"""
import wave

import numpy as np

SRC = 'docs/komnaty/sklad/'
OUT = 'src/assets/sounds/dig-sounds.wav'
SOUNDS = [('sand', 'piasek.wav'), ('wood', 'drewno.wav')]
RATE = 44100
GAP_S = 0.05


def read(path):
    with wave.open(path) as w:
        assert w.getframerate() == RATE and w.getsampwidth() == 2 and w.getnchannels() == 1, path
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)


def main():
    parts = []
    at = 0
    for name, file in SOUNDS:
        samples = read(SRC + file)
        print(f'{name}: {{ start: {at / RATE:.3f}, duration: {len(samples) / RATE:.3f} }}')
        parts += [samples, np.zeros(round(GAP_S * RATE), dtype=np.int16)]
        at += len(samples) + round(GAP_S * RATE)
    with wave.open(OUT, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(np.concatenate(parts[:-1]).tobytes())


if __name__ == '__main__':
    main()
