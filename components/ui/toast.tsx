"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check } from "lucide-react";

export function Toast({ message }: { message: string }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          className="ui-toast"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="ui-toast-icon" aria-hidden="true">
            <Check size={14} strokeWidth={2.2} />
          </span>
          <span className="ui-toast-text">{message}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
