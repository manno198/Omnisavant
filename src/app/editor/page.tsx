"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { v4 as uuidv4 } from "uuid";
import type { DemoScript, DemoStep } from "@/lib/schema";
import { useStoredScriptRaw, writeStoredScript } from "@/lib/session-script";
import ScriptStep from "@/components/ScriptStep";
import styles from "./page.module.css";

const BLANK_STEP = (): DemoStep => ({
  id: uuidv4(),
  order: 0,
  title: "New Step",
  talking_point: "Describe what the agent should say here.",
  action: {
    type: "navigate",
    target: "/",
    description: "Navigate to the relevant screen",
  },
  source: {
    url: "",
    section: "Manual",
    excerpt: "",
  },
  anticipated_questions: [],
  duration_estimate_seconds: 30,
  tags: [],
});

export default function EditorPage() {
  const router = useRouter();

  // sessionStorage is the single source of truth: reads are reactive via
  // useSyncExternalStore, and every mutation below writes straight back to
  // it (writeStoredScript) from the event handler that caused it, rather
  // than via a separate local-state-plus-debounced-effect layer.
  const storedRaw = useStoredScriptRaw();
  const script = useMemo<DemoScript | null>(() => {
    if (!storedRaw) return null;
    try {
      return JSON.parse(storedRaw);
    } catch {
      return null;
    }
  }, [storedRaw]);

  const [draggingIdx, setDraggingIdx]  = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx]  = useState<number | null>(null);
  const [saved, setSaved]         = useState(false);
  const savedHideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Persist a new version of the script and flash the "Saved" indicator.
  function persist(next: DemoScript) {
    writeStoredScript({ ...next, updated_at: new Date().toISOString() });
    setSaved(true);
    if (savedHideTimer.current) clearTimeout(savedHideTimer.current);
    savedHideTimer.current = setTimeout(() => setSaved(false), 2000);
  }

  // Recompute order numbers after every mutation
  function normalizeOrder(steps: DemoStep[]): DemoStep[] {
    return steps.map((s, i) => ({ ...s, order: i + 1 }));
  }

  function updateStep(idx: number, updated: DemoStep) {
    if (!script) return;
    const steps = [...script.steps];
    steps[idx] = updated;
    persist({ ...script, steps: normalizeOrder(steps) });
  }

  function deleteStep(idx: number) {
    if (!script) return;
    const steps = script.steps.filter((_, i) => i !== idx);
    persist({ ...script, steps: normalizeOrder(steps) });
  }

  function addStep() {
    if (!script) return;
    const blank = BLANK_STEP();
    const steps = normalizeOrder([...script.steps, blank]);
    persist({ ...script, steps });
  }

  function moveStep(idx: number, dir: -1 | 1) {
    if (!script) return;
    const steps = [...script.steps];
    const target = idx + dir;
    if (target < 0 || target >= steps.length) return;
    [steps[idx], steps[target]] = [steps[target], steps[idx]];
    persist({ ...script, steps: normalizeOrder(steps) });
  }

  // ── Drag & Drop ────────────────────────────────────────────────────────────
  function handleDragStart(idx: number) {
    setDraggingIdx(idx);
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    setDragOverIdx(idx);
  }

  function handleDrop(idx: number) {
    if (!script || draggingIdx === null || draggingIdx === idx) {
      setDraggingIdx(null);
      setDragOverIdx(null);
      return;
    }
    const steps = [...script.steps];
    const [moved] = steps.splice(draggingIdx, 1);
    steps.splice(idx, 0, moved);
    persist({ ...script, steps: normalizeOrder(steps) });
    setDraggingIdx(null);
    setDragOverIdx(null);
  }

  // ── Export ─────────────────────────────────────────────────────────────────
  function exportJSON() {
    if (!script) return;
    const blob = new Blob([JSON.stringify(script, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `demo-script-${script.id.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── Total duration ─────────────────────────────────────────────────────────
  const totalSec = script?.steps.reduce((s, step) => s + step.duration_estimate_seconds, 0) ?? 0;
  const totalMin = Math.ceil(totalSec / 60);

  if (!script) {
    return (
      <main className={styles.emptyState}>
        <div className={styles.emptyCard}>
          <span className={styles.emptyIcon}>📋</span>
          <h1 className={styles.emptyTitle}>No script found</h1>
          <p className="text-muted">Go back and generate one first.</p>
          <button className="btn btn-primary" onClick={() => router.push("/")}>
            ← Back to Builder
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      {/* ── Top nav ── */}
      <header className={styles.nav}>
        <button
          id="back-to-home"
          className="btn btn-ghost btn-sm"
          onClick={() => router.push("/")}
        >
          ← Builder
        </button>

        <div className={styles.navCenter}>
          <span className={styles.navTitle}>{script.title}</span>
          <span className={`${styles.navMeta} text-muted text-xs`}>
            {script.steps.length} steps · ~{totalMin} min · {script.product}
          </span>
        </div>

        <div className={styles.navActions}>
          {saved && (
            <span className={`${styles.savedBadge} anim-fade-in`}>✓ Saved</span>
          )}
          <button
            id="preview-btn"
            className="btn btn-ghost btn-sm"
            onClick={() => router.push("/preview")}
          >
            ▶ Preview
          </button>
          <button
            id="export-btn"
            className="btn btn-primary btn-sm"
            onClick={exportJSON}
          >
            ↓ Export JSON
          </button>
        </div>
      </header>

      <div className={styles.layout}>
        {/* ── Sidebar: step list ── */}
        <aside className={styles.sidebar}>
          <p className={styles.sidebarLabel}>Steps</p>
          <nav className={styles.stepNav}>
            {script.steps.map((step) => (
              <a
                key={step.id}
                href={`#step-${step.id}`}
                className={styles.stepNavItem}
              >
                <span className={styles.stepNavNum}>{step.order}</span>
                <span className={styles.stepNavTitle}>{step.title}</span>
              </a>
            ))}
          </nav>

          {/* Sources */}
          <p className={`${styles.sidebarLabel} ${styles.sidebarLabelMargin}`}>Sources</p>
          <div className={styles.sourceList}>
            {script.metadata.sources.map((src, i) => (
              <div key={i} className={styles.sourceItem}>
                <span className={styles.sourceItemDot} />
                <span className={styles.sourceItemTitle}>{src.title}</span>
              </div>
            ))}
          </div>
        </aside>

        {/* ── Main: steps ── */}
        <section className={styles.stepsPane}>
          <div className={styles.stepsHeader}>
            <h1 className={styles.stepsTitle}>Script Editor</h1>
            <button
              id="add-step-btn"
              className="btn btn-ghost btn-sm"
              onClick={addStep}
            >
              + Add Step
            </button>
          </div>

          <div className={styles.stepsList}>
            {script.steps.length === 0 && (
              <div className={styles.emptySteps}>
                <p>No steps yet — click <strong>+ Add Step</strong> or go back to regenerate.</p>
              </div>
            )}
            {script.steps.map((step, i) => (
              <ScriptStep
                key={step.id}
                step={step}
                index={i}
                total={script.steps.length}
                onChange={(updated) => updateStep(i, updated)}
                onDelete={() => deleteStep(i)}
                onMoveUp={() => moveStep(i, -1)}
                onMoveDown={() => moveStep(i, 1)}
                onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; handleDragStart(i); }}
                onDragOver={(e) => handleDragOver(e, i)}
                onDrop={() => handleDrop(i)}
                dragging={draggingIdx === i}
                dragOver={dragOverIdx === i}
              />
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
