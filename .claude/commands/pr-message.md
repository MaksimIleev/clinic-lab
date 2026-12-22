---
description: Draft a pull request title and description from the current branch
argument-hint: "[what you tested, or anything the diff does not show]"
allowed-tools: Bash(git status *), Bash(git log *), Bash(git diff origin/main...HEAD *), Bash(cat .github/pull_request_template.md)
disable-model-invocation: true
---

## Context:

- Branch and uncommitted files: !`git status --short --branch`
- Commits on this branch: !`git log origin/main..HEAD --format=medium`
- Files changed: !`git diff origin/main...HEAD --stat`
- Full diff, without the lockfile: !`git diff origin/main...HEAD -- . ':!package-lock.json'`
- PR template: !`cat .github/pull_request_template.md`
- Notes from me: $ARGUMENTS

## Your task:

Draft the PR title and description for this branch. Follow the PR template exactly: same headings, same order, without its HTML comments.

## Rules:

- Title: `<type>: <what changed>`, in the present tense, no emoji.
- Why: the problem, not a list of the changes.
- What changed: describe the diff. If a commit message and the diff disagree, trust the diff and tell me.
- How I tested it: include only what my notes or this conversation say I ran. A test file in the diff proves that the test exists, not that it passed. If you don't know what I ran, write `TODO: what did you run?`.
- Leave the "CI green" box unticked.
- Notes: name the limits and what is not done yet. Never call a rule guaranteed if only a prompt line asks for it.
- If a value in the diff looks like a real secret, stop and tell me. Do not repeat it.

## Output:

1. Warnings first, if any: uncommitted files, or no commits on this branch.
2. The title in one code block, and the description in a second one, ready to paste into GitHub.

Only draft the text. Do NOT commit, push or open the PR.
