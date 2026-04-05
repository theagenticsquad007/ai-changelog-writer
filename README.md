# AI Changelog Writer

Paste a git diff or list of commits → Claude generates a polished, human-readable changelog entry. One-click copy.

**Output formats:** Keep a Changelog · Blog Post · Tweet Thread

---

## Deploy to Vercel (one click)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftheagenticsquad007%2Fai-changelog-writer&env=ANTHROPIC_API_KEY&envDescription=Your%20Anthropic%20API%20key%20(from%20console.anthropic.com)&envLink=https%3A%2F%2Fconsole.anthropic.com%2Fsettings%2Fkeys&project-name=ai-changelog-writer&repository-name=ai-changelog-writer)

1. Click the button above
2. Sign in to Vercel (free account works)
3. Enter your `ANTHROPIC_API_KEY` when prompted
4. Click Deploy — live in ~60 seconds

Get an Anthropic API key at [console.anthropic.com/settings/keys](https://console.anthropic.com/settings/keys).

---

## Local development

```bash
cp .env.local.example .env.local   # add your ANTHROPIC_API_KEY
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Anthropic API key for Claude |
| `OPENROUTER_API_KEY` | Optional | OpenRouter fallback key |
