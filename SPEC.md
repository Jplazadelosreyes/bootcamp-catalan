# SPEC.md — Curs de Català (Edició Editorial Interactiva · M0 a B1)

## 1. Objetivo
Construir un curso web progresivo (PWA 100% estática para GitHub Pages) para aprender **catalán estándar central (Barcelona)** desde cero hasta nivel **Elemental (B1)** siguiendo el estándar **MCER + CPNL / Parla.cat / DGPL** y la metodología de los **4 Pilares de Paul Nation** adaptada a hispanohablantes (enfoque contrastivo ES→CA).

## 2. Pilares Técnicos y Pedagógicos
- **Audio neuronal nativo con rango de velocidad amplio (`0.35x` a `1.25x`):**
  - Audios MP3 pregenerados con voces neuronales catalanas reales (`ca-ES-JoanaNeural` y `ca-ES-EnricNeural`, alternando voces en diálogos) indexados por hash en `public/audio/manifest.json`.
  - Pistas lentas nativas (`--rate=-40%`) para fonética, pares mínimos y dictados, eliminando artefactos metálicos al escuchar a 50% o menos.
  - Presets instantáneos globales (`0.40x`, `0.50x`, `0.65x`, `0.80x`, `1.00x`, `1.15x`) + slider continuo `0.35x–1.25x` con `preservesPitch = true`.
  - Fallback transparente a `window.speechSynthesis` (`ca-ES`).
- **4 pestañas por unidad:** `[1. Teoría y Ejemplos]` `[2. Lectura]` `[3. Práctica (7 mecánicas)]` `[4. Habla y Shadowing]`.
- **Motor SRS moderno (FSRS via `ts-fsrs`):** programación adaptativa con 4 calificaciones (*Otra vez / Difícil / Bien / Fácil*) para errores, vocabulario, falsos amigos y estructuras marcadas por el estudiante.
- **Validación inteligente catalana:**
  - Teclado rápido de caracteres catalanes (`à è é í ï ò ó ú ü ç l·l '`) sobre cualquier input.
  - Evaluación en 2 niveles: **Exacto** vs **Casi exacto (detalle ortográfico)** cuando solo difiere un acento diacrítico/gráfico, apóstrofe o `l·l`, señalando el matiz sin frustrar.
- **Layout adaptativo Mobile + Desktop:**
  - Móvil (`< 1024px`): PWA ergonómica de una mano (thumb zone, navegación inferior, barra catalana flotante).
  - Escritorio (`>= 1024px`): barra lateral fija de niveles/unidades/herramientas + vista dividida en lecturas y laboratorio + atajos de teclado (`Enter`, `R`, `S`, `1-4`).
- **Módulos transversales:** Referencia rápida (Conjugador de verbos, Mapa de Pronoms Febles, Falsos Amics), Glosario unificado de todo el curso, Test de nivel diagnóstico y Exámenes integradores estilo CPNL (A1, A2, B1).
