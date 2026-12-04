// Static JSX derived from the supplied masters in assets/icons/rokko-v2/.
// Preserve the masters; remove their fixed foreground only in this themed derivative.
export const rokkoIcons = {
  "account": <><circle cx="12" cy="6.5" r="4.5"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M3 21a9 9 0 0 1 18 0"/></g></>,
  "hibernation": <><path d="M8.2 5.3A9 9 0 1 0 19 17.4 9 9 0 0 1 8.2 5.3Z"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M13 6h3.5L13 10h3.5M18 1.8h4l-4 4.5h4"/></g></>,
  "home": <><path d="M9 21H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 .8-1.6l7-6a1.8 1.8 0 0 1 2.4 0l7 6A2 2 0 0 1 21 11v8a2 2 0 0 1-2 2h-4"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M9 21v-5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v5"/></g></>,
  "notifications-paused": <><path d="M18 11V9a6 6 0 0 0-12 0c0 4-1 5-2.5 7.5H13M9 17a3 3 0 0 0 3 3"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M17 15v7M21 15v7"/></g></>,
  "resume": <><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M6 4.8a1.5 1.5 0 0 1 2.3-1.3l12 7.2a1.5 1.5 0 0 1 0 2.6l-12 7.2A1.5 1.5 0 0 1 6 19.2Z"/></g></>,
  "rules": <><path d="m12 2 3 3-3 3-3-3 3-3ZM12 8v5M4 16v-1a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v1"/><g stroke="var(--rokko-icon-accent, var(--accent))"><rect x="1.5" y="17" width="5" height="5" rx="1"/><rect x="17.5" y="17" width="5" height="5" rx="1"/></g></>,
  "search": <><circle cx="10" cy="10" r="7.5"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="m15.5 15.5 6 6"/></g></>,
  "security": <><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M7 10V7a5 5 0 0 1 10 0v3"/><g stroke="var(--rokko-icon-accent, var(--accent))"><circle cx="12" cy="15" r=".8" fill="currentColor"/><path d="M12 16v2"/></g></>,
  "services": <><rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/><g stroke="var(--rokko-icon-accent, var(--accent))"><rect x="14" y="3" width="7" height="7" rx="1.7"/></g></>,
  "settings": <><path d="M10 2h4l.6 3 2 .9 2.6-1.6 2 3.4-2.2 2v2.6l2.2 2-2 3.4-2.6-1.6-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.6-2-3.4 2.2-2V9.7L2.8 7.7l2-3.4 2.6 1.6 2-.9Z" transform="translate(0 1)"/><g stroke="var(--rokko-icon-accent, var(--accent))"><circle cx="12" cy="12" r="3.3"/></g></>,
  "sync": <><path d="M21 15a9.3 9.3 0 0 1-17 2L2 14m0 5v-5h5"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="M3 9a9.3 9.3 0 0 1 17-2l2 3m0-5v5h-5"/></g></>,
  "workspace": <><path d="m3 7 8-4a2 2 0 0 1 2 0l8 4a1 1 0 0 1 0 2l-8 4a2 2 0 0 1-2 0L3 9a1 1 0 0 1 0-2Z M3 17l8 4a2 2 0 0 0 2 0l8-4"/><g stroke="var(--rokko-icon-accent, var(--accent))"><path d="m3 12 8 4a2 2 0 0 0 2 0l8-4"/></g></>,
};
export type RokkoIconName = keyof typeof rokkoIcons;
export function RokkoIcon({ name, size = 18 }: { name: RokkoIconName; size?: number }) {
  return <svg className="rokko-icon" data-rokko-icon={name} aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">{rokkoIcons[name]}</svg>;
}
