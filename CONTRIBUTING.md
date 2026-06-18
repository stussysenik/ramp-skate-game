# Contributing to Ramp Skate

Thanks for jumping in. This project ships continuously — every merge to `main` can cut a release — so we keep the workflow tight and predictable.

## Workflow

1. **Branch** off `main`: `git switch -c feat/wallride-trick`.
2. **Build the change.** Keep edits focused; match the surrounding style.
3. **Verify locally** before pushing:
   ```bash
   npm run check   # type-check (svelte-check + tsc)
   npm run build   # production build must pass
   ```
4. **Open a PR** into `main`. CI runs type-check + build on every PR ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).
5. **Squash-merge** with a Conventional Commit title.

## Conventional Commits

Commit messages drive automated versioning. The PR title (and squash commit) **must** follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(optional scope): <description>

[optional body]

[optional footer, e.g. BREAKING CHANGE: ...]
```

| Type        | When to use                              | Release impact |
| ----------- | ---------------------------------------- | -------------- |
| `feat`      | A new trick, mode, or user-facing feature | minor          |
| `fix`       | A bug fix                                | patch          |
| `perf`      | Performance improvement                  | patch          |
| `refactor`  | Internal change, no behavior change      | none           |
| `docs`      | Docs only                                | none           |
| `chore`     | Tooling, deps, config                    | none           |
| `test`      | Tests only                               | none           |

Add `!` after the type (`feat!:`) or a `BREAKING CHANGE:` footer for a **major** release.

Examples:

```
feat(tricks): add wallride and its 3D animation
fix(hud): keep the combo meter from underflowing on rapid input
feat!: replace keyboard buffer parser with a fuzzy matcher
```

## Releases

You don't bump versions by hand. On push to `main`, [semantic-release](https://semantic-release.gitbook.io/) reads the commit history, picks the next semver, updates `CHANGELOG.md` + `package.json`, tags, and publishes a GitHub Release. See [`.releaserc.json`](.releaserc.json).

## Adding a trick

The fastest way to contribute: add a row to [`src/lib/game/tricks.ts`](src/lib/game/tricks.ts). The HUD, input matcher, and 3D animation all read from that one dictionary, so a new row is immediately playable. Commit it as `feat(tricks): ...`.
