import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = ""
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`ui-empty-state ${className}`.trim()}>
      <span className="ui-empty-icon" aria-hidden="true">{icon}</span>
      <h3 className="ui-empty-title">{title}</h3>
      <p className="ui-empty-desc">{description}</p>
      {action && <div className="ui-empty-action">{action}</div>}
    </div>
  );
}
