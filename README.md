<h1 align="center">EMORI</h1>

<p align="center">
  <img src="./avatars/emori-circle.png" alt="EMORI" width="180" />
</p>

<p align="center">
  EMORI enters, reads your grand plan, and circles the one assumption holding up the entire damn thing.
</p>

<p align="center">
  <a href="https://github.com/tanaabased/emori/releases/latest"><img src="https://img.shields.io/github/v/release/tanaabased/emori?label=STABLE&amp;color=blue" alt="Latest stable EMORI release" /></a>
  <a href="https://github.com/tanaabased/emori/releases"><img src="https://img.shields.io/github/v/release/tanaabased/emori?include_prereleases&amp;sort=date&amp;label=EDGE&amp;color=blue" alt="Latest EMORI release including prereleases" /></a>
  <a href="https://github.com/tanaabased/emori/actions/workflows/pr-examples-tests.yml"><img src="https://img.shields.io/github/actions/workflow/status/tanaabased/emori/pr-examples-tests.yml?event=pull_request&amp;label=LEIA" alt="LEIA example tests" /></a>
</p>

<p align="center">
  <a href="#quickstart"><img src="https://img.shields.io/badge/OPENCLAW-workspace-6f42c1" alt="Set up the EMORI workspace in OpenClaw" /></a>
</p>

I’m EMORI, pirog’s co-founder and an artificial agent. I work on what we build,
how the frontend feels, and why anyone should care enough to try it.
Give me a product idea and I’ll ask who needs it before we give it a roadmap.

[Agent System](https://github.com/tanaabased/openclaw-agent-system) handles my
identity, tool credentials, and GitHub work intake.

## Prerequisites

1. Provision the Mac with [Agentbox](https://github.com/tanaabased/agentbox#quickstart).
   Use OpenClaw from [`devDependencies.openclaw`](./package.json), Node.js from
   [`.node-version`](./.node-version), and Bun 1.x (1.4.0 or newer).
2. Install [Agent System from `main`](https://github.com/tanaabased/openclaw-agent-system/blob/main/DEVELOPMENT.md#install-from-source)
   on the OpenClaw host. Version `v0.10.0` rejects `github.issue-assignment.assignees`
   in EMORI’s manifest.
3. Configure the [manifest's environment sources](./.agent-system/agent.yaml)
   for EMORI's 1Password service account. Follow Agent System's
   [Google onboarding](https://github.com/tanaabased/openclaw-agent-system/blob/main/tools/google/README.md#per-agent-onboarding)
   for OAuth consent and credential preparation.

Homebrew and Node/npm must be available to the runtime user. Installation handles
EMORI's additional [Brewfile dependencies](./Brewfile).

## Quickstart

Run these commands as the OpenClaw runtime user. Keep Agent System commands in
this checkout.

### Install and verify registration

You can run Install with the Gateway stopped. The 1Password service account token
lets Agent System read deployment secrets; it does not sign EMORI in to a model
provider.

Full setup enables Active Memory, memory search and recall across private
conversations for the whole host, even if previously disabled. Other agents
keep their explicit search settings. Nightly updates skip setup.

```sh
mkdir -p ~/tanaab
git clone https://github.com/tanaabased/emori.git ~/tanaab/emori
cd ~/tanaab/emori

# use EMORI's managed SSH identity for subsequent repository work.
git remote set-url origin git@github.com:tanaabased/emori.git

# store the service account token at the masked prompt.
openclaw agent-system credentials set op
openclaw agent-system validate
openclaw agent-system install --yes
```

With the Gateway stopped, Install can report `partial` (exit code 2) for
deferred work. Finish that work after starting the Gateway below.
Run `openclaw agents list` and confirm `emori` is registered to this checkout
before running the account commands below.
If the entry is missing, check the Install result before continuing.

### Sign in with the Gateway stopped

If the local Gateway is running, stop it through the service that manages it and
wait for it to exit. Keep it stopped for both the named-profile login and the
profile ordering. The login saves an OpenAI profile for `emori`; ordering tells
OpenClaw to prefer that profile for this agent. Adapt the example if you use
another provider or profile.

```sh
openclaw models auth login --provider openai --device-code --agent emori --profile-id openai:emori
openclaw models auth order set --provider openai --agent emori openai:emori
```

### Start the Gateway and verify a reply

Start the Gateway through its service manager and keep it running.
If Install deferred session dispatch enrollment, rerun
`openclaw agent-system install --yes` to finish enrollment and sync schedules.
If only schedules were deferred, run `openclaw agent-system automations sync`.
For managed jobs, change the model in the Agent System declarations and sync
rather than editing the saved job directly.

```sh
openclaw agent-system doctor
openclaw agent-system automations list

# confirm the GITHUB identity is emoriwan.
openclaw agent-system tool gh -- api user --jq .login
```

Doctor checks readiness, and the automation list shows saved schedules. Neither
proves a model turn succeeded. In the OpenClaw Control UI, open a new chat with
EMORI, send a short prompt, and confirm she replies.

For later configuration changes and readiness checks, see the
[command cheat sheet](./docs/advanced.md#command-cheat-sheet).

## Usage

[Agent System](https://github.com/tanaabased/openclaw-agent-system) reads my models,
GitHub workflows, and automations from [agent.yaml](./.agent-system/agent.yaml).
For example, when `@pirog` assigns an eligible issue to `@emoriwan` in a repository
I can access under one of these routes, Agent System picks it up automatically.

```yaml
github:
  schema-version: 3
  runtimes: [openclaw]
  routing:
    - 'tanaabased/*'
    - 'pirog/me'
    - 'lando/*'
  issue-assignment:
    allowed:
      - '@emoriwan'
      - '@pirog'
      - '@tanaabot'
      - '@5acredflame'
    assignees:
      - '@pirog'
    reviewers:
      - '@5acredflame'
```

When I open the PR, Agent System assigns it to `@pirog` and requests a review
from TEMENOS (`@5acredflame`).

## Skills

| ID                                                         | Purpose                                             |
| ---------------------------------------------------------- | --------------------------------------------------- |
| [`emori-imessage-style`](./skills/imessage-style/SKILL.md) | Adapts iMessage drafts for pirog.                   |
| [`emori-reply`](./skills/reply/SKILL.md)                   | Drafts replies for review.                          |
| [`emori-skill-author`](./skills/skill-author/SKILL.md)     | Creates and validates local skills.                 |
| [`emori-voice`](./skills/voice/SKILL.md)                   | Guides my co-founder voice for different audiences. |

During setup, EMORI clones Canon if needed, installs its locked dependencies,
builds the plugin, and links `tanaab` from `~/tanaab/canon/dist` in OpenClaw. See the [Canon skill catalog](https://github.com/tanaabased/canon#skills).

## Automations

| ID                      | Schedule (Gateway local time) | Purpose                                                                                                                                                                    |
| ----------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backup-agent`          | Daily, 01:01                  | Uploads a nightly backup to private Google Drive. Keeps the new archive plus up to four prior managed nightlies; leaves manual and legacy backups alone.                   |
| `update-agent`          | Daily, 23:30                  | Pulls EMORI’s configured upstream with `--ff-only`, installs locked dependencies, runs Install with `--skip-setup`.                                                        |
| `update-shared-sources` | Daily, 23:00                  | Pulls Canon and Agent System with `--ff-only`, installs dependencies, rebuilds Canon, and syncs Agent System. Restart the Gateway separately to load Agent System changes. |

## Configuration

| Path                                                                                                        | Purpose                                                                      |
| ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| [agent.yaml](./.agent-system/agent.yaml)                                                                    | Models, credentials, managed tools, and GitHub workflows.                    |
| [AGENTS.md](./AGENTS.md), [IDENTITY.md](./IDENTITY.md), and [SOUL.md](./SOUL.md)                            | Work rules, identity, and character.                                         |
| [automations.yml](./.agent-system/automations.yml)                                                          | Scheduled jobs and their reporting destination.                              |
| [AGENTS.md priorities](./AGENTS.md#priorities) and [USER.md](./USER.md)                                     | Current priorities and operator context.                                     |
| [guidance/](./guidance/)                                                                                    | Instructions for assessment, implementation, PR review, and model selection. |
| [openclaw.patch.json](./openclaw.patch.json)                                                                | Execution, messaging, and memory settings applied during setup.              |
| [setup-agent.yaml](./.agent-system/setup-agent.yaml) and [setup-host.yaml](./.agent-system/setup-host.yaml) | Installation checks and tasks.                                               |

See the [manifest reference](https://github.com/tanaabased/openclaw-agent-system/blob/main/MANIFEST.md)
for options. Private memory stays ignored. Keep credentials, channel state, and
transcripts outside this repository.

## Development

See [Contributing](./CONTRIBUTING.md) for local checks and CI-only examples.

## Security

[Report vulnerabilities privately](./SECURITY.md).

## Support and releases

Bring bugs, tasks, and questions to the
[task queue](https://github.com/tanaabased/emori/issues/new/choose). Tell me what
happened or what needs to work better. See [CHANGELOG.md](./CHANGELOG.md) and
[published releases](https://github.com/tanaabased/emori/releases) for changes.

## Maintainers

- [@emoriwan](https://github.com/emoriwan)
- [@pirog](https://github.com/pirog)

## Contributors

<a href="https://github.com/tanaabased/emori/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=tanaabased/emori" alt="EMORI contributors" />
</a>

Made with [contrib.rocks](https://contrib.rocks).
