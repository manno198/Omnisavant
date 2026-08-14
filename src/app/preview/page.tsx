"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import type { DemoScript, ActionType } from "@/lib/schema";
import { useStoredScriptRaw } from "@/lib/session-script";
import styles from "./page.module.css";

const ACTION_ICONS: Record<ActionType, string> = {
  navigate:  "🧭",
  click:     "👆",
  highlight: "✨",
  scroll:    "📜",
  type:      "⌨️",
  show:      "👁️",
  wait:      "⏳",
};

export default function PreviewPage() {
  const router = useRouter();
  const raw = useStoredScriptRaw();
  const script = useMemo<DemoScript | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }, [raw]);
  const [current, setCurrent] = useState(0);
  const [started, setStarted] = useState(false);

  if (!script || script.steps.length === 0) {
    return (
      <main className={styles.emptyState}>
        <div className={styles.emptyCard}>
          <span className={styles.emptyIcon}>🎬</span>
          <h1>Nothing to preview</h1>
          <p className="text-muted">Build and generate a script first.</p>
          <button className="btn btn-primary" onClick={() => router.push("/")}>
            ← Builder
          </button>
        </div>
      </main>
    );
  }

  const step = script.steps[current];
  const isFirst = current === 0;
  const isLast  = current === script.steps.length - 1;
  const progress =
    script.steps.length <= 1 ? 100 : (current / (script.steps.length - 1)) * 100;

  const totalSec = script.steps.reduce((s, st) => s + st.duration_estimate_seconds, 0);
  const remainingSec = script.steps
    .slice(current)
    .reduce((s, st) => s + st.duration_estimate_seconds, 0);

  function formatTime(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  }

  if (!started) {
    return (
      <main className={styles.splashMain}>
        <div className={styles.splashCard}>
          <span className={styles.splashIcon}>🎬</span>
          <h1 className={styles.splashTitle}>{script.title}</h1>
          <p className={styles.splashMeta}>
            {script.steps.length} steps · ~{formatTime(totalSec)} total
          </p>
          <p className={`${styles.splashDesc} text-muted`}>
            Step through the demo script as the AI agent would run it — one step 
            at a time. Use ← → arrow keys or the buttons to navigate.
          </p>
          <div className={styles.splashActions}>
            <button className="btn btn-ghost" onClick={() => router.push("/editor")}>
              ← Editor
            </button>
            <button
              id="start-preview-btn"
              className={`btn btn-primary btn-lg ${styles.startBtn}`}
              onClick={() => setStarted(true)}
            >
              ▶ Start Rehearsal
            </button>
          </div>
          {/* Source list */}
          <div className={styles.splashSources}>
            <p className={styles.sourcesLabel}>Documentation sources</p>
            <div className={styles.sourceChips}>
              {script.metadata.sources.map((src, i) => (
                <span key={i} className={`badge badge-gray ${styles.sourceChip}`}>
                  {src.title}
                </span>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main
      className={styles.main}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" && !isLast) setCurrent((c) => c + 1);
        if (e.key === "ArrowLeft"  && !isFirst) setCurrent((c) => c - 1);
      }}
    >
      {/* ── Top bar ── */}
      <header className={styles.topBar}>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => router.push("/editor")}
        >
          ← Editor
        </button>

        <div className={styles.topCenter}>
          <span className={styles.topTitle}>{script.title}</span>
          <span className={styles.topProgress}>
            Step {current + 1} of {script.steps.length} · {formatTime(remainingSec)} remaining
          </span>
        </div>

        <button
          id="restart-btn"
          className="btn btn-ghost btn-sm"
          onClick={() => { setCurrent(0); setStarted(false); }}
        >
          ↺ Restart
        </button>
      </header>

      {/* ── Progress bar ── */}
      <div className={styles.progressTrack}>
        <div
          className={styles.progressBar}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* ── Step dots ── */}
      <div className={styles.dotsRow}>
        {script.steps.map((s, i) => (
          <button
            key={s.id}
            id={`step-dot-${i}`}
            className={[
              styles.dot,
              i === current ? styles.dotActive : "",
              i < current ? styles.dotDone : "",
            ].join(" ")}
            onClick={() => setCurrent(i)}
            title={s.title}
          />
        ))}
      </div>

      {/* ── Main content ── */}
      <div className={styles.content}>
        {/* Step card */}
        <div className={`${styles.stepCard} anim-fade-in`} key={step.id}>
          {/* Header */}
          <div className={styles.stepHeader}>
            <div className={styles.stepNum}>Step {step.order}</div>
            <div className={styles.stepBadges}>
              {step.tags.includes("key-feature") && (
                <span className="badge badge-accent">⭐ Key Feature</span>
              )}
              {step.tags.includes("⚠️-conflict") && (
                <span className="badge badge-dark">⚠️ Data Conflict</span>
              )}
              {step.tags.includes("no-action") && (
                <span className="badge badge-gray">Conceptual</span>
              )}
              <span className="badge badge-gray">{formatTime(step.duration_estimate_seconds)}</span>
            </div>
          </div>

          <h2 className={styles.stepTitle}>{step.title}</h2>

          {/* Action banner */}
          <div className={styles.actionBanner}>
            <div className={`action-chip action-${step.action.type} ${styles.actionChipLg}`}>
              {ACTION_ICONS[step.action.type]} {step.action.type}
            </div>
            <div className={styles.actionMeta}>
              <span className={styles.actionTarget}>{step.action.target}</span>
              <span className={styles.actionDesc}>{step.action.description}</span>
            </div>
          </div>

          {/* Talking point */}
          <div className={styles.talkingPointBox}>
            <p className={styles.talkingPointLabel}>🗣️ Agent says</p>
            <p className={styles.talkingPointText}>{step.talking_point}</p>
          </div>

          {/* Anticipated questions */}
          {step.anticipated_questions.length > 0 && (
            <div className={styles.questionsBox}>
              <p className={styles.questionsLabel}>💬 Be ready to answer</p>
              <ul className={styles.questionsList}>
                {step.anticipated_questions.map((q, i) => (
                  <li key={i} className={styles.questionItem}>{q}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Source */}
          <div className={styles.sourceBar}>
            <span className={styles.sourceBarIcon}>📄</span>
            <span className={styles.sourceBarText}>
              {step.source.section} —&nbsp;
              <a
                href={step.source.url}
                target="_blank"
                rel="noopener"
                className={styles.sourceBarLink}
              >
                {step.source.url}
              </a>
            </span>
          </div>
        </div>

        {/* Navigation */}
        <div className={styles.navRow}>
          <button
            id="prev-step-btn"
            className={`btn btn-ghost btn-lg ${styles.navBtn}`}
            disabled={isFirst}
            onClick={() => setCurrent((c) => c - 1)}
          >
            ← Previous
          </button>

          {isLast ? (
            <button
              id="finish-btn"
              className={`btn btn-primary btn-lg ${styles.navBtn} ${styles.finishBtn}`}
              onClick={() => { setCurrent(0); setStarted(false); }}
            >
              ✅ Finish Rehearsal
            </button>
          ) : (
            <button
              id="next-step-btn"
              className={`btn btn-primary btn-lg ${styles.navBtn}`}
              onClick={() => setCurrent((c) => c + 1)}
            >
              Next →
            </button>
          )}
        </div>

        {/* Keyboard hint */}
        <p className={`text-xs text-muted ${styles.keyHint}`}>
          Use ← → arrow keys to navigate
        </p>
      </div>
    </main>
  );
}
