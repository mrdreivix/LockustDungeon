"""The guardians' fight sounds, from the player's files in docs/golem/dzwieki/.

* src/assets/sounds/guardian-sounds.wav — the six short sounds one after another (a sound sheet),
  each with its silence trimmed to a short tail: the spark's hit, a critical hit, the elixir's
  bubbling, ice breaking (Mróz and a broken shield), the lantern's light unleashed, and victory.
  44.1 kHz stereo; the places of the sounds are printed for guardianSoundSheet.ts.
* src/assets/sounds/dungeon-loop.wav — the dungeon's hum and drips, an 8 s loop. It has nothing
  above 8 kHz worth keeping, so it is resampled to 22.05 kHz in the frequency domain: that treats
  it as periodic, so the loop stays seamless (and half the size).

Run from the repository root: python3 art/v35/guardian_sounds.py (numpy).
"""
import wave

import numpy as np

SRC = 'docs/golem/dzwieki/'
OUT = 'src/assets/sounds/'
SHEET = [
    ('spark', '01_iskra_uderzenie.wav'),
    ('crit', '02_trafienie_krytyczne.wav'),
    ('elixir', '03_eliksir_bulgotanie.wav'),
    ('ice', '04_mroz_zlamanie_tarczy.wav'),
    ('lantern', '05_moc_latarni_ultimate.wav'),
    ('victory', '06_zwyciestwo_skrzynia.wav'),
]
LOOP = '07_tlo_lochu_petla.wav'
RATE = 44100
GAP = 0.06
TAIL = 0.06
FADE = 0.03
QUIET = 10 ** (-50 / 20)


def read(path):
    with wave.open(path) as w:
        assert w.getsampwidth() == 2 and w.getnchannels() == 2, path
        rate = w.getframerate()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    return data.reshape(-1, 2).astype(np.float32) / 32768, rate


def write(path, samples, rate):
    data = np.clip(np.round(samples * 32767), -32768, 32767).astype(np.int16)
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(data.tobytes())


def trimmed(samples, rate):
    """Without the silence after the sound (a short tail kept), faded out at the very end."""
    loud = np.nonzero(np.abs(samples).max(1) > QUIET)[0]
    end = min(len(samples), loud[-1] + int(TAIL * rate) if len(loud) else len(samples))
    out = samples[:end].copy()
    fade = min(len(out), int(FADE * rate))
    out[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)[:, None]
    return out


def main():
    parts, cuts, at = [], {}, 0
    gap = np.zeros((int(GAP * RATE), 2), np.float32)
    for name, file in SHEET:
        samples, rate = read(SRC + file)
        assert rate == RATE, file
        sound = trimmed(samples, rate)
        cuts[name] = (round(at / RATE, 5), round(len(sound) / RATE, 5))
        parts += [sound, gap]
        at += len(sound) + len(gap)
    write(OUT + 'guardian-sounds.wav', np.concatenate(parts), RATE)
    for name, (start, duration) in cuts.items():
        print(f'  {name}: {{ start: {start}, duration: {duration} }},')

    loop, rate = read(SRC + LOOP)
    half = len(loop) // 2
    spectrum = np.fft.rfft(loop, axis=0)[: half // 2 + 1]
    resampled = np.fft.irfft(spectrum, n=half, axis=0) * (half / len(loop))
    write(OUT + 'dungeon-loop.wav', resampled.astype(np.float32), rate // 2)
    jump = np.abs(resampled[0] - resampled[-1]).max()
    step = np.abs(np.diff(resampled, axis=0)).mean()
    print(f'dungeon loop: {half / (rate // 2):.2f} s at {rate // 2} Hz, seam jump {jump:.4f} (a usual step {step:.4f})')


if __name__ == '__main__':
    main()
