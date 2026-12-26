# Portfolio

My personal website, built with Astro, TypeScript and Tailwind CSS.

## Run it

Needs Node 22.23.4 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # type-checks, then writes the site to dist/
```

## Where things are

| What | File |
|---|---|
| All text, jobs, skills and links | `src/data/site.ts` |
| Opening animation: sensors, log, dashboard | `src/scripts/data-scene.ts` |
| Work, drawn as a Git graph | `src/components/Work.astro`, `src/scripts/career.ts` |
| Skill logos | `src/components/ToolIcon.astro` |
| Colours and type | `src/styles/global.css` |

The animations are drawn with the Canvas API, SVG and CSS, without an animation library.
Visitors who ask for reduced motion get a still page.

Company and product logos belong to their owners.
