# Portfolio — Lemuel G. Abellana (Next.js)

A Next.js 15 (App Router, React 19) port of the personal portfolio of **Lemuel G. Abellana**,
migrated 1:1 from the original Laravel + Inertia + Svelte 5 application. Design, content,
certificates, and images are preserved exactly.

## Tech stack

- **Next.js 15** (App Router) + **React 19**
- **Tailwind CSS v4** (`@tailwindcss/postcss`)
- **GSAP** (+ ScrollTrigger) for scroll reveals, carousels, and the hero animations
- **lucide-react** icons
- Component-scoped styles via **styled-jsx** (the analog of Svelte's scoped `<style>`)

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Production build:

```bash
npm run build
npm run start
```

## Routes

| Path                     | Description                                        |
| ------------------------ | -------------------------------------------------- |
| `/`                      | Home — Hero, About carousel, Skills, Projects, Achievements |
| `/projects`              | Searchable / filterable full project list          |
| `/leadership`            | Leadership timeline                                 |
| `/achievements-gallery`  | Full certificate & achievement gallery             |
| `/download-cv`           | Downloads the CV PDF as an attachment              |

## Structure

```
public/assets/images/      All photos, certificates, logos, project shots (copied 1:1)
public/[ABELLANA]CurriculumVitae.pdf
src/app/                   App Router routes + layout + globals.css
src/components/layout/     Navbar, Footer
src/components/sections/   Hero, About, Skills, Projects, Achievements, Contact, Resume, Leadership
src/components/ui/         SectionTitle, SkillBadge, ProjectCard
src/components/pages/      ProjectsView, LeadershipView, AchievementsGalleryView
src/lib/                   profile, projects, achievements data + gsap helpers
```

Content data lives in `src/lib/profile.js`, `src/lib/projects.js`, and `src/lib/achievements.js`.
