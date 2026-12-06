"""Génération des répliques Piper et des voix des méga défis (voir README)."""
import argparse
import asyncio
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory

MOODS = {
    "instruction": (1.04, 0),
    "praise": (0.95, 0.75),
    "gentle": (1.09, 0),
    "wonder": (1.00, 0.5),
    "suspense": (1.13, -0.5),
}


def render_piper(lines, models, audio, generated):
    import numpy as np
    from audio_render import VOICES, encode_mp3, shift_pitch, synthesize

    count = 0
    for line in lines:
        key, text = line["key"], line["text"]
        target = audio / (key + ".mp3")
        speaker = line.get("speaker", "narrateur")
        model, speaker_id, duration, transpose = VOICES[speaker]
        length, pitch = MOODS[line["mood"]]
        length, pitch = round(length * duration, 3), pitch + transpose
        entry = dict(text=text, speaker=speaker, model=model, speakerId=speaker_id, length=length, pitch=pitch)
        usable = target.exists() and target.stat().st_size > 1000
        legacy = speaker == "narrateur" and generated.get(key) == text
        if usable and (legacy or generated.get(key) == entry):
            continue
        samples, rate = synthesize(text, models, speaker, length)
        samples = shift_pitch(samples, rate, pitch)
        peak = np.max(np.abs(samples))
        if peak < 0.01:
            raise ValueError(f"Audio vide : {key}")
        partial = target.with_suffix(".part")
        try:
            encode_mp3(samples * (0.84 / peak), rate, partial)
            partial.replace(target)
        finally:
            partial.unlink(missing_ok=True)
        generated[key] = entry
        count += 1
        print("OK", key, flush=True)
    return count


UNITS = {
    "km": "kilomètres", "cm": "centimètres", "m": "mètres", "kg": "kilogrammes", "g": "grammes",
    "mL": "millilitres", "cL": "centilitres", "L": "litres", "h": "heures", "min": "minutes", "s": "secondes",
}


def pronounce(text):
    text = re.sub(r"(?<=\d)\s*(km|cm|kg|mL|cL|min|m|g|L|h|s)\b", lambda m: " " + UNITS[m[1]], text)
    return text.replace("+", " plus ").replace("=", " égale ")


async def render_mega(lines, audio, generated):
    import edge_tts
    import imageio_ffmpeg

    encoder = imageio_ffmpeg.get_ffmpeg_exe()
    slots = asyncio.Semaphore(4)
    created, errors = [], []

    async def render(line, directory):
        key = line["key"]
        target = audio / (key + ".mp3")
        entry = {field: line[field] for field in ("text", "speaker", "engine", "voice", "rate", "pitch")}
        speech = pronounce(entry["text"])
        if speech != entry["text"]:
            entry["pronunciation"] = speech
        if generated.get(key) == entry and target.exists() and target.stat().st_size > 1000:
            return

        raw = directory / target.name
        partial = target.with_suffix(".part")
        async with slots:
            for attempt in range(3):
                try:
                    voice = edge_tts.Communicate(speech, entry["voice"], rate=f"{entry['rate']:+d}%", pitch=f"{entry['pitch']:+d}Hz")
                    await asyncio.wait_for(voice.save(str(raw)), timeout=30)
                    await asyncio.to_thread(subprocess.run, [
                        encoder, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", str(raw),
                        "-af", "loudnorm=I=-18:TP=-2:LRA=7", "-ar", "24000",
                        "-c:a", "libmp3lame", "-b:a", "48k", "-f", "mp3", str(partial)
                    ], check=True, stderr=subprocess.PIPE)
                    if partial.stat().st_size <= 1000:
                        raise ValueError("Audio vide")
                    partial.replace(target)
                    generated[key] = entry
                    created.append(key)
                    if len(created) % 16 == 0:
                        print(f"{len(created)} répliques des méga défis créées.", flush=True)
                    return
                except Exception as error:
                    if attempt == 2:
                        errors.append(key)
                        print("Échec", key, type(error).__name__, flush=True)
                    else:
                        await asyncio.sleep(2 ** attempt)
                finally:
                    partial.unlink(missing_ok=True)

    with TemporaryDirectory(prefix="maths-aventure-voix-") as working:
        await asyncio.gather(*(render(line, Path(working)) for line in lines))
    if errors:
        raise SystemExit(f"{len(errors)} réplique(s) à réessayer.")
    return len(created)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--models", type=Path, help="Dossier contenant les modèles Piper ONNX et leurs fichiers JSON")
    source.add_argument("--mega-edge", action="store_true", help="Préparer les leçons et présentations fixes avec Microsoft Edge")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    audio = root / "media" / "audio"
    lines = json.loads((audio / "voice-lines.json").read_text(encoding="utf-8"))
    manifest_path = audio / "generated.json"
    generated = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    try:
        if args.mega_edge:
            mega = [line for line in lines if line.get("engine") == "edge"]
            if not mega or any(not re.fullmatch(r"mega_(lesson|animal|habitat)_[a-z0-9_-]+", line["key"]) for line in mega):
                parser.error("Réexporte le catalogue des méga défis avec tools/export-voice.cjs.")
            count = asyncio.run(render_mega(mega, audio, generated))
        else:
            count = render_piper([line for line in lines if not line.get("engine")], args.models.resolve(), audio, generated)
    finally:
        # Le jeu charge le même catalogue en script classique, y compris en file://.
        manifest_path.write_text(json.dumps(generated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
        index = {
            key: dict(text=entry["text"], speaker=entry["speaker"]) if isinstance(entry, dict) else entry
            for key, entry in generated.items()
        }
        (root / "js" / "recorded-audio.js").write_text(
            "// Voix françaises pré-générées. Généré par tools/generate-voice.py.\n"
            "window.GAME_CONFIG.audio.recordedManifest = " + json.dumps(index, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8", newline="\n",
        )
    print(f"{count} fichiers créés, {len(generated)} fichiers disponibles.")


if __name__ == "__main__":
    main()
