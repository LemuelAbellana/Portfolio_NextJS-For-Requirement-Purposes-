# Portfolio — Lemuel G. Abellana

A client-focused portfolio built with **Next.js 15** (App Router, React 19).

**Design — "Black Mamba":** black with a faint snakeskin texture, Lakers gold `#FDB927` and a thin
purple trim, inspired by the black City-Edition jersey (no logos). Anton display type, Inter body,
JetBrains Mono labels, hollow gold "jersey numeral" section numbers. Light mode uses warm off-white
with black type and gold highlights. Motion is GSAP-driven and only happens on load, scroll or
hover — nothing loops.

## Tech stack

- **Next.js 15** + **React 19**, **Tailwind CSS v4**
- **GSAP** (ScrollTrigger + SplitText) — loader, hero letter reveal, scroll effects, pinned project gallery
- **motion** (formerly Framer Motion) — simple reveals, modals and lightboxes
- **lucide-react** — icons

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start   # production
```


## Editing content (no component edits needed)

Everything personal lives in `src/data/`:

| File | What it holds |
| --- | --- |
| `profile.js` | Name, title, tagline, email, socials |
| `hero.js` | Hero availability line, value proposition, "Available for / Based in" row, credibility strip |
| `projects.js` | All projects. Optional fields: `live`, `github`, `problem`, `approach`, `results` (case-study modal falls back to `description` / `features` / `outcome`). `featured: true` puts a project on the home page. |
| `services.js` | Services you offer (cards, proof lines, "how we'll work" steps, contact-form dropdown options) |
| `experience.js` | Experience timeline (`showOnHome: false` keeps an entry off the home page; all show on /leadership) |
| `achievements.js` | Awards and certificates (`category` drives the gallery filter) |
| `site.js` | Nav links, section order, site URL (SEO), **Formspree ID**, résumé link |

Images go in `public/assets/images/…`; the résumé PDF is `public/[ABELLANA]CurriculumVitae.pdf`.

### Contact form

Create a free form at [formspree.io](https://formspree.io), copy the ID from its endpoint
(`https://formspree.io/f/abcdwxyz` → `abcdwxyz`) into `formspreeId` in `src/data/site.js`.
Until then the form opens the visitor's email app instead.

Each service card's "Discuss this project" button scrolls to the form and pre-selects that service
in the "What do you need?" dropdown.

## Design system

- Colors, textures and helper classes: `src/app/globals.css` (theme variables at the top; light mode under `[data-theme='light']`).
- Tailwind tokens follow the theme: `bg-bg`, `bg-surface`, `border-line`, `text-text`, `text-muted`, `bg-gold`, `text-gold-text`, `text-on-gold`.
- Helpers: `.text-outline` (hollow gold jersey text), `.trim` (gold + purple stripe), `.card`, `.mark` (gold highlighter).
- Shared components: `SectionHeader`, `Button`, `Tag` in `src/components/ui/`.
- Fonts are loaded with `next/font` in `src/app/layout.jsx`.
- GSAP plugins are registered once in `src/lib/gsap.js` — import from there.

## Site-wide features

Loader (your name outlined in gold, filling up as the page loads; once per session), scroll progress bar, active-section nav,
dark/light theme toggle, custom cursor (desktop only),
generated Open Graph image (`src/app/opengraph-image.jsx`), skip-to-content link, and a small
developer easter egg (check the console, then try the Konami code: ↑↑↓↓←→←→BA).

Accessibility: `prefers-reduced-motion` turns off all GSAP effects (pinned gallery becomes a normal list); all content is real HTML text; the case-study modal traps Esc/focus.

## Chatbot

The gold chat button (bottom-right) answers visitors' questions about you — services, projects,
experience, achievements, stack, availability and how to get in touch. Everything it knows comes from
`src/data/` (built in `src/lib/chatKnowledge.js`), so updating your data updates the bot.

- **No key (default):** a built-in keyword matcher answers instantly from your data. Nothing to set up.
- **AI mode:** add your Anthropic key to `.env.local` (and to Vercel → Settings → Environment Variables):

  ```bash
  ANTHROPIC_API_KEY=sk-ant-...
  # CHAT_MODEL=claude-haiku-5-5   # optional override
  ```

  The API route `src/app/api/chat/route.js` then asks Claude, grounded in the same data. If the API
  errors or times out (10 s) it falls back to the local answers. Requests are rate-limited per IP
  (20 per 5 minutes). See `.env.example`.

## Routes

| Path | Description |
| --- | --- |
| `/` | Home — Hero, About, Services, Projects, Experience, Achievements, Contact |
| `/projects` | Searchable / filterable project list with case studies |
| `/leadership` | Full leadership timeline |
| `/achievements-gallery` | Certificate & achievement gallery |
| `/download-cv` | Downloads the CV PDF |
| `/api/chat` | Chatbot endpoint (POST) |

## Deploy (Vercel)

1. Push to GitHub, then "Add New Project" on [vercel.com](https://vercel.com) and import the repo (defaults work).
2. Set `siteUrl` in `src/data/site.js` to your Vercel URL so Open Graph previews resolve.

## Assets still needed

- `live` / `github` links for projects in `src/data/projects.js`
- Formspree form ID
