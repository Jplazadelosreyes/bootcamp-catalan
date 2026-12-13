# Curs Complet de Català — Edició Editorial (M0 · A1 · A2 · B1)

Curso web progresivo (PWA 100% offline para GitHub Pages) diseñado específicamente para **hispanohablantes** que aprenden **catalán central (Barcelona)**, alineado al **MCER** y a los certificados oficiales del **CPNL / DGPL** (*Inicial A1*, *Certificat Bàsic A2* y *Certificat Elemental B1*).

## Características principales

- **Temario completo (35 unidades):**
  - **Módulo 0 (3 unidades):** Fonética del catalán central (vocal neutra `[ə]`, `o` átona → `[u]`, abiertas/cerradas `è/é` y `ò/ó`, sibilantes, `l·l`, diacríticos IEC post-2016 y enlaces).
  - **Nivel A1 — Inicial (10 unidades):** Supervivencia real en Barcelona, artículos con apóstrofe (`l'`, `d'`, `del`, `al`), horas catalanas (*un quart de...*), presente regular/incoativo/irregular, compras y rutinas.
  - **Nivel A2 — Bàsic (12 unidades):** Pasado perifrástico (`vaig + inf.`), perfecto, imperfecto, futuro, `haver de / caldre`, `ser / estar` avanzado, preposiciones, comparativos, *Pronoms Febles* I y II (`el/la`, `en`, `hi`, `ho`), CAP/vivienda/trámites e imperativo.
  - **Nivel B1 — Elemental (10 unidades):** Contraste de pasados, condicional, subjuntivo presente I y II, *Pronoms Febles* III (combinaciones binarias reales), relativos, conectores argumentativos, régimen verbal, catalán profesional y fraseología cotidiana.
- **Audio neuronal catalán nativo (`0.35x` a `1.25x`):**
  - Voces nativas de catalán central (**Joana** y **Enric**, alternando en diálogos) pregeneradas como MP3 locales.
  - Presets rápidos (`0.4x`, `0.5x`, `0.65x`, `0.8x`, `1.0x`, `1.15x`) + slider continuo desde **35%** con `preservesPitch = true`.
  - Pistas lentas neuronales nativas (`--rate=-40%`) en fonética, pares mínimos, lecturas, dictados y diálogos para evitar distorsión metálica al escuchar al 50% o menos.
  - **Modo Shadowing** con pausas automáticas ajustables y **grabadora local privada** (`MediaRecorder`) para compararte al instante.
- **Metodología de los 4 Pilares + Enfoque Contrastivo ES→CA:**
  - **Teoría y Ejemplos:** foco fonético, tablas con audio, 352 ejemplos en contexto real, 174 trampas ES→CA y 422 términos de vocabulario en frase.
  - **Lecturas Comprensibles:** 35 micro-historias graduadas con palabras del glosario clicables y preguntas de comprensión.
  - **7 Mecánicas Activas (1.189 ejercicios):** Pares mínimos, diálogos con huecos, constructor de frases, detector de castellanismos, transformaciones, dictado activo (40%–100%) y traducción inversa con teclado rápido catalán (`à è é í ï ò ó ú ü ç l·l '`) y aviso ortográfico en 2 niveles.
  - **Repaso Espaciado FSRS (`ts-fsrs`):** programación adaptativa (retención objetivo 90%) con atajos `1–4` en escritorio.
- **Herramientas transversales:** Conjugador de 30 verbos esenciales (8 tiempos), Mapa progresivo de *Pronoms Febles* (6 capas + 16 combinaciones), 48 *Falsos Amics*, Test Diagnóstico de Nivel y Simulacros CPNL A1/A2/B1.
- **Diseño editorial adaptativo:** móvil de una mano (PWA) + escritorio con barra lateral fija, vista dividida en lecturas y control global de velocidad de audio.

## Comandos locales

```bash
npm install
npm run dev        # Servidor local de desarrollo
npm run validate   # Valida las 35 unidades, referencia y exámenes
npm run audio:gen  # Regenera de forma incremental los MP3 neuronales faltantes
npm run build      # Compila para producción (base: /bootcamp-catalan/)
```

## Publicar en GitHub Pages

El proyecto ya incluye `.github/workflows/deploy.yml` listo para GitHub Pages (Source: **GitHub Actions**):

```bash
git init -b main
git add .
git commit -m "feat: curso completo de catalan M0-B1 con audio neuronal y FSRS"
git remote add origin git@github.com:Jplazadelosreyes/bootcamp-catalan.git
git push -u origin main
```
