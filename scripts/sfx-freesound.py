"""The seven Freesound sounds (all CC0, docs/REUSE.md) into the game's loops and hits, public/audio/sfx/*.ogg.

    python scripts/sfx-freesound.py

Reads the HQ previews from docs/arte/geracao/geradas/sons-freesound/ (outside git; the owner approved the download,
13/12). Loops: a stretch whose end crossfades into its start, so it repeats without a seam. Hits: the silence
before trimmed, a fade at the end. Each to about -18 dBFS RMS, mono 44.1 kHz Vorbis. Needs ffmpeg and numpy.
"""
from pathlib import Path
import subprocess
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs' / 'arte' / 'geracao' / 'geradas' / 'sons-freesound'
SR = 44100
def load(f):
    raw = subprocess.run(['ffmpeg','-v','error','-i',str(SRC / f),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout
    return np.frombuffer(raw, np.float32).copy()
def save(x, out):
    x = x / (np.max(np.abs(x)) + 1e-9) * 0.5           # peak -6 dB, then loudnorm-lite below
    rms = np.sqrt(np.mean(x**2)) + 1e-9
    x = x * min(0.12 / rms, 0.89 / np.max(np.abs(x)))   # ~-18 dBFS RMS, no clipping
    p = subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libvorbis','-q:a','4',out],input=x.astype(np.float32).tobytes(),check=True)
def loop(x, start, length, fade=0.4):
    a = int(start*SR); n = int(length*SR); f = int(fade*SR)
    seg = x[a:a+n+f].copy()
    head, tail = seg[:f], seg[n:n+f]
    ramp = np.linspace(0,1,f)
    body = seg[:n].copy()
    body[:f] = head*ramp + tail*(1-ramp)               # the end crossfades into the start: seamless
    return body
def hit(x, length, fade=0.15):
    s = np.argmax(np.abs(x) > 0.02*np.max(np.abs(x)))   # trim the silence before it
    x = x[max(0,s-int(0.005*SR)):][:int(length*SR)].copy()
    f = int(fade*SR); x[-f:] *= np.linspace(1,0,f)
    return x
out = ROOT / 'apps' / 'spike' / 'public' / 'audio' / 'sfx'
save(loop(load('vento-560554.mp3'), 1.0, 10.0), f'{out}/wind.ogg')
save(loop(load('barra-383713.mp3'), 4.0, 8.0), f'{out}/spray.ogg')
save(loop(load('estatica-38693.mp3'), 5.0, 10.0), f'{out}/static.ogg')
save(loop(load('buzina-17468.mp3'), 0.3, 1.0, 0.15), f'{out}/horn.ogg')
save(hit(load('batida-237375.mp3'), 3.5, 0.6), f'{out}/crash.ogg')
save(hit(load('toque-504626.mp3'), 1.2, 0.3), f'{out}/thud.ogg')
save(hit(load('clique-256116.mp3'), 0.1, 0.02), f'{out}/click.ogg')
print('ok')
