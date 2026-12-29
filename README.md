# Hierba Seca — Demo Comercial Editorial (Plantilla Modular Next.js)

Prototipo web de nivel senior diseñado para **Hierba Seca** (*Cra. 4 #54-19, Chapinero Alto, Bogotá*) sobre una arquitectura modular 100% reutilizable para nuevos clientes de hospitalidad.

## Arquitectura (3 Capas + Accesibilidad)

1. **Capa 1 — SSR & SEO (`src/app/layout.tsx`, `src/app/page.tsx`, `src/lib/schema.ts`):**
   - HTML crítico renderizado en servidor con CTA de reserva, carta, dirección, horarios y datos estructurados `Restaurant` en JSON-LD (`Schema.org`).
2. **Capa 2 — Reloj único de movimiento (`src/components/SmoothScrollProvider.tsx`, `src/components/WordMarquee.tsx`):**
   - **Lenis** y **GSAP ScrollTrigger** acoplados en un solo `gsap.ticker` sin tirones.
   - Carrusel editorial de palabras (inspirado en Amici), narrativa artesanal por capítulos (Enoteca della Valpolicella), agenda de veladas y reserva de eventos privados (idea de Cantina del Sol) e ícono táctil de navegación gráfica (Tripletta).
3. **Capa 3 — Presupuesto de media (`src/components/ResponsivePicture.tsx`, `public/images/`):**
   - Imágenes servidas en **AVIF y WebP** con dirección de arte por *breakpoint* (`mobile` / `desktop`) dentro de `<picture>`.
   - `fetchPriority="high"` exclusivo en la imagen Hero. Peso combinado total de fotografías < 450 KB en escritorio y < 210 KB en móvil.
4. **Accesibilidad transversal (`prefers-reduced-motion`):**
   - Protección dual en CSS (`@media (prefers-reduced-motion: reduce)`) y JS (`window.matchMedia`) desactivando Lenis, paralaje, reveals y marquee con degradación limpia e inmediata.

## Cómo clonar esta demo para otro restaurante (< 1 hora)

1. Edita **`src/data/restaurant.config.json`**:
   - Cambia `brand`, `theme` (tokens de color), `demoBanner`, `hero`, `marquee`, `chapters`, `menu`, `events`, `reservation`, `reviews` y `hours`.
2. Reemplaza las 5 imágenes en **`public/images/`** (o agrega nuevos `slug` en `media` dentro del JSON).
3. Reemplaza el emblema SVG placeholder en **`src/components/BotanicalMark.tsx`** por el logotipo oficial del cliente.

## Comandos

```bash
npm run dev      # Servidor de desarrollo local
npm run build    # Compilación de producción
npm run start    # Servidor de producción SSR
npm run lint     # Verificación ESLint
```
