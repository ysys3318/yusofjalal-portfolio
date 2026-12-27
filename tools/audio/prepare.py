"""Optional mastering tools. Inputs and audition files stay outside the site. See docs/AUDIO.md."""
import argparse
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal

RATE = 32000
rng = np.random.default_rng(7)

def read(file, start, length, channels):
    data = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', file,
                                    '-t', str(length), '-ar', str(RATE), '-ac', str(channels),
                                    '-f', 'f32le', '-'])
    return np.frombuffer(data, '<f4').reshape((-1, channels)).astype(float)


def band(samples, low, high):
    sos = signal.butter(3, [low, high], 'bandpass', fs=RATE, output='sos')
    return signal.sosfilt(sos, samples, axis=0)


def db(level):
    return 10 ** (level / 20)


def write(file, samples):
    channels = 1 if samples.ndim == 1 else samples.shape[1]
    encoded = ['-id3v2_version', '0', '-b:a', '80k' if channels == 2 else '48k']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE),
                    '-ac', str(channels), '-i', '-', '-map_metadata', '-1', *encoded, file],
                   input=samples.astype('<f4').tobytes(), check=True)


def touch(length, strikes, modes, cloth=0):
    """A few short impacts excite damped, inharmonic resonances of the object."""
    t = np.arange(round(RATE * length)) / RATE
    y = np.zeros_like(t)
    for time, strength, scale in strikes:
        s = np.maximum(0, t - time)
        body = sum(a * np.sin(2 * np.pi * f * scale * s) * np.exp(-s / decay)
                   for f, a, decay in modes)
        grain = rng.normal(0, .66, len(t)) * np.exp(-s / .004)
        y += strength * (body + grain) * (1 - np.exp(-s / .00035))
    if cloth:
        weave = band(rng.normal(size=len(t)), 950, 4300)
        y += cloth * weave * np.sin(np.pi * t / length)**2 * (1 + .28 * np.sin(512 * t))
    return y


def effects(flaps):
    # Three catches of one row. The second, lower impression is the case.
    row = read(flaps, .212, .55, 1)[:, 0]
    row = signal.resample(row, int(len(row) * .82))
    row = row + .32 * np.pad(signal.resample(row, round(len(row)*1.09)), (421, 0))[:len(row)]
    row = np.tanh(12 * row)
    latch = [(526, .37, .006), (1022, .41, .004), (1570, .31, .006), (2900, .22, .005)]
    switch = touch(.105, [(.002, .51, 1.16), (.033, 1, .94), (.043, .24, 1.12)], latch)
    stamp = touch(.15, [(.003, 1, .86), (.036, .46, 1.18)],
                  [(283, 1, .016), (632, .52, .014), (1051, .26, .009)])
    # Small, stepped edges like the pixels on the place cards.
    stamp = .72 * stamp + .28 * np.repeat(np.round(stamp[::4]*10)/10, 4)
    medal = touch(.327, [(.008, .16, .81), (.071, .12, .89), (.138, 1, 1), (.171, .25, 1.012)],
                  [(628, .32, .016), (1781, .52, .031), (2580, .31, .022), (3630, .3, .021)], .094)
    for name, x, cutoff in [('board', row, 5400), ('window', switch, 4600),
                            ('place', stamp, 3400), ('medal', medal, 4900)]:
        x = band(x, 135, cutoff)
        x[:76] *= np.linspace(0, 1, 76)
        x[-540:] *= np.linspace(1, 0, 540)
        yield name, x * db(-9) / np.abs(x).max()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--flaps', type=Path, help='Original private split-flap take, for effects only')
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if args.flaps:
        for name, sound in effects(args.flaps):
            write(args.output / f'{name}.mp3', sound)
    # A softer, shorter impression of the same physical switch.
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', args.output / 'window.mp3',
                    '-af', 'atrim=start=0.030:end=0.085,asetpts=PTS-STARTPTS,lowpass=f=2400,afade=t=out:st=0.028:d=0.024',
                    '-id3v2_version', '0', '-b:a', '48k', args.output / 'button.mp3'], check=True)
