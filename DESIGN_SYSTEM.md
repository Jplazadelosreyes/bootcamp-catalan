# DESIGN_SYSTEM.md — Estética Editorial Catalana (Adaptativa Mobile + Desktop)

## 1. Filosofía Visual
Libro de texto editorial moderno y sereno (*English Grammar in Use* + *Brilliant* + *Readwise*), nunca un dashboard genérico ni gamificación infantil.
- Cero emojis en la interfaz; numeración editorial (`01`, `02`) e iconos de `lucide-vue-next` (`stroke-width="1.5"`).
- Superficies planas, bordes `1px solid var(--border)`, `rounded-lg` (8px) y alto contraste de lectura prolongada.

## 2. Paleta de Colores (Inspiración editorial mediterránea / terracota sobria)
| Token | Modo Papel (Default) | Modo Noche Cálido | Uso |
| :--- | :--- | :--- | :--- |
| `--bg-page` | `#FAF8F4` | `#171614` | Fondo principal (papel cálido / carbón cálido) |
| `--bg-surface` | `#FFFFFF` | `#211F1D` | Tarjetas, sidebar, tablas, inputs |
| `--bg-subtle` | `#F2EEE6` | `#2B2825` | Bloques de nota, encabezados, barra catalana |
| `--text-primary` | `#1C1917` | `#EBE7E0` | Texto principal |
| `--text-secondary` | `#5E5851` | `#A69F95` | Metadatos, traducciones, pistas |
| `--border` | `#E4DDD2` | `#38342F` | Bordes planos de `1px` |
| `--accent` | `#8C2D19` | `#D97757` | Terracota editorial — acciones primarias, pestaña activa |
| `--accent-soft` | `#F8ECE8` | `#33211C` | Fondos resaltados suaves |
| `--gold` | `#9A6B16` | `#E0B45A` | Aviso ortográfico ("casi exacto"), fonética |
| `--success` | `#235D43` | `#52B788` | Acierto y dominio |
| `--error` | `#9B2C2C` | `#E07A7A` | Error y trampas del español |

## 3. Tipografía y Densidad
- **Editorial / Títulos / Lecturas:** `Newsreader`, Georgia, serif.
- **UI / Tablas / Inputs:** `Inter`, system-ui, sans-serif.
- **Fonética / Pronunciación:** `JetBrains Mono`, ui-monospace, monospace.

## 4. Adaptabilidad Mobile + Desktop
- **Mobile (`< 1024px`):** columna fluida centrada (`max-w-2xl`), `BottomNav` fijo con safe-area iOS, botones `min-h-11`, inputs `16px`, controles de velocidad de audio accesibles en 1 toque.
- **Desktop (`>= 1024px`):** `AppShell` con sidebar izquierda fija (`272px`) con navegación de niveles, unidades y herramientas, barra superior fija con **control global de velocidad de audio (`0.4x–1.15x`)**, y área de contenido amplia (`max-w-5xl`) que aprovecha rejillas de 2 columnas en portada, lectura+glosario y referencia.
