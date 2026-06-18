# 🛹 Ramp Skate

**Type the trick, land the air.** A keyboard-driven 3D half-pipe skating game — a virtual campaign piece for the Ramp card, built with Svelte 5 and Three.js (via Threlte).

You don't press combos — you *spell* them. Type `kickflip`, `360`, `bigspin` while the skater is airborne and watch it land. Chain tricks before the combo meter empties to rack up a multiplier.

---

## Gameplay

- **Type a trick** to perform it mid-air (or tap a chip on touch devices).
- Each trick is pure data — rotations on three axes (`flip`, `spin`, `shuv`), an air-time, points, and a difficulty tier. See [`src/lib/game/tricks.ts`](src/lib/game/tricks.ts).
- **Chain** tricks to build a combo multiplier before the meter runs out.
- The HUD, trick matcher, and 3D animation all read from one source of truth, so adding a row to the trick dictionary makes it instantly playable.

## Tech stack

| Layer        | Choice                                              |
| ------------ | --------------------------------------------------- |
| UI framework | [Svelte 5](https://svelte.dev) (runes)              |
| 3D rendering | [Three.js](https://threejs.org) via [Threlte](https://threlte.xyz) |
| Build tool   | [Vite](https://vite.dev)                            |
| Language     | TypeScript                                          |
| Hosting      | [Vercel](https://vercel.com) (static SPA)           |

## Project structure

```
src/
├─ lib/
│  ├─ game/      # trick dictionary, input matcher, reactive game store
│  ├─ scene/     # Threlte 3D scene: ramp, skater, trail, branding
│  └─ ui/        # HUD overlay and logo
├─ App.svelte    # composes the scene + HUD
└─ main.ts       # entry point
```

## Local development

Requires Node 22+.

```bash
npm install      # install dependencies
npm run dev      # start the dev server (HMR) at http://localhost:5173
npm run check    # svelte-check + tsc type-checking
npm run build    # production build → dist/
npm run preview  # serve the production build locally
```

## Deployment

The app is a static SPA deployed to **Vercel**. Configuration lives in [`vercel.json`](vercel.json) (framework `vite`, output `dist/`).

```bash
vercel          # preview deployment
vercel --prod   # production deployment
```

Production access is gated by **Vercel Deployment Protection** — the site is private and requires authentication to view.

## Releases

Versioning is fully automated with [**semantic-release**](https://semantic-release.gitbook.io/). On every push to `main`, CI inspects the [Conventional Commits](https://www.conventionalcommits.org/) since the last tag, computes the next semver, updates `CHANGELOG.md` + `package.json`, tags the commit, and publishes a GitHub Release. See [`.releaserc.json`](.releaserc.json) and [`.github/workflows/release.yml`](.github/workflows/release.yml).

| Commit prefix       | Release         |
| ------------------- | --------------- |
| `fix:`              | patch (`x.x.+1`)|
| `feat:`             | minor (`x.+1.0`)|
| `feat!:` / `BREAKING CHANGE:` | major (`+1.0.0`) |

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full workflow.

## Contributing

This is a team project. Branch off `main`, write Conventional Commit messages, open a PR — CI runs type-check + build on every PR. Details in [CONTRIBUTING.md](CONTRIBUTING.md).
