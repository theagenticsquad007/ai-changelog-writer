import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

// Support both direct Anthropic and OpenRouter (for local dev / fallback)
function makeClient(): { provider: "anthropic" | "openrouter" } & (
  | { provider: "anthropic"; client: Anthropic }
  | { provider: "openrouter"; client: OpenAI }
) {
  if (process.env.ANTHROPIC_API_KEY) {
    return {
      provider: "anthropic",
      client: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }),
    };
  }
  if (process.env.OPENROUTER_API_KEY) {
    return {
      provider: "openrouter",
      client: new OpenAI({
        baseURL: "https://openrouter.ai/api/v1",
        apiKey: process.env.OPENROUTER_API_KEY,
      }),
    };
  }
  throw new Error("No AI API key configured.");
}

const FORMAT_PROMPTS: Record<string, string> = {
  keepachangelog: `Generate a changelog entry in the Keep a Changelog format (https://keepachangelog.com).
Use sections like ### Added, ### Changed, ### Fixed, ### Removed, ### Deprecated, ### Security as appropriate.
Start with a version header like ## [Unreleased] - YYYY-MM-DD if date is known, otherwise ## [Unreleased].
Be concise and user-focused. Do not include implementation details.`,

  blogpost: `Write a short release blog post (3–5 paragraphs) announcing these changes.
Use an engaging title, a friendly tone, and highlight the most important improvements for users.
Focus on benefits and impact, not technical implementation. Include a brief intro and closing call to action.`,

  tweet: `Write a tweet thread (3–5 tweets) announcing these changes.
Each tweet should be under 280 characters, numbered (1/N, 2/N, etc.).
Start with the most exciting change. Be energetic and developer-friendly. Use emojis sparingly.`,
};

// Simple in-memory rate limiting (per-instance, resets on restart/deploy)
const rateLimit = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimit.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT) return false;
  entry.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (!checkRateLimit(ip)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment and try again." },
      { status: 429 }
    );
  }

  let body: { input?: string; format?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const { input, format } = body;

  if (!input || typeof input !== "string" || input.trim().length === 0) {
    return NextResponse.json(
      { error: "Please provide a git diff or commit list." },
      { status: 400 }
    );
  }

  if (input.length > 50_000) {
    return NextResponse.json(
      {
        error:
          "Input too large. Please provide a shorter diff or commit list.",
      },
      { status: 400 }
    );
  }

  const fmt = format && FORMAT_PROMPTS[format] ? format : "keepachangelog";
  const formatPrompt = FORMAT_PROMPTS[fmt];

  const systemPrompt = `You are an expert technical writer who turns git diffs and commit messages into polished, human-readable changelog content.

${formatPrompt}

Rules:
- Only describe changes visible in the input. Do not invent features.
- Group related changes together.
- Use plain English, not jargon-heavy commit message style.
- Omit trivial changes (whitespace, typos in comments, dependency patch bumps) unless they matter.
- Output only the changelog content, no preamble or explanation.`;

  const userContent = `Here is the git diff / commit list:\n\n${input.trim()}`;

  try {
    const ctx = makeClient();

    let text = "";

    if (ctx.provider === "anthropic") {
      const message = await ctx.client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 1024,
        system: systemPrompt,
        messages: [{ role: "user", content: userContent }],
      });
      text =
        message.content[0].type === "text" ? message.content[0].text : "";
    } else {
      const completion = await ctx.client.chat.completions.create({
        model: "anthropic/claude-sonnet-4-6",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userContent },
        ],
      });
      text = completion.choices[0]?.message?.content ?? "";
    }

    return NextResponse.json({ result: text });
  } catch (err) {
    console.error("AI API error:", err);
    return NextResponse.json(
      { error: "Failed to generate changelog. Please try again." },
      { status: 502 }
    );
  }
}
