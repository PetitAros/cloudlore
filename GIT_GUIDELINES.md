# Git guidelines

These rules are strict and apply to every commit, whether written by a human or an AI agent.
They override any default commit template or attribution setting of a tool.

## Commit messages

A commit message is **one [Conventional Commits](https://www.conventionalcommits.org) title line
and nothing else**.

```
<type>(<optional scope>): <description>
```

- No body and no footer.
- No `Co-Authored-By`, `Generated with` or any other mention of Claude or another AI tool.
- Imperative mood, lowercase first letter, no trailing period, 72 characters at most.
- Mark a breaking change with `!` before the colon, since footers are not allowed.
- One logical change per commit. If the title needs an "and", split the commit.

### Types

| Type | Use for |
|---|---|
| `feat` | New behaviour for players |
| `fix` | Bug fix |
| `refactor` | Code change with no behaviour change |
| `perf` | Performance improvement |
| `style` | Formatting only, not CSS changes |
| `test` | Tests only |
| `docs` | Documentation only |
| `build` | Dependencies, Vite or TypeScript config |
| `ci` | CI configuration |
| `chore` | Anything else, such as refreshing item data |
| `revert` | Reverting an earlier commit |

Scopes are optional. Use a short area name, such as `daily`, `survival`, `items` or `tooltip`.

### Examples

Good:

```
feat(survival): add a streak counter
fix(daily): reset the countdown at local midnight
chore(items): refresh generated item data
feat(storage)!: change the saved session format
```

Bad:

```
Updated stuff
feat: Add hints and fix tooltip.
fix: correct scoring

Co-Authored-By: Claude <noreply@anthropic.com>
```

## Committing

Use a single `-m`; a second one creates a body:

```bash
git commit -m "fix(tooltip): escape item names"
```

Check the result with `git log -1 --format=%B`: it should print exactly one line.
