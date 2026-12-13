# SCHEMA.md — Contrato de Datos del Curso (M0 · A1 · A2 · B1)

## Índice general (`public/data/curriculum.json`)
Lista `levels[]` (`M0`, `A1`, `A2`, `B1`), cada uno con `id`, `code`, `title`, `cpnlLabel`, `description`, `status` y `units[]` (`id`, `number`, `title`, `subtitle`, `file`, `estimatedMinutes`).

## Unidad (`public/data/<nivel>/uXX-<slug>.json`)
- `id`, `level`, `cpnlEquivalence`, `unitNumber`, `title`, `subtitle`, `estimatedMinutes`, `objective`
- `theory`:
  - `summary`: regla clave contrastiva ES→CA (2-4 líneas)
  - `phoneticFocus`: `{ title, rule, examples: [{ ca, pron, es, note, speak }] }`
  - `tables[]`: `{ id, title, headers[], rows: [{ cells[], pron?, es?, speak }] }`
  - `examples[]`: 8-12 ejemplos ricos en contexto `{ ca, es, pron, context, note, speak }`
  - `traps[]`: 4-6 trampas ES→CA `{ wrong, correct, explanation, speak }`
  - `vocabulary[]`: 12-16 ítems `{ term, pron, translation, pos, example, exampleEs, speak, speakExample }`
- `reading`:
  - `title`, `context`, `paragraphs: [{ ca, es, speak }]`, `glossary: [{ word, meaning, note }]`, `comprehension: [{ id, question, options[], correctIndex, explanation }]`
- `practice`:
  - `minimal_pairs[]`: `{ id, instruction, pair: [{ text, pron, meaning, speak }, { text, pron, meaning, speak }], targetIndex, explanation }`
  - `cloze[]`: `{ id, context, lines: [{ speaker, gender, text, answer, accepted[], hint }] }`
  - `word_tiles[]`: `{ id, prompt, tiles[], answer, speak }`
  - `error_spotter[]`: `{ id, sentence, wrongSegment, correction, accepted[], explanation }`
  - `transform[]`: `{ id, instruction, source, target, accepted[], hint, speak }`
  - `dictation[]`: `{ id, audioText, accepted[], hint, es }`
  - `reverse_translation[]`: `{ id, es, accepted[], hint, speak }`
- `speaking`:
  - `dialogue[]`: `{ speaker, gender: "f"|"m", text, es, pron }`
  - `shadowingTips`: string
  - `ai_prompts`: `{ roleplay, bilingual_quiz, spoken_glossary }`
