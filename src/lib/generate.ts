// ─── LLM-based Demo Script Generation ────────────────────────────────────────
// This module takes parsed doc pages, sends them to Gemini with a structured
// prompt, and parses the JSON response into a typed DemoScript.

import { GoogleGenAI } from "@google/genai";
import { v4 as uuidv4 } from "uuid";
import type { DemoScript, DemoStep } from "./schema";
import { TAG_CONFLICT, TAG_KEY_FEAT, TAG_NO_ACTION } from "./schema";
import type { MockDocPage } from "./mock-docs";

// ─── Prompt ──────────────────────────────────────────────────────────────────

function buildPrompt(docs: MockDocPage[]): string {
  const docBlocks = docs
    .map(
      (d, i) =>
        `=== DOC ${i + 1}: ${d.title} ===\nURL: ${d.url}\n\n${d.content}`
    )
    .join("\n\n");

  return `You are a product demo writer for a B2B SaaS company. 
Your job is to convert product documentation into a structured, ordered demo script 
that an AI agent will execute live in front of a prospect.

DOCUMENTATION TO PROCESS:
${docBlocks}

INSTRUCTIONS:
1. Create 8-12 demo steps from the documentation above.
2. Order them as a logical demo flow: start with the value proposition / overview, 
   build through key features, end with a call to action.
3. For each step, extract:
   - title: short (5-8 words) step headline
   - talking_point: 2-4 sentences the agent says to the prospect. Natural, confident, benefit-focused.
   - action: what the agent does in the UI (type must be one of: navigate, click, highlight, scroll, type, show, wait)
   - source: which doc URL and section this step came from, plus the raw excerpt
   - anticipated_questions: 1-3 questions a prospect might ask during this step
   - duration_estimate_seconds: realistic estimate (15-90 seconds per step)
   - tags: include "key-feature" for the 2-3 most important steps

EDGE CASE RULES (you MUST handle these):
- If a documentation section has no clear UI action (e.g. it's a conceptual explainer), 
  set action.type to "show" and add the tag "no-action".
- If two doc pages have conflicting information about the same feature, keep both steps 
  but add the tag "⚠️-conflict" to both and note the conflict in the talking_point.
- Never invent features not in the docs. If you don't have enough info, create fewer steps.

OUTPUT FORMAT:
Respond with ONLY a valid JSON array of step objects. No markdown, no explanation.
Each step object must have exactly these fields:
{
  "title": string,
  "talking_point": string,
  "action": {
    "type": "navigate" | "click" | "highlight" | "scroll" | "type" | "show" | "wait",
    "target": string,
    "description": string
  },
  "source": {
    "url": string,
    "section": string,
    "excerpt": string
  },
  "anticipated_questions": string[],
  "duration_estimate_seconds": number,
  "tags": string[]
}`;
}

// ─── Parser ───────────────────────────────────────────────────────────────────

function parseSteps(
  raw: string,
  docs: MockDocPage[]
): { steps: DemoStep[]; parseError: string | null } {
  // Strip any accidental markdown fences
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let parsed: unknown[];
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { steps: [], parseError: `JSON parse failed: ${cleaned.slice(0, 200)}` };
  }

  if (!Array.isArray(parsed)) {
    return { steps: [], parseError: "LLM returned non-array JSON" };
  }

  const steps: DemoStep[] = (parsed as Record<string, unknown>[]).map(
    (raw, idx) => ({
      id: uuidv4(),
      order: idx + 1,
      title: String(raw.title ?? "Untitled Step"),
      talking_point: String(raw.talking_point ?? ""),
      action: {
        type: (raw.action as Record<string, unknown>)?.type as DemoStep["action"]["type"] ?? "show",
        target: String((raw.action as Record<string, unknown>)?.target ?? ""),
        description: String((raw.action as Record<string, unknown>)?.description ?? ""),
      },
      source: {
        url: String((raw.source as Record<string, unknown>)?.url ?? docs[0]?.url ?? ""),
        section: String((raw.source as Record<string, unknown>)?.section ?? ""),
        excerpt: String((raw.source as Record<string, unknown>)?.excerpt ?? ""),
      },
      anticipated_questions: Array.isArray(raw.anticipated_questions)
        ? (raw.anticipated_questions as string[]).map(String)
        : [],
      duration_estimate_seconds:
        typeof raw.duration_estimate_seconds === "number"
          ? raw.duration_estimate_seconds
          : 30,
      tags: Array.isArray(raw.tags) ? (raw.tags as string[]).map(String) : [],
    })
  );

  return { steps, parseError: null };
}

// ─── Main Generate Function ───────────────────────────────────────────────────

export interface GenerateResult {
  script: DemoScript;
  error?: string;
}

export async function generateDemoScript(
  docs: MockDocPage[],
  apiKey: string,
  scriptTitle?: string
): Promise<GenerateResult> {
  const ai = new GoogleGenAI({ apiKey });

  const prompt = buildPrompt(docs);

  let rawText = "";
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
    });
    rawText = response.text ?? "";
  } catch (err) {
    return {
      script: buildEmptyScript(docs, scriptTitle),
      error: `Gemini API error: ${String(err)}`,
    };
  }

  const { steps, parseError } = parseSteps(rawText, docs);

  if (parseError || steps.length === 0) {
    return {
      script: buildEmptyScript(docs, scriptTitle),
      error: parseError ?? "LLM returned zero steps",
    };
  }

  const now = new Date().toISOString();
  const script: DemoScript = {
    id: uuidv4(),
    title: scriptTitle ?? "Product Demo Script",
    product: "AcmeSaaS",
    created_at: now,
    updated_at: now,
    metadata: {
      sources: docs.map((d) => ({
        url: d.url,
        title: d.title,
        scraped_at: d.scraped_at,
      })),
      generated_by: "gemini-3.6-flash",
      schema_version: "1.0",
    },
    steps,
  };

  return { script };
}

function buildEmptyScript(docs: MockDocPage[], title?: string): DemoScript {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    title: title ?? "Product Demo Script",
    product: "AcmeSaaS",
    created_at: now,
    updated_at: now,
    metadata: {
      sources: docs.map((d) => ({
        url: d.url,
        title: d.title,
        scraped_at: d.scraped_at,
      })),
      generated_by: "gemini-3.6-flash",
      schema_version: "1.0",
    },
    steps: [],
  };
}

// ─── Re-export tag constants so consumers don't need to import schema ────────
export { TAG_CONFLICT, TAG_KEY_FEAT, TAG_NO_ACTION };
