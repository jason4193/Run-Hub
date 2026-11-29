import type { ReactNode } from "react";
import type { Tab } from "../lib/route";

const ICON = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  "aria-hidden": true,
} as const;

const TABS: { tab: Tab; label: string; icon: ReactNode }[] = [
  {
    tab: "home",
    label: "Home",
    icon: (
      <svg {...ICON} strokeLinejoin="round">
        <path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />
      </svg>
    ),
  },
  {
    tab: "plan",
    label: "Plan",
    icon: (
      <svg {...ICON} strokeLinecap="round">
        <rect x="4" y="5" width="16" height="15" rx="3" />
        <path d="M4 10h16M9 3v4M15 3v4" />
      </svg>
    ),
  },
  {
    tab: "runs",
    label: "Runs",
    icon: (
      <svg {...ICON} strokeLinecap="round">
        <path d="M9 6h11M9 12h11M9 18h11" />
        <circle cx="4.5" cy="6" r="1.2" fill="currentColor" />
        <circle cx="4.5" cy="12" r="1.2" fill="currentColor" />
        <circle cx="4.5" cy="18" r="1.2" fill="currentColor" />
      </svg>
    ),
  },
  {
    tab: "map",
    label: "Map",
    icon: (
      <svg {...ICON} strokeLinejoin="round">
        <path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z" />
        <path d="M9 4v13.5M15 6.5V20" />
      </svg>
    ),
  },
];

export interface TabBarProps {
  /** The highlighted tab. In One run, the tab it was opened from. */
  current: Tab;
  /** The tab you are on was tapped again. */
  onReselect: () => void;
}

/** The floating glass tab bar (docs/DESIGN.md §2, §5.2). Each tab is a real link. */
export default function TabBar({ current, onReselect }: TabBarProps) {
  return (
    <nav className="tab-bar" aria-label="Views">
      {TABS.map((t) => (
        <a
          key={t.tab}
          href={`#${t.tab}`}
          className="tab-bar__tab"
          aria-current={current === t.tab ? "page" : undefined}
          onClick={(e) => {
            if (window.location.hash === `#${t.tab}`) {
              e.preventDefault();
              onReselect();
            }
          }}
        >
          {t.icon}
          <span>{t.label}</span>
        </a>
      ))}
    </nav>
  );
}
