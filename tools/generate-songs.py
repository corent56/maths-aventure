"""Comptines originales de Maths Aventure. Rendu local avec Piper, Praat et FFmpeg."""
import argparse
import json
from pathlib import Path

import numpy as np
import parselmouth
from parselmouth.praat import call

from audio_render import VOICES, encode_mp3, synthesize

RATE = 44100
ROOT = Path(__file__).resolve().parent.parent
CHORDS = {
    "C": (48, (60, 64, 67)), "F": (41, (60, 65, 69)), "G": (43, (59, 62, 67)),
    "Am": (45, (60, 64, 69)), "D": (50, (62, 66, 69)), "Em": (40, (59, 64, 67)),
}
NUMBERS = "zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize".split()
NUMBERS += ["dix-sept", "dix-huit", "dix-neuf", "vingt"]

# Une mesure par ligne, une note MIDI et une durée (en temps) par mot.
HANDS = ("Pour faire dix, tape dans tes mains !", [64, 64, 67, 67, 69, 67, 64], [.5, .5, .75, .5, .5, .5, .75])
TEN = ("Deux nombres ensemble et dix à la fin !", [65, 65, 69, 69, 67, 65, 64, 65], [.5, .5, .75, .25, .5, .25, .25, 1])
RIVER = ("Deux par deux, on suit le courant !", [59, 59, 62, 62, 64, 62, 59], [.5, .5, .75, .5, .5, .25, 1])
SING = ("Saute avec moi, on compte en chantant !", [60, 60, 64, 64, 67, 64, 62], [.5, .5, .75, .5, .5, .25, 1])


def pairs_to_ten():
    melodies = [[60, 64, 67], [62, 62, 67], [60, 64, 67], [65, 65, 69], [64, 64, 69], [62, 62, 67]]
    for left, notes in enumerate(melodies):
        right = 10 - left
        yield (f"{NUMBERS[left].capitalize()} plus {NUMBERS[right]}, ça fait dix.",
               notes + [69, 67, notes[-1]], [.75, .5, .75, .5, .5, 1], f"{left} + {right} = 10")


def table_of_two():
    melodies = [[55, 59, 62, 59, 67], [57, 57, 62, 62, 66], [55, 59, 62, 59, 67],
                [60, 60, 64, 64, 67], [59, 59, 64, 64, 67]]
    for n in range(1, 11):
        yield (f"Deux fois {NUMBERS[n]} font {NUMBERS[2 * n]}.",
               melodies[(n - 1) % len(melodies)], [.5, .5, .75, .5, 1.75], f"2 × {n} = {2 * n}")


SONGS = [
    dict(id="ronde-du-dix", title="La ronde du dix", topic="Les compléments à 10", level="CP", singer="flammeche",
         bpm=110, chords="C C F C G C F Am G F G C F C".split(),
         lyrics=[HANDS, TEN, *pairs_to_ten(),
                 ("Inverse les nombres, ça marche aussi !", [65, 65, 69, 69, 67, 65], [.75, .5, .75, .5, .5, 1]),
                 ("Neuf plus un, ça fait dix !", [62, 62, 67, 69, 67, 67], [.75, .5, .75, .5, .5, 1], "9 + 1 = 10"),
                 HANDS, TEN]),
    dict(id="riviere-des-deux", title="La rivière des deux", topic="La table de 2", level="CE2", singer="loutre",
         bpm=106, chords="G G C G D G C Em D G C Em D G C G G".split(),
         lyrics=[RIVER, SING, *table_of_two(),
                 ("Deux, quatre, six, huit, dix.", [55, 59, 62, 64, 67], [.5, .5, .75, .75, 1.5], "2 · 4 · 6 · 8 · 10"),
                 ("Douze, quatorze, seize, dix-huit, vingt !", [60, 64, 67, 64, 60], [.5, .75, .75, 1, 1], "12 · 14 · 16 · 18 · 20"),
                 RIVER]),
]


def frequency(note):
    return 440 * 2 ** ((note - 69) / 12)


def timeline(duration):
    return np.arange(round(duration * RATE)) / RATE


def fade(samples, rate, edge):
    size = min(round(rate * edge), len(samples) // 2)
    if size:
        ramp = np.linspace(0, 1, size)
        samples[:size] *= ramp
        samples[-size:] *= ramp[::-1]
    return samples


def note_samples(word, models, singer, midi, duration, cache):
    if word not in cache:
        length = VOICES[singer][2]
        # Le s de « plus » se prononce dans une addition.
        spoken = "pluss" if word == "plus" else word
        samples, rate = synthesize(spoken, models, singer, length)
        active = np.flatnonzero(np.abs(samples) > 0.018)
        margin = round(rate * 0.016)
        samples = samples[max(0, active[0] - margin):active[-1] + margin + 1]
        cache[word] = samples, rate
    samples, rate = cache[word]
    sound = parselmouth.Sound(samples, sampling_frequency=rate)
    manipulation = call(sound, "To Manipulation", 0.008, 75, 550)
    pitch = call("Create PitchTier", "note", 0, sound.xmax)
    time = call("Create DurationTier", "rythme", 0, sound.xmax)
    call(time, "Add point", sound.xmax / 2, duration / sound.duration)
    for source_time in np.linspace(0, sound.xmax, 24):
        sung_time = source_time / sound.duration * duration
        # Attaque légèrement glissée, puis vibrato sur les notes tenues.
        semitones = -0.28 * np.exp(-sung_time / 0.04)
        semitones += 0.18 * np.sin(sung_time * 2 * np.pi * 5.2) * np.clip((sung_time - .17) / .16, 0, 1)
        call(pitch, "Add point", source_time, frequency(midi + semitones))
    call([pitch, manipulation], "Replace pitch tier")
    call([time, manipulation], "Replace duration tier")
    rendered = call(manipulation, "Get resynthesis (overlap-add)").values[0]
    rendered = rendered[:round(duration * rate)]
    output = np.interp(timeline(duration), np.arange(len(rendered)) / rate, rendered, right=0)
    peak = np.max(np.abs(output))
    return fade(output * (0.8 / max(0.15, peak)), RATE, 0.012)


def add(mix, samples, position, volume, pan=0):
    start = round(position * RATE)
    end = min(start + len(samples), len(mix))
    angle = (pan + 1) * np.pi / 4
    mix[start:end] += samples[:end - start, None] * volume * np.array([np.cos(angle), np.sin(angle)])


def pluck(note, duration, decay, bell=False):
    t = timeline(duration)
    phase = 2 * np.pi * frequency(note) * t
    upper = np.sin(phase * (3.99 if bell else 2)) * np.exp(-12 * t)
    body = np.sin(phase) + 0.26 * np.sin(phase * 2) * np.exp(-6 * t)
    return fade((body + 0.24 * upper) * np.exp(-decay * t) / 1.5, RATE, 0.009)


def accompaniment(mix, chords, beat, river):
    rng = np.random.default_rng(42)
    for bar, chord in enumerate(chords):
        start = bar * 4 * beat
        root, notes = CHORDS[chord]
        last = bar == len(chords) - 1
        for i, note in enumerate(notes):
            add(mix, pluck(note, min(beat * 1.4, .9), 4, river), start + .045 * i, .085, (i - 1) * .45)
            if not last:
                add(mix, pluck(note + (12 if i == 2 else 0), beat, 6, river),
                    start + (1.5 + .5 * i) * beat, .067, (i - 1) * .58)
        add(mix, pluck(root - 12, 1.2 * beat, 4), start, .20, -.10)
        if last:
            continue
        add(mix, pluck(root - 5, beat, 5), start + 2 * beat, .14, -.10)
        for at in (0, 2):
            t = timeline(.2)
            kick = np.sin(2 * np.pi * (55 * t + 2.4 * (1 - np.exp(-32 * t)))) * np.exp(-24 * t)
            add(mix, fade(kick, RATE, .006), start + at * beat, .105)
        for at in (1, 3):
            clap = np.diff(rng.uniform(-1, 1, round(.085 * RATE) + 1)) * np.exp(-timeline(.085) * 58)
            add(mix, fade(clap, RATE, .004), start + at * beat, .032, .33)
        for at in (.5, 1.5, 2.5, 3.5):
            shaker = rng.uniform(-1, 1, round(.055 * RATE)) * np.exp(-timeline(.055) * 48)
            add(mix, fade(shaker, RATE, .004), start + at * beat, .03, -.55)


def render(song, models, target):
    beat = 60 / song["bpm"]
    chords = song["chords"]
    if len(chords) != len(song["lyrics"]) + 2:
        raise ValueError(f"Accords incomplets : {song['title']}")
    mix = np.zeros((round((len(chords) * 4 * beat + .2) * RATE), 2))
    accompaniment(mix, chords, beat, river=song["id"] == "riviere-des-deux")
    for i, midi in enumerate(song["lyrics"][0][1][:4]):
        add(mix, pluck(midi + 12, .5, 7, True), (.5 + .75 * i) * beat, .12, .30)
    cache, cues = {}, []
    for bar, (line, notes, lengths, *equation) in enumerate(song["lyrics"], start=1):
        if sum(lengths) != 4:
            raise ValueError(f"Durée incorrecte : {line}")
        words = line.rstrip("!.? ").split()
        start = (4 * bar + .035) * beat
        cues.append([round(start, 3), line, *equation])
        for word, note, length in zip(words, notes, lengths, strict=True):
            duration = beat * length
            sung = note_samples(word, models, song["singer"], note, duration * .98, cache)
            add(mix, sung, start, .74)
            add(mix, sung, start + .072, .065, -.62)
            add(mix, sung, start + .111, .052, .62)
            start += duration
    mix = np.tanh(mix * 1.32)
    mix *= .87 / np.max(np.abs(mix))
    encode_mp3(mix, RATE, target / (song["id"] + ".mp3"), normalize_song=True)
    print(f"{song['title']} : {len(mix) / RATE:.1f} s")
    return {key: song[key] for key in ("id", "title", "topic", "level", "singer")} | {"cues": cues}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", type=Path, required=True, help="Dossier contenant les modèles Piper ONNX et leurs fichiers JSON")
    models = parser.parse_args().models.resolve()
    target = ROOT / "media" / "chansons"
    target.mkdir(exist_ok=True)
    catalog = [render(song, models, target) for song in SONGS]
    (ROOT / "js" / "song-data.js").write_text(
        "// Chansons et paroles synchronisées. Généré par tools/generate-songs.py.\n"
        "window.MATH_SONGS = " + json.dumps(catalog, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8", newline="\n",
    )


if __name__ == "__main__":
    main()
