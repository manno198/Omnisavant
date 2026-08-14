// ─── DemoScript Data Model ───────────────────────────────────────────────────
// This is the canonical schema. An agent runtime would consume this JSON
// directly: iterate over steps in order, dispatch each action, speak the
// talking_point, and be ready to answer anticipated_questions.

export type ActionType =
  | "navigate"  // go to a URL or named screen
  | "click"     // click a UI element
  | "highlight" // visually highlight an element
  | "scroll"    // scroll to a section
  | "type"      // type into an input
  | "show"      // reveal / open a panel or modal
  | "wait";     // pause / wait for user action

export interface StepAction {
  type: ActionType;
  /** CSS selector, URL, or human-readable target description */
  target: string;
  /** One-sentence plain-English description of what the agent does */
  description: string;
}

export interface StepSource {
  url: string;
  /** Heading / section within the page */
  section: string;
  /** Raw excerpt from the doc that this step was derived from */
  excerpt: string;
}

export interface DemoStep {
  id: string;
  /** 1-based display order */
  order: number;
  /** Short title shown in the sidebar / step list */
  title: string;
  /** Verbatim speech the agent delivers to the prospect */
  talking_point: string;
  action: StepAction;
  source: StepSource;
  /** Questions a prospect is likely to ask during this step */
  anticipated_questions: string[];
  /** Estimated time this step takes in seconds */
  duration_estimate_seconds: number;
  /** Free-form tags e.g. ["⚠️-conflict", "no-action", "key-feature"] */
  tags: string[];
}

export interface ScriptMetadata {
  /** Original documentation sources */
  sources: Array<{ url: string; title: string; scraped_at: string }>;
  generated_by: string;
  /** Semantic version of the script schema */
  schema_version: string;
}

export interface DemoScript {
  id: string;
  title: string;
  /** Product / company name being demoed */
  product: string;
  created_at: string;
  updated_at: string;
  metadata: ScriptMetadata;
  steps: DemoStep[];
}

// ─── Edge-case flags (surfaced as tags) ──────────────────────────────────────
export const TAG_NO_ACTION = "no-action";      // doc had no clear UI action
export const TAG_CONFLICT  = "⚠️-conflict";    // info conflicts with another source
export const TAG_KEY_FEAT  = "key-feature";    // highlighted as a core selling point
