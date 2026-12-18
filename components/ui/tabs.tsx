"use client";

import { motion } from "framer-motion";

export type TabItem = {
  id: string;
  label: string;
  badge?: number;
};

export function Tabs({
  tabs,
  activeId,
  onChange,
  layoutId = "orbit-tabs-pill",
  ariaLabel = "Tabs",
  className = ""
}: {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  layoutId?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`ui-tabs ${className}`.trim()} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            type="button"
            key={tab.id}
            role="tab"
            aria-selected={active}
            className={`ui-tab ${active ? "is-active" : ""}`}
            onClick={() => onChange(tab.id)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="ui-tab-indicator"
                transition={{ type: "spring", stiffness: 460, damping: 34 }}
              />
            )}
            <span className="ui-tab-label">{tab.label}</span>
            {typeof tab.badge === "number" && tab.badge > 0 && (
              <span className="ui-tab-badge">{tab.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
