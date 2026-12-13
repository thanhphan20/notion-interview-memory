'use client';

import { useSyncExternalStore } from 'react';
import type { ViewType } from '@/hooks/useAppState';
import { THEME_KEY } from '@/lib/theme';
import {
  IconDashboard, IconPractice, IconMC, IconDiagnostic, IconSprint, IconNotes,
  IconDrafts, IconRoadmaps, IconChecklist, IconMoon, IconHistory, IconSettings,
  IconSidebar, IconLogo,
} from './ui/Icons';

interface SidebarProps {
  view: ViewType;
  onViewChange: (v: ViewType) => void;
  draftCount: number;
  dueCount?: number;
}

type NavItem = { key: ViewType; label: string; icon: React.ReactNode };

const GROUPS: { title: string; items: NavItem[] }[] = [
  { title: 'Today', items: [{ key: 'dashboard', label: 'Dashboard', icon: <IconDashboard /> }] },
  {
    title: 'Train',
    items: [
      { key: 'practice', label: 'Practice', icon: <IconPractice /> },
      { key: 'mcqPractice', label: 'MCQ Practice', icon: <IconMC /> },
      { key: 'diagnostic', label: 'Diagnostic', icon: <IconDiagnostic /> },
      { key: 'sprint', label: 'Sprint', icon: <IconSprint /> },
    ],
  },
  {
    title: 'Library',
    items: [
      { key: 'notes', label: 'Notes', icon: <IconNotes /> },
      { key: 'drafts', label: 'Drafts', icon: <IconDrafts /> },
      { key: 'roadmaps', label: 'Roadmaps', icon: <IconRoadmaps /> },
      { key: 'checklist', label: 'Checklist', icon: <IconChecklist /> },
    ],
  },
];

const BOTTOM: NavItem[] = [
  { key: 'history', label: 'History', icon: <IconHistory /> },
  { key: 'settings', label: 'Settings', icon: <IconSettings /> },
];

/** Practice-style screens; the floating progress ring stays off them. */
export const FOCUS_VIEWS: ReadonlySet<ViewType> = new Set<ViewType>(['practice', 'mcqPractice', 'diagnostic', 'sprint']);

// data-theme and data-sidebar on <html> are the single source of truth for both choices.
function watchRoot(attribute: string) {
  return (onChange: () => void) => {
    const observer = new MutationObserver(onChange);
    observer.observe(document.documentElement, { attributeFilter: [attribute] });
    return () => observer.disconnect();
  };
}
const subscribeTheme = watchRoot('data-theme');
const subscribeSidebar = watchRoot('data-sidebar');

function remember(attribute: 'theme' | 'sidebar', key: string, value: string) {
  document.documentElement.dataset[attribute] = value;
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
}

const isDark = () => document.documentElement.dataset.theme === 'dark';
const isDarkOnServer = () => true;

function toggleTheme() {
  remember('theme', THEME_KEY, isDark() ? 'light' : 'dark');
}

const SIDEBAR_KEY = 'im-sidebar';
function isCollapsed() {
  const current = document.documentElement.dataset.sidebar;
  if (current) return current === 'rail';
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'rail';
  } catch {
    return false;
  }
}
const isCollapsedOnServer = () => false;

function setCollapsed(collapsed: boolean) {
  remember('sidebar', SIDEBAR_KEY, collapsed ? 'rail' : 'open');
}

export default function Sidebar({ view, onViewChange, draftCount, dueCount = 0 }: SidebarProps) {
  const dark = useSyncExternalStore(subscribeTheme, isDark, isDarkOnServer);
  const collapsed = useSyncExternalStore(subscribeSidebar, isCollapsed, isCollapsedOnServer);
  const rail = collapsed;
  const toggleLabel = rail ? 'Expand sidebar' : 'Collapse sidebar';

  const navButton = ({ key, label, icon }: NavItem) => {
    const count = key === 'drafts' ? draftCount : key === 'practice' ? dueCount : 0;
    const name = count > 0 ? `${label} (${count})` : label;
    return (
      <button
        key={key}
        type="button"
        className="nav-item"
        onClick={() => onViewChange(key)}
        aria-current={view === key ? 'page' : undefined}
        aria-label={rail ? name : undefined}
        title={rail ? name : undefined}
      >
        {icon}
        <span className="nav-label">{label}</span>
        {count > 0 && <span className={`nav-badge ${key === 'practice' ? 'is-due' : 'is-draft'}`}>{count}</span>}
      </button>
    );
  };

  return (
    <aside className={rail ? 'sidebar sidebar-rail' : 'sidebar'}>
      <div className="brand">
        <span className="brand-mark"><IconLogo /></span>
        <h1>Interview Memory</h1>
        <button
          type="button"
          className="nav-item sidebar-toggle"
          onClick={() => setCollapsed(!rail)}
          aria-expanded={!rail}
          aria-label={toggleLabel}
          title={toggleLabel}
        >
          <IconSidebar />
        </button>
      </div>
      <nav className="nav" aria-label="Main">
        {GROUPS.map((group) => (
          <div key={group.title} className="nav-group" role="group" aria-label={group.title}>
            <span className="nav-group-title" aria-hidden="true">{group.title}</span>
            {group.items.map(navButton)}
          </div>
        ))}
        <div className="nav-group nav-bottom">
          <button
            type="button"
            className="nav-item"
            role="switch"
            aria-checked={dark}
            onClick={toggleTheme}
            aria-label={rail ? 'Dark mode' : undefined}
            title={rail ? 'Dark mode' : undefined}
          >
            <IconMoon />
            <span className="nav-label">Dark mode</span>
            <span className="switch" aria-hidden="true" />
          </button>
          {BOTTOM.map(navButton)}
        </div>
      </nav>
    </aside>
  );
}
