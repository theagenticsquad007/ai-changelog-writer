"use client";

import { useState } from "react";

type Format = "keepachangelog" | "blogpost" | "tweet";

const FORMATS: { value: Format; label: string; description: string }[] = [
  {
    value: "keepachangelog",
    label: "Keep a Changelog",
    description: "Structured changelog with Added/Changed/Fixed sections",
  },
  {
    value: "blogpost",
    label: "Blog Post",
    description: "Short release announcement with friendly tone",
  },
  {
    value: "tweet",
    label: "Tweet Thread",
    description: "3–5 tweets to announce on social media",
  },
];

const PLACEHOLDER = `Paste your git diff or commit list here.

Examples:
  git diff v1.2.0..HEAD
  git log v1.2.0..HEAD --oneline
  git log --pretty=format:"%h %s" v1.2.0..HEAD`;

export default function Home() {
  const [input, setInput] = useState("");
  const [format, setFormat] = useState<Format>("keepachangelog");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    if (!input.trim()) {
      setError("Please paste a git diff or commit list first.");
      return;
    }
    setLoading(true);
    setError("");
    setResult("");
    setCopied(false);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input, format }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
      } else {
        setResult(data.result);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const el = document.createElement("textarea");
      el.value = result;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Header */}
      <header className="border-b border-zinc-800 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <span className="text-2xl">📝</span>
          <div>
            <h1 className="text-lg font-semibold leading-none">
              AI Changelog Writer
            </h1>
            <p className="text-xs text-zinc-500 mt-0.5">
              Paste a git diff → get a polished changelog
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        {/* Format selector */}
        <div>
          <label className="block text-sm font-medium text-zinc-400 mb-2">
            Output format
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {FORMATS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFormat(f.value)}
                className={`text-left px-4 py-3 rounded-lg border transition-colors ${
                  format === f.value
                    ? "border-violet-500 bg-violet-500/10 text-violet-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500"
                }`}
              >
                <div className="font-medium text-sm">{f.label}</div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  {f.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Input area */}
        <div>
          <label className="block text-sm font-medium text-zinc-400 mb-2">
            Git diff or commit list
          </label>
          <textarea
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError("");
            }}
            placeholder={PLACEHOLDER}
            rows={12}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 resize-y"
          />
          <p className="text-xs text-zinc-600 mt-1">
            {input.length > 0 ? `${input.length.toLocaleString()} characters` : ""}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-lg border border-red-800 bg-red-950/40 px-4 py-3 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* Generate button */}
        <button
          onClick={handleGenerate}
          disabled={loading}
          className="w-full sm:w-auto px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-violet-800 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors flex items-center gap-2"
        >
          {loading ? (
            <>
              <svg
                className="animate-spin h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8H4z"
                />
              </svg>
              Generating…
            </>
          ) : (
            <>✨ Generate changelog</>
          )}
        </button>

        {/* Result */}
        {result && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-zinc-400">
                Result
              </label>
              <button
                onClick={handleCopy}
                className={`text-xs px-3 py-1.5 rounded-md border transition-colors font-medium ${
                  copied
                    ? "border-green-700 bg-green-900/40 text-green-400"
                    : "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-500"
                }`}
              >
                {copied ? "✓ Copied!" : "Copy"}
              </button>
            </div>
            <pre className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-4 text-sm text-zinc-200 overflow-auto whitespace-pre-wrap font-mono leading-relaxed">
              {result}
            </pre>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800 px-6 py-4 mt-12">
        <div className="max-w-4xl mx-auto text-xs text-zinc-600 text-center">
          Powered by Claude · No data stored
        </div>
      </footer>
    </div>
  );
}
