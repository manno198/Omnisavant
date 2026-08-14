"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

const DOC_OPTIONS = [
  { label: "Getting Started – Overview", url: "docs.acmesaas.com/getting-started/overview" },
  { label: "Deal Risk & AI Insights", url: "docs.acmesaas.com/features/deal-risk" },
  { label: "Revenue Forecasting", url: "docs.acmesaas.com/features/forecasting" },
  { label: "CRM Integrations", url: "docs.acmesaas.com/integrations/crm" },
  { label: "Team & Admin Settings", url: "docs.acmesaas.com/admin/team-settings" },
];

export default function HomePage() {
  const router = useRouter();

  const [apiKey, setApiKey] = useState("");
  const [title, setTitle] = useState("AcmeSaaS Product Demo");
  const [selected, setSelected] = useState<number[]>([0, 1, 2, 3, 4]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function toggleDoc(idx: number) {
    setSelected((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }

  async function handleGenerate() {
    if (!apiKey.trim()) {
      setError("Please enter your Gemini API key.");
      return;
    }
    if (selected.length === 0) {
      setError("Select at least one documentation page.");
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ docIndices: selected, title, apiKey }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Generation failed");
        setLoading(false);
        return;
      }

      // Persist in sessionStorage so the editor page can read it
      sessionStorage.setItem("demoScript", JSON.stringify(data.script));
      router.push("/editor");
    } catch {
      setError("Network error — is the dev server running?");
      setLoading(false);
    }
  }

  return (
    <main className={styles.main}>
      {/* ── Header ── */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className={styles.logoIcon}>_-_</span>
          <span>Demo Script Builder</span>
        </div>
        <span className={styles.logoSub}>Omnisavant · Exercise</span>
      </header>

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroEyebrow}>AI-Powered</div>
        <h1 className={styles.heroTitle}>
          Turn docs into a&nbsp;
          <span className={styles.heroAccent}>live demo script</span>
        </h1>
        <p className={styles.heroSub}>
          Select documentation pages, hit Generate, and get a structured step-by-step
          agent script you can edit, reorder, and step through before it goes live.
        </p>
      </section>

      {/* ── Build card ── */}
      <div className={styles.buildCard}>
        {/* Step 1 — API key */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.stepBadge}>1</span>
            <h2 className={styles.sectionTitle}>Gemini API Key</h2>
          </div>
          <p className={styles.sectionDesc}>
            Used server-side only. Get a free key at{" "}
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener">
              aistudio.google.com
            </a>
            .
          </p>
          <div className="input-group">
            <input
              id="api-key"
              type="password"
              className="input"
              placeholder="AIza…"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        <hr className="divider" />

        {/* Step 2 — Script title */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.stepBadge}>2</span>
            <h2 className={styles.sectionTitle}>Script Title</h2>
          </div>
          <div className="input-group">
            <input
              id="script-title"
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
        </div>

        <hr className="divider" />

        {/* Step 3 — Doc selection */}
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <span className={styles.stepBadge}>3</span>
            <h2 className={styles.sectionTitle}>Documentation Pages</h2>
          </div>
          <p className={styles.sectionDesc}>
            Mock pages simulating a scraped customer knowledge base (AcmeSaaS — a fictional
            B2B revenue intelligence product). Select which pages to include.
          </p>
          <div className={styles.docList}>
            {DOC_OPTIONS.map((doc, i) => (
              <label key={i} className={`${styles.docItem} ${selected.includes(i) ? styles.docItemSelected : ""}`}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={selected.includes(i)}
                  onChange={() => toggleDoc(i)}
                />
                <div className={styles.docInfo}>
                  <span className={styles.docTitle}>{doc.label}</span>
                  <span className={`${styles.docUrl} font-mono text-xs text-muted`}>{doc.url}</span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className={styles.errorBox} role="alert">
            <span>⚠️</span> {error}
          </div>
        )}

        {/* Generate button */}
        <button
          id="generate-btn"
          className={`btn btn-primary btn-lg ${styles.generateBtn}`}
          onClick={handleGenerate}
          disabled={loading}
        >
          {loading ? (
            <>
              <span className={styles.spinner} /> Generating…
            </>
          ) : (
            <>
              <span>/</span> Generate Demo Script
            </>
          )}
        </button>

        {loading && (
          <p className={`text-sm text-muted ${styles.loadingHint}`}>
            Calling Gemini 3.6 Flash — usually takes 5–15 seconds…
          </p>
        )}
      </div>

      {/* ── Schema preview ── */}
      <div className={styles.schemaSection}>
        <h2 className={styles.schemaTitleText}>Output Schema</h2>
        <p className={`text-sm text-muted ${styles.schemaDesc}`}>
          Each generated script is stored as clean JSON. An agent runtime would
          iterate over <code>steps[]</code> in order, dispatch <code>action</code>,
          speak <code>talking_point</code>, and handle <code>anticipated_questions</code>.
        </p>
        <pre className={styles.schemaCode}>{SCHEMA_PREVIEW}</pre>
      </div>
    </main>
  );
}

const SCHEMA_PREVIEW = `{
  "id": "uuid",
  "title": "AcmeSaaS Product Demo",
  "product": "AcmeSaaS",
  "created_at": "2024-01-15T10:00:00Z",
  "metadata": {
    "sources": [{ "url": "…", "title": "…" }],
    "generated_by": "gemini-3.6-flash",
    "schema_version": "1.0"
  },
  "steps": [
    {
      "id": "uuid",
      "order": 1,
      "title": "Introduce the Platform",
      "talking_point": "AcmeSaaS gives your team…",
      "action": {
        "type": "navigate",
        "target": "/dashboard",
        "description": "Navigate to the main dashboard"
      },
      "source": {
        "url": "https://docs.acmesaas.com/…",
        "section": "Key Concepts",
        "excerpt": "AcmeSaaS is a revenue intelligence…"
      },
      "anticipated_questions": ["How does this differ from Clari?"],
      "duration_estimate_seconds": 45,
      "tags": ["key-feature"]
    }
  ]
}`;
