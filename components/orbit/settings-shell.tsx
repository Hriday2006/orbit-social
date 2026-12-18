"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_GROUPS, SETTINGS_ITEMS } from "./settings-config";

export function SettingsShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const activeSlug = pathname.replace(/^\/settings\/?/, "").split("/")[0] || "edit-profile";

  return (
    <section className="settings-layout">
      <nav className="settings-nav card" aria-label="Settings sections">
        {SETTINGS_GROUPS.map((group) => (
          <div className="settings-nav-group" key={group}>
            <span className="settings-nav-label">{group}</span>
            {SETTINGS_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              const active = activeSlug === item.id;
              return (
                <Link
                  key={item.id}
                  href={`/settings/${item.id}`}
                  className={`settings-nav-link ${active ? "active" : ""}`}
                >
                  <Icon size={16} strokeWidth={active ? 2.2 : 1.8} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="settings-content card">{children}</div>
    </section>
  );
}
