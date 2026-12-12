# Voice Code Tour

A voice agent that gives you a spoken tour of any public GitHub repository, and drives the screen while it talks: it opens files, reads them, searches the code and highlights the exact lines it is explaining.

Built with [ElevenAgents](https://elevenlabs.io/docs/agents-platform/overview) client tools, the [`@elevenlabs/react`](https://www.npmjs.com/package/@elevenlabs/react) SDK and Next.js. The agent is defined as code and managed with the [ElevenLabs CLI](https://www.npmjs.com/package/@elevenlabs/cli).

The code tour is just the example. The pattern is the point: **a voice agent that can drive your app's UI**. It works the same way for onboarding flows, support agents, or any app where the agent should show, not just tell.

## How it works

```mermaid
flowchart LR
  subgraph Browser["Browser · Next.js app"]
    UI["File tree + code viewer"]
    Tools["Client tool handlers<br/>components/tour-tools.tsx"]
  end
  Server["Next.js server<br/>/api/conversation-token<br/>/api/repo"]
  Agent["ElevenAgents<br/>Voice Code Tour agent"]
  EL["ElevenLabs API"]
  GH["GitHub"]

  Server -->|"API key → conversation token"| EL
  Server -->|"repository files"| GH
  Browser <-->|"voice over WebRTC"| Agent
  Agent -->|"calls a tool by name"| Tools
  Tools -->|"updates"| UI
  Tools -.->|"returns data (data tools only)"| Agent
```

1. The app loads a public repository through `/api/repo` and keeps its text files in memory.
2. `/api/conversation-token` trades your API key for a short-lived conversation token, so the key never reaches the browser.
3. The browser starts a voice session with that token. It passes the repository name and file tree to the agent as dynamic variables.
4. When the agent wants to show something, it calls a **client tool**. The tool is a function that runs in the browser.

### Two kinds of client tools

| Tool | Kind | `expects_response` | What it does |
|---|---|---|---|
| `open_file` | UI tool | `false` | Opens a file in the code viewer |
| `highlight_lines` | UI tool | `false` | Highlights a line range and scrolls to it |
| `read_file` | Data tool | `true` | Returns the file's content, with line numbers |
| `search_code` | Data tool | `true` | Returns `path:line: text` for every match |

- **UI tools** change the screen. The agent fires them and keeps talking (fire and forget).
- **Data tools** give the agent knowledge. The agent waits, and whatever the handler returns becomes part of its context.

The whole browser side is one file, [`components/tour-tools.tsx`](components/tour-tools.tsx). Each tool is a single `useConversationClientTool(name, handler)` hook.

## Quick start

You need Node.js 20.9 or newer and an [ElevenLabs API key](https://elevenlabs.io/app/settings/api-keys).

```bash
git clone <this repo>
cd voice-code-tour
npm install
cp .env.example .env.local
```

Fill in `.env.local`:

| Variable | Required | What it is |
|---|---|---|
| `ELEVENLABS_API_KEY` | yes | Your ElevenLabs API key |
| `ELEVENLABS_AGENT_ID` | yes | The agent you create in the next step |
| `GITHUB_TOKEN` | no | Raises the GitHub API limit from 60 to 5,000 requests an hour. A [fine-grained token](https://github.com/settings/personal-access-tokens/new) with public repository access and no permissions is enough. |

### Create your own agent

The agent and its tools live in [`agent/`](agent). The IDs in `agent/agents.json` and `agent/tools.json` belong to my workspace, so create your own copies:

1. In `agent/tools.json` and `agent/agents.json`, delete the `id` fields (and `branch_id` / `version_id`).
2. From `agent/`, with your API key in the environment, push the tools:
   ```bash
   cd agent
   set -a && . ../.env.local && set +a
   npx elevenlabs tools push
   ```
3. Copy the new tool IDs into `tool_ids` in [`agent/agent_configs/voice-code-tour.yaml`](agent/agent_configs/voice-code-tour.yaml).
4. Push the agent, then put its ID in `.env.local` as `ELEVENLABS_AGENT_ID`:
   ```bash
   npx elevenlabs agents push
   ```

### Run it

```bash
npm run dev
```

Open http://localhost:3000, load a repository (the default is `elevenlabs/elevenlabs-nextjs-starter`), click **Start tour** and allow the microphone. Then try:

- "Give me the big picture."
- "Where's the API key handled?"
- Ask anything in Turkish. The agent switches language.

The right-hand panel logs every client tool call, with its parameters and whether the agent waited for a response.

## Build it step by step

Every step of the build is a git tag. Check one out to see the app at that point:

```bash
git checkout step-4
```

| Tag | What it adds |
|---|---|
| `step-1` | Three-pane layout: file tree, code viewer, voice panel |
| `step-2` | Load a public GitHub repository |
| `step-3` | Connect to the agent with a conversation token |
| `step-4` | UI client tools: `open_file`, `highlight_lines` |
| `step-5` | Data client tools: `read_file`, `search_code` |
| `step-6` | Tool call debug panel, syntax highlighting, cached repository loading |

## The agent, as code

```
agent/
├── agent_configs/voice-code-tour.yaml   # prompt, model, voice, tools, languages
├── tool_configs/*.json                   # one JSON schema per client tool
├── agents.json                           # which config belongs to which agent ID
└── tools.json                            # which config belongs to which tool ID
```

Useful commands (run them from `agent/`):

```bash
npx elevenlabs agents push --dry-run   # validate without sending
npx elevenlabs agents push             # update the agent
npx elevenlabs tools push              # update the tools
npx elevenlabs tools diagram read_file # shows "waits for a response · timeout 10s"
```

The agent uses Eleven Realtime (`realtime_model: eleven_realtime_v1_max`). The `llm` field is only a fallback for when Realtime is off.

### Try it: flip one flag

To see why data tools must wait for a response:

1. In `agent/tool_configs/read_file.json` and `search_code.json`, set `"expects_response": false` and run `npx elevenlabs tools push`. Turn off both: search results contain line numbers too.
2. Ask: "Highlight the API entry point for me." The agent never receives the file, but it still answers with confidence and guesses the line numbers. The debug panel badge switches to **fire and forget** on its own, because it reads the same JSON file.
3. Set both back to `true` and push again. Now the agent reads the file first and highlights the right lines.

## What I learned

- **Number the lines you return.** Models are bad at counting lines. `read_file` returns `12: const x = 1` for each line, so `highlight_lines` gets exact numbers. See [`lib/code-text.ts`](lib/code-text.ts).
- **Treat tool parameters as untrusted input.** They come from a language model. The handlers convert them with `String()` and `Number()` and ignore paths that aren't in the repository.
- **Let the agent fill the gap.** A tool call takes about 1.5 to 2.5 seconds. The prompt allows a few words ("Let me look.") before a tool call, instead of silence or a full sentence about what it is going to do.
- **Switch language before answering.** Without that rule, the agent answered in Turkish with the English voice settings, then answered again after the switch. The prompt now says: call `language_detection` first, then answer once.
- **Keep highlights small.** Without a limit, the agent highlighted almost a whole file. The prompt now asks for the 3 to 12 lines that matter.

## Developer experience notes

Things I ran into while building this, in case they help someone else:

- `elevenlabs tools add --config-path <file>` overwrote my existing tool config with a blank template (no parameters, `expects_response: false`). I had to rewrite the file and run `tools push`.
- The CLI's agent template defaults to `gemini-2.5-flash`, which is deprecated.
- A voice from the Voice Library returned `voice_not_found` until it was added to the workspace. This repo uses a default voice, so it works in any account.
- The typed form of `useConversationClientTool<Tools>(...)` from the JSDoc doesn't compile in `@elevenlabs/react` 1.26.3 ("does not satisfy the constraint ClientTools"). Untyped handlers with explicit conversion work.
- `agents add --from-file` writes a normalized copy of the config without comments. I kept the commented file and pointed `agents.json` at it.

## Cost

One minute of conversation costs about 650 credits with Eleven Realtime v1 Max. Sessions are capped at 5 minutes (`max_duration_seconds: 300`).
