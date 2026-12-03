"""Synthèse locale et encodage MP3 des voix et chansons du jeu."""
from functools import lru_cache
import subprocess

import imageio_ffmpeg
import numpy as np
import parselmouth
from parselmouth.praat import call
from piper import PiperVoice, SynthesisConfig

# Modèle Piper, numéro de locuteur, durée relative et hauteur en demi-tons.
VOICES = {
    "narrateur": ("fr_FR-siwis-medium", 0, 1.00, 0),
    "flammeche": ("fr_FR-siwis-medium", 0, 0.99, 2),
    "chouette": ("fr_FR-upmc-medium", 0, 1.04, -1),
    "loutre": ("fr_FR-mls-medium", 3, 0.68, 1),
    "renard": ("fr_FR-upmc-medium", 1, 0.99, 0),
}


@lru_cache(maxsize=None)
def load_voice(models, name):
    return PiperVoice.load(models / (name + ".onnx"))


def synthesize(text, models, speaker, length):
    name, speaker_id, _, _ = VOICES[speaker]
    voice = load_voice(models, name)
    config = SynthesisConfig(speaker_id=speaker_id, length_scale=length, noise_scale=0.45, noise_w_scale=0.28)
    samples = [part.audio_float_array for part in voice.synthesize(text, config)]
    rate = voice.config.sample_rate
    pause = np.zeros(round(rate * 0.09), dtype=np.float32)
    return np.concatenate([piece for phrase in samples for piece in (phrase, pause)][:-1]), rate


def shift_pitch(samples, rate, semitones):
    if not semitones:
        return samples
    sound = parselmouth.Sound(samples, sampling_frequency=rate)
    manipulation = call(sound, "To Manipulation", 0.01, 70, 550)
    tier = call(manipulation, "Extract pitch tier")
    call(tier, "Multiply frequencies", sound.xmin, sound.xmax, 2 ** (semitones / 12))
    call([tier, manipulation], "Replace pitch tier")
    return call(manipulation, "Get resynthesis (overlap-add)").values[0]


def encode_mp3(samples, rate, path, *, normalize_song=False):
    channels = samples.shape[1] if samples.ndim == 2 else 1
    bitrate = "128k" if channels == 2 else "48k"
    filters = ["-af", "loudnorm=I=-18:TP=-2:LRA=8", "-ar", str(rate)] if normalize_song else []
    subprocess.run([
        imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
        "-f", "f32le", "-ar", str(rate), "-ac", str(channels), "-i", "pipe:0",
        *filters, "-codec:a", "libmp3lame", "-b:a", bitrate, "-f", "mp3", str(path),
    ], input=samples.astype("<f4").tobytes(), check=True)
