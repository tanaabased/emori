# Contributing to EMORI

Work in a disposable checkout, not a running agent’s workspace. Keep credentials,
transcripts and private memory outside commits. Use the Node and Bun versions
in [.node-version](./.node-version) and [.bun-version](./.bun-version).

## Development

CI pins Bun in [`.bun-version`](./.bun-version) for reproducibility.
Run these checks before proposing a change;
they validate the repository without installing or reconfiguring a live agent.

```sh
# install the locked development dependencies.
bun install --frozen-lockfile --ignore-scripts

# check code, formatting, all local skills, and LEIA syntax.
bun run lint

# run local tests without installing or changing a live agent.
bun run test
```

Use `bun run lint:skills` for a focused skill check and `bun run format:write`
to apply formatting. `bun run validate` combines lint and tests.
Operational Leia scenarios run in [CI](./.github/workflows/pr-examples-tests.yml),
not as part of local validation.

## Making changes

- [Workspace skills](./docs/contributing/skills.md): preserve public names, artwork and reply behavior.
- [Executable examples](./examples/AGENTS.md): keep one user goal per scenario.
- Colocate specs with setup or backup code. Compare discovered test names after moves.
  Keep shell and filesystem assertions in component tests, not source snapshots.
- Include the behavior change, evidence, and any untested platform in your pull request.
