"""Génération facultative des voix locales : pip install edge-tts, puis python tools/generate-voice.py.
Seuls les textes du jeu sont envoyés au service vocal ; aucune donnée de progression.
Le jeu lui-même ne dépend pas de Python ou d'un accès réseau.
"""
import asyncio
import json
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "media" / "audio"
LINES = json.loads((AUDIO / "voice-lines.json").read_text(encoding="utf-8"))
MOODS = {
    "instruction": ("-8%", "+2Hz"),
    "praise": ("+6%", "+8Hz"),
    "gentle": ("-12%", "+1Hz"),
    "wonder": ("-2%", "+6Hz"),
    "suspense": ("-14%", "-3Hz"),
}


async def main():
    semaphore = asyncio.Semaphore(3)
    manifest_path = AUDIO / "generated.json"
    generated = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    failures = []

    async def generate(line):
        async with semaphore:
            target = AUDIO / (line["key"] + ".mp3")
            if target.exists() and target.stat().st_size > 1000 and generated.get(line["key"]) == line["text"]:
                return
            rate, pitch = MOODS[line["mood"]]
            partial = target.with_suffix(".part")
            for attempt in range(2):
                try:
                    await asyncio.wait_for(edge_tts.Communicate(line["text"], "fr-FR-DeniseNeural", rate=rate, pitch=pitch).save(str(partial)), timeout=35)
                    if partial.stat().st_size < 1000:
                        raise ValueError("Audio vide")
                    partial.replace(target)
                    generated[line["key"]] = line["text"]
                    print("OK", line["key"], flush=True)
                    break
                except Exception as error:
                    if partial.exists():
                        partial.unlink()
                    if attempt == 1:
                        failures.append(line["key"])
                        print("FAILED", line["key"], type(error).__name__, flush=True)
                    else:
                        await asyncio.sleep(1)
            manifest_path.write_text(json.dumps(generated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    await asyncio.gather(*(generate(line) for line in LINES))
    # Chargement par script classique : fonctionne aussi en file://.
    (ROOT / "js" / "recorded-audio.js").write_text(
        "// Voix française de synthèse pré-générée : Denise (Microsoft Edge).\n"
        "window.GAME_CONFIG.audio.recordedManifest = " + json.dumps(generated, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"{len(generated)} fichiers disponibles, {len(failures)} echecs.", flush=True)
    if failures:
        raise SystemExit(1)


asyncio.run(main())
