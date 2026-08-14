// POST /api/generate
// Body: { docIndices?: number[]; title?: string; apiKey?: string }
// apiKey is optional if a server-side GEMINI_API_KEY env var is set.
// Returns: { script: DemoScript } | { error: string }

import { NextRequest, NextResponse } from "next/server";
import { generateDemoScript } from "@/lib/generate";
import { MOCK_DOCS } from "@/lib/mock-docs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { docIndices, title, apiKey: bodyApiKey } = body as {
      docIndices?: number[];
      title?: string;
      apiKey?: string;
    };

    // Prefer a key typed into the UI for this request; fall back to a
    // server-side GEMINI_API_KEY env var so a deployment can skip the
    // per-request prompt. The key never leaves the server either way.
    const apiKey =
      bodyApiKey && bodyApiKey.trim() !== ""
        ? bodyApiKey.trim()
        : process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "A valid Gemini API key is required." },
        { status: 400 }
      );
    }

    // Select which mock docs to use (default: all)
    const selectedDocs =
      Array.isArray(docIndices) && docIndices.length > 0
        ? docIndices
            .filter((i) => i >= 0 && i < MOCK_DOCS.length)
            .map((i) => MOCK_DOCS[i])
        : MOCK_DOCS;

    if (selectedDocs.length === 0) {
      return NextResponse.json(
        { error: "No valid documentation pages selected." },
        { status: 400 }
      );
    }

    const result = await generateDemoScript(selectedDocs, apiKey, title);

    if (result.error && result.script.steps.length === 0) {
      return NextResponse.json({ error: result.error }, { status: 502 });
    }

    // Return the script even if there was a partial error (e.g. parse warning)
    return NextResponse.json({
      script: result.script,
      ...(result.error ? { warning: result.error } : {}),
    });
  } catch (err) {
    console.error("/api/generate error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
