"use client";

import { useState } from "react";
import type { DemoStep, ActionType } from "@/lib/schema";
import styles from "./StepEditor.module.css";

const ACTION_TYPES: ActionType[] = [
  "navigate", "click", "highlight", "scroll", "type", "show", "wait",
];

interface Props {
  step: DemoStep;
  onSave:   (updated: DemoStep) => void;
  onCancel: () => void;
}

export default function StepEditor({ step, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<DemoStep>({ ...step });

  function set<K extends keyof DemoStep>(key: K, value: DemoStep[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function setAction<K extends keyof DemoStep["action"]>(
    key: K,
    value: DemoStep["action"][K]
  ) {
    setDraft((d) => ({ ...d, action: { ...d.action, [key]: value } }));
  }

  function setSource<K extends keyof DemoStep["source"]>(
    key: K,
    value: DemoStep["source"][K]
  ) {
    setDraft((d) => ({ ...d, source: { ...d.source, [key]: value } }));
  }

  function handleQuestionsChange(text: string) {
    set("anticipated_questions", text.split("\n").filter(Boolean));
  }

  function handleTagsChange(text: string) {
    set("tags", text.split(",").map((t) => t.trim()).filter(Boolean));
  }

  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div
        className={styles.modal}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Edit step"
      >
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Edit Step {step.order}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onCancel}>✕</button>
        </div>

        <div className={styles.form}>
          {/* Title */}
          <div className="input-group">
            <label htmlFor="edit-title" className="input-label">Title</label>
            <input
              id="edit-title"
              className="input"
              value={draft.title}
              onChange={(e) => set("title", e.target.value)}
            />
          </div>

          {/* Talking point */}
          <div className="input-group">
            <label htmlFor="edit-talking-point" className="input-label">Talking Point (Agent Speech)</label>
            <textarea
              id="edit-talking-point"
              className="textarea"
              style={{ minHeight: 100 }}
              value={draft.talking_point}
              onChange={(e) => set("talking_point", e.target.value)}
            />
          </div>

          {/* Action */}
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Action</legend>
            <div className={styles.fieldsetGrid}>
              <div className="input-group">
                <label htmlFor="edit-action-type" className="input-label">Type</label>
                <select
                  id="edit-action-type"
                  className="select"
                  value={draft.action.type}
                  onChange={(e) => setAction("type", e.target.value as ActionType)}
                >
                  {ACTION_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label htmlFor="edit-action-target" className="input-label">Target</label>
                <input
                  id="edit-action-target"
                  className="input"
                  value={draft.action.target}
                  onChange={(e) => setAction("target", e.target.value)}
                />
              </div>
            </div>
            <div className="input-group" style={{ marginTop: 10 }}>
              <label htmlFor="edit-action-desc" className="input-label">Description</label>
              <input
                id="edit-action-desc"
                className="input"
                value={draft.action.description}
                onChange={(e) => setAction("description", e.target.value)}
              />
            </div>
          </fieldset>

          {/* Source */}
          <fieldset className={styles.fieldset}>
            <legend className={styles.legend}>Source</legend>
            <div className={styles.fieldsetGrid}>
              <div className="input-group">
                <label htmlFor="edit-source-url" className="input-label">URL</label>
                <input
                  id="edit-source-url"
                  className="input"
                  value={draft.source.url}
                  onChange={(e) => setSource("url", e.target.value)}
                />
              </div>
              <div className="input-group">
                <label htmlFor="edit-source-section" className="input-label">Section</label>
                <input
                  id="edit-source-section"
                  className="input"
                  value={draft.source.section}
                  onChange={(e) => setSource("section", e.target.value)}
                />
              </div>
            </div>
          </fieldset>

          {/* Anticipated questions */}
          <div className="input-group">
            <label htmlFor="edit-questions" className="input-label">
              Anticipated Questions <span className={styles.hint}>(one per line)</span>
            </label>
            <textarea
              id="edit-questions"
              className="textarea"
              value={draft.anticipated_questions.join("\n")}
              onChange={(e) => handleQuestionsChange(e.target.value)}
            />
          </div>

          {/* Duration */}
          <div className="input-group">
            <label htmlFor="edit-duration" className="input-label">
              Duration Estimate (seconds)
            </label>
            <input
              id="edit-duration"
              type="number"
              className="input"
              min={5}
              max={300}
              value={draft.duration_estimate_seconds}
              onChange={(e) => set("duration_estimate_seconds", Number(e.target.value))}
            />
          </div>

          {/* Tags */}
          <div className="input-group">
            <label htmlFor="edit-tags" className="input-label">
              Tags <span className={styles.hint}>(comma-separated)</span>
            </label>
            <input
              id="edit-tags"
              className="input"
              value={draft.tags.join(", ")}
              onChange={(e) => handleTagsChange(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.modalFooter}>
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button
            id="save-step-btn"
            className="btn btn-primary"
            onClick={() => onSave(draft)}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
