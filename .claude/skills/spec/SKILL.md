---
name: spec
description: Create a feature spec file and a branch from a short idea
argument-hint: "<short feature idea>"
allowed-tools: Read, Edit(_specs/**), Glob, Bash(git switch:*)
disable-model-invocation: true
---

Turn this idea into a feature spec for clinic-lab: $ARGUMENTS

Follow CLAUDE.md. Do not write application code.

## Context

- Uncommitted changes: !`git status --porcelain`

## Step 1. Check the working tree

If the list above is not empty, stop. Tell the user to commit or stash first, and do nothing else.

## Step 2. Name the feature

From the idea, work out:

- `title`: short and readable, for example "Lab result explainer"
- `slug`: lowercase kebab-case, only `a-z`, `0-9` and `-`, at most 40 characters, for example `lab-result-explainer`
- `branch`: `feat/<slug>`; if it already exists, add `-2`

If the idea is too vague to name, ask the user instead of guessing.

## Step 3. Create the branch

Run `git switch -c <branch>`.

## Step 4. Write the spec

Save it as `_specs/<slug>.md`, using the exact headings from @_specs/template.md. Describe behaviour, not code. If something is unknown, list it under "Open questions" instead of inventing it.

## Step 5. Report

Reply with only:

Branch: <branch>
Spec file: _specs/<slug>.md
Title: <title>
