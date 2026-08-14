"use client";

import { useState } from "react";
import type { DemoStep, ActionType } from "@/lib/schema";
import StepEditor from "./StepEditor";
import styles from "./ScriptStep.module.css";

const ACTION_ICONS: Record<ActionType, string> = {
  navigate:  "🧭",
  click:     "👆",
  highlight: "✨",
  scroll:    "📜",
  type:      "⌨️",
  show:      "👁️",
  wait:      "⏳",
};

interface Props {
  step: DemoStep;
  index: number;
  total: number;
  isActive?: boolean;
  onChange: (updated: DemoStep) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  /** drag-and-drop handlers */
  onDragStart: (e: React.DragEvent) => void;
  onDragOver:  (e: React.DragEvent) => void;
  onDrop:      (e: React.DragEvent) => void;
  dragging: boolean;
  dragOver: boolean;
}

export default function ScriptStep({
  step,
  index,
  total,
  isActive,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  onDragStart,
  onDragOver,
  onDrop,
  dragging,
  dragOver,
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing]   = useState(false);

  const actionClass = `action-${step.action.type}`;
  const hasConflict = step.tags.includes("⚠️-conflict");
  const isKeyFeat   = step.tags.includes("key-feature");
  const isNoAction  = step.tags.includes("no-action");

  return (
    <div
      id={`step-${step.id}`}
      className={[
        styles.stepCard,
        isActive  ? styles.active  : "",
        dragging  ? styles.dragging : "",
        dragOver  ? styles.dragOver  : "",
        hasConflict ? styles.conflict : "",
      ].join(" ")}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {/* Left — order number + drag handle */}
      <div className={styles.orderCol}>
        <span className={styles.dragHandle} title="Drag to reorder">⠿</span>
        <span className={styles.orderNum}>{step.order}</span>
      </div>

      {/* Center — main content */}
      <div className={styles.bodyCol}>
        {/* Title row */}
        <div className={styles.titleRow}>
          <h3 className={styles.stepTitle}>{step.title}</h3>
          <div className={styles.badges}>
            {isKeyFeat   && <span className="badge badge-accent">⭐ Key Feature</span>}
            {hasConflict && <span className="badge badge-dark">⚠️ Conflict</span>}
            {isNoAction  && <span className="badge badge-gray">No UI Action</span>}
            {step.tags
              .filter(t => t !== "key-feature" && t !== "⚠️-conflict" && t !== "no-action")
              .map((tag) => (
                <span key={tag} className="badge badge-gray">{tag}</span>
              ))}
          </div>
        </div>

        {/* Action chip */}
        <div className={styles.actionRow}>
          <span className={`action-chip ${actionClass}`}>
            {ACTION_ICONS[step.action.type]} {step.action.type}
          </span>
          <span className={styles.actionTarget}>{step.action.description}</span>
          <span className={`${styles.duration} text-xs text-muted`}>
            ~{step.duration_estimate_seconds}s
          </span>
        </div>

        {/* Talking point */}
        <p className={styles.talkingPoint}>{step.talking_point}</p>

        {/* Source */}
        <div className={styles.source}>
          <span className={styles.sourceIcon}>📄</span>
          <a
            href={step.source.url}
            target="_blank"
            rel="noopener"
            className={styles.sourceLink}
          >
            {step.source.section || step.source.url}
          </a>
        </div>

        {/* Expandable: questions + excerpt */}
        {expanded && (
          <div className={`${styles.expanded} anim-fade-in`}>
            {step.anticipated_questions.length > 0 && (
              <div className={styles.questionsBlock}>
                <p className={styles.blockLabel}>💬 Anticipated Questions</p>
                <ul className={styles.questionsList}>
                  {step.anticipated_questions.map((q, i) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
            {step.source.excerpt && (
              <div className={styles.excerptBlock}>
                <p className={styles.blockLabel}>📑 Source Excerpt</p>
                <blockquote className={styles.excerpt}>{step.source.excerpt}</blockquote>
              </div>
            )}
          </div>
        )}

        {/* Expand / collapse */}
        {(step.anticipated_questions.length > 0 || step.source.excerpt) && (
          <button
            className={styles.expandBtn}
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? "▲ Less" : "▼ More details"}
          </button>
        )}
      </div>

      {/* Right — actions */}
      <div className={styles.actionsCol}>
        <button
          id={`edit-step-${index}`}
          className="btn btn-ghost btn-sm btn-icon"
          onClick={() => setEditing(true)}
          data-tooltip="Edit step"
        >✏️</button>
        <button
          id={`move-up-${index}`}
          className="btn btn-ghost btn-sm btn-icon"
          onClick={onMoveUp}
          disabled={index === 0}
          data-tooltip="Move up"
        >↑</button>
        <button
          id={`move-down-${index}`}
          className="btn btn-ghost btn-sm btn-icon"
          onClick={onMoveDown}
          disabled={index === total - 1}
          data-tooltip="Move down"
        >↓</button>
        <button
          id={`delete-step-${index}`}
          className="btn btn-danger btn-sm btn-icon"
          onClick={onDelete}
          data-tooltip="Delete step"
        >🗑</button>
      </div>

      {/* Edit modal */}
      {editing && (
        <StepEditor
          step={step}
          onSave={(updated) => { onChange(updated); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      )}
    </div>
  );
}
