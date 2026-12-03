"""Génération des répliques avec des modèles Piper locaux (voir README)."""
import argparse
import json
from pathlib import Path

import numpy as np
from audio_render import VOICES, encode_mp3, shift_pitch, synthesize

MOODS = {
    "instruction": (1.04, 0),
    "praise": (0.95, 0.75),
    "gentle": (1.09, 0),
    "wonder": (1.00, 0.5),
    "suspense": (1.13, -0.5),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models", type=Path, required=True, help="Dossier contenant les modèles Piper ONNX et leurs fichiers JSON")
    models = parser.parse_args().models.resolve()
    root = Path(__file__).resolve().parent.parent
    audio = root / "media" / "audio"
    lines = json.loads((audio / "voice-lines.json").read_text(encoding="utf-8"))
    manifest_path = audio / "generated.json"
    generated = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    count = 0
    try:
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
