#!/usr/bin/env python3
"""
Genera audios neuronales catalanes (ca-ES-JoanaNeural y ca-ES-EnricNeural) para todo el curso
y actualiza public/audio/manifest.json.

Características:
- Caché incremental por hash SHA-1: si el MP3 ya existe, no lo regenera.
- Pistas lentas neuronales nativas (--rate=-40%) para fonética, pares mínimos, dictados,
  Módulo 0 y diálogos, para que al reproducir a <=50% suene cristalino y sin artefactos metálicos.
- Concurrencia paralela controlada con reintentos automáticos.
"""

import asyncio
import hashlib
import json
import os
import re
import sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "public" / "data"
AUDIO_DIR = ROOT / "public" / "audio"
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

VOICES = {
    "f": "ca-ES-JoanaNeural",
    "m": "ca-ES-EnricNeural",
}
SLOW_RATE = "-40%"
CONCURRENCY = 28


def norm_key(text: str) -> str:
    return re.sub(r"\s+", " ", str(text or "").strip())


def clip_filename(text: str, voice_code: str, slow: bool) -> str:
    key = norm_key(text)
    tag = f"{voice_code}:{'slow' if slow else 'norm'}:{key}"
    h = hashlib.sha1(tag.encode("utf-8")).hexdigest()[:12]
    subdir = "slow" if slow else voice_code
    return f"{subdir}/{h}.mp3"


def collect_clips():
    """Devuelve dict[text_key] -> set of (voice_code, slow_bool)"""
    clips: dict[str, set[tuple[str, bool]]] = {}

    def add(text: str, voice: str = "f", include_slow: bool = False):
        k = norm_key(text)
        if not k:
            return
        v = "m" if voice == "m" else "f"
        clips.setdefault(k, set()).add((v, False))
        if include_slow:
            clips[k].add((v, True))

    # Frase de prueba de Ajustes
    add(
        "Bon dia! Em podries posar un cafè amb llet i un croissant, si us plau?",
        "f",
        include_slow=True,
    )
    add(
        "Bon dia! Em podries posar un cafè amb llet i un croissant, si us plau?",
        "m",
        include_slow=True,
    )

    curr_path = DATA_DIR / "curriculum.json"
    if not curr_path.exists():
        print("ERROR: Falta curriculum.json", file=sys.stderr)
        sys.exit(1)

    curriculum = json.loads(curr_path.read_text("utf-8"))
    for lvl in curriculum.get("levels", []):
        is_m0 = lvl.get("id") == "M0"
        for meta in lvl.get("units", []):
            upath = ROOT / "public" / meta["file"]
            if not upath.exists():
                continue
            u = json.loads(upath.read_text("utf-8"))
            theory = u.get("theory", {})

            # Foco fonético -> siempre con pista lenta nativa
            pf = theory.get("phoneticFocus") or {}
            for ex in pf.get("examples", []):
                add(ex.get("speak") or ex.get("ca"), "f", include_slow=True)

            # Tablas
            for tbl in theory.get("tables", []):
                for row in tbl.get("rows", []):
                    if row.get("speak"):
                        add(row["speak"], "f", include_slow=is_m0)

            # Ejemplos contextuales
            for ex in theory.get("examples", []):
                add(ex.get("speak") or ex.get("ca"), "f", include_slow=is_m0)

            # Trampas
            for tr in theory.get("traps", []):
                add(tr.get("speak") or tr.get("correct"), "f", include_slow=False)

            # Vocabulario (término + ejemplo)
            for voc in theory.get("vocabulary", []):
                add(voc.get("speak") or voc.get("term"), "f", include_slow=is_m0)
                if voc.get("example"):
                    add(voc.get("speakExample") or voc["example"], "f", include_slow=False)

            # Lectura comprensible (párrafos con pista lenta + palabras del glosario)
            reading = u.get("reading") or {}
            for para in reading.get("paragraphs", []):
                add(para.get("speak") or para.get("ca"), "f", include_slow=True)
            for g in reading.get("glossary", []):
                add(g.get("word"), "f", include_slow=False)

            # Práctica
            practice = u.get("practice") or {}
            for mp in practice.get("minimal_pairs", []):
                for opt in mp.get("pair", []):
                    add(opt.get("speak") or opt.get("text"), "f", include_slow=True)

            for c in practice.get("cloze", []):
                for line in c.get("lines", []):
                    full_line = str(line.get("text", "")).replace("___", str(line.get("answer", "")))
                    v = line.get("gender", "f")
                    add(full_line, v, include_slow=False)

            for wt in practice.get("word_tiles", []):
                add(wt.get("speak") or wt.get("answer"), "f", include_slow=False)

            for es in practice.get("error_spotter", []):
                fixed = str(es.get("sentence", "")).replace(
                    str(es.get("wrongSegment", "")), str(es.get("correction", ""))
                )
                add(fixed, "f", include_slow=False)

            for tr in practice.get("transform", []):
                add(tr.get("speak") or tr.get("target"), "f", include_slow=False)

            # Dictado -> siempre pista lenta neuronal nativa!
            for d in practice.get("dictation", []):
                add(d.get("audioText"), "f", include_slow=True)

            for rt in practice.get("reverse_translation", []):
                ans = rt.get("speak") or (rt.get("accepted") or [""])[0]
                add(ans, "f", include_slow=False)

            # Diálogo a 2 voces (normal + lenta nativa para shadowing!)
            speaking = u.get("speaking") or {}
            for idx, turn in enumerate(speaking.get("dialogue", [])):
                v = turn.get("gender") if turn.get("gender") in ("f", "m") else ("f" if idx % 2 == 0 else "m")
                add(turn.get("text"), v, include_slow=True)

    # Referencia y exámenes
    ref_dir = DATA_DIR / "reference"
    verbs_p = ref_dir / "verbs.json"
    if verbs_p.exists():
        for v in json.loads(verbs_p.read_text("utf-8")).get("verbs", []):
            add(v.get("example"), "f", include_slow=False)

    pf_p = ref_dir / "pronoms-febles.json"
    if pf_p.exists():
        pfd = json.loads(pf_p.read_text("utf-8"))
        for layer in pfd.get("layers", []):
            for ex in layer.get("examples", []):
                add(ex.get("ca"), "f", include_slow=False)
        for cmb in pfd.get("combinations", []):
            add(cmb.get("ca"), "f", include_slow=False)

    fa_p = ref_dir / "falsos-amics.json"
    if fa_p.exists():
        for item in json.loads(fa_p.read_text("utf-8")).get("items", []):
            add(item.get("example"), "f", include_slow=False)

    ex_p = ref_dir / "exams.json"
    if ex_p.exists():
        for exam in json.loads(ex_p.read_text("utf-8")).get("exams", []):
            for q in exam.get("questions", []):
                if q.get("audioText"):
                    add(q["audioText"], "f", include_slow=True)

    return clips


async def synthesize_one(sem: asyncio.Semaphore, text: str, voice_code: str, slow: bool, rel_path: str):
    out_path = AUDIO_DIR / rel_path
    if out_path.exists() and out_path.stat().st_size > 200:
        return "cached"

    out_path.parent.mkdir(parents=True, exist_ok=True)
    voice_name = VOICES[voice_code]
    rate_arg = SLOW_RATE if slow else "+0%"

    async with sem:
        for attempt in range(4):
            try:
                comm = edge_tts.Communicate(text, voice=voice_name, rate=rate_arg)
                await comm.save(str(out_path))
                if out_path.exists() and out_path.stat().st_size > 200:
                    return "generated"
            except Exception as exc:
                if attempt == 3:
                    print(f"WARN: fallo TTS ({voice_code}, slow={slow}) '{text[:40]}': {exc}", file=sys.stderr)
                    return "failed"
                await asyncio.sleep(0.8 * (attempt + 1))
    return "failed"


async def main():
    clips = collect_clips()
    tasks_meta = []
    manifest: dict[str, dict[str, str]] = {}

    for text, variants in clips.items():
        entry = {}
        for voice_code, slow in sorted(variants):
            rel = clip_filename(text, voice_code, slow)
            slot = f"slow_{voice_code}" if slow else voice_code
            entry[slot] = rel
            tasks_meta.append((text, voice_code, slow, rel))
        manifest[text] = entry

    total = len(tasks_meta)
    print(f"Total frases únicas: {len(clips)} · Total archivos MP3 (incl. lentos/2 voces): {total}")

    sem = asyncio.Semaphore(CONCURRENCY)
    done = 0
    generated = 0
    cached = 0
    failed = 0

    async def worker(meta):
        nonlocal done, generated, cached, failed
        text, voice_code, slow, rel = meta
        res = await synthesize_one(sem, text, voice_code, slow, rel)
        done += 1
        if res == "generated":
            generated += 1
        elif res == "cached":
            cached += 1
        else:
            failed += 1
        if done % 100 == 0 or done == total:
            print(f"Progreso: {done}/{total} (nuevos: {generated}, caché: {cached}, fallos: {failed})", flush=True)

    await asyncio.gather(*(worker(m) for m in tasks_meta))

    # Filtrar del manifest solo archivos que existen realmente en disco
    clean_manifest = {}
    for text, entry in manifest.items():
        valid_entry = {k: rel for k, rel in entry.items() if (AUDIO_DIR / rel).exists()}
        if valid_entry:
            clean_manifest[text] = valid_entry

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(clean_manifest, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"Manifest escrito: {len(clean_manifest)} entradas en {MANIFEST_PATH}")
    if failed > 0:
        print(f"ATENCION: {failed} clips fallaron (re-ejecuta el script para reintentar solo los faltantes).")


if __name__ == "__main__":
    asyncio.run(main())
