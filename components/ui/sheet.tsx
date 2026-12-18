"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  eyebrow?: string;
  description?: string;
  size?: "sm" | "md" | "lg";
  variant?: "responsive" | "bottom";
  busy?: boolean;
  ariaLabel?: string;
  children: ReactNode;
}

export function Sheet({
  open,
  onClose,
  title,
  eyebrow,
  description,
  size = "md",
  variant = "responsive",
  busy = false,
  ariaLabel,
  children
}: SheetProps) {
  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [busy, onClose, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`ui-sheet-backdrop ui-sheet-backdrop--${variant}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={() => {
            if (!busy) onClose();
          }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel || title || "Dialog"}
            className={`ui-sheet ui-sheet--${size} ui-sheet--${variant}`}
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ui-sheet-handle" aria-hidden="true" />
            {(title || eyebrow) && (
              <div className="ui-sheet-header">
                <div>
                  {eyebrow && <span className="ui-eyebrow">{eyebrow}</span>}
                  {title && <h2 className="ui-sheet-title">{title}</h2>}
                  {description && <p className="ui-sheet-desc">{description}</p>}
                </div>
                <button
                  type="button"
                  className="ui-icon-btn"
                  disabled={busy}
                  onClick={onClose}
                  aria-label={`Close ${title || "panel"}`}
                >
                  <X size={18} strokeWidth={1.85} />
                </button>
              </div>
            )}
            <div className="ui-sheet-body">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
