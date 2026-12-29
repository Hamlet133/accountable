const PATHS = {
  dashboard: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z',
  organizations: 'M4 20V5h9v15M13 10h7v10M3 20h18M7.5 9h2M7.5 13h2M16.5 14h.5',
  contacts: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 20c.8-4 3.6-6 7.5-6s6.7 2 7.5 6',
  deals: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16',
  pipeline: 'M4 4h4v15H4zM10 4h4v9h-4zM16 4h4v12h-4z',
  help: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9.500 9.500a2.500 2.500 0 1 1 3.700 2.200c-.8.4-1.200.9-1.200 1.800M12 16.800v.1',
  history: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 7.5V12l3 2',
  check: 'M5 12.5l4.500 4.500L19 7.5',
  date: 'M4 6h16v14H4zM4 10.5h16M8 3.500V6M16 3.500V6',
  plus: 'M12 5v14M5 12h14',
  move: 'M4 9h15M15 5l4 4-4 4M20 16H5M9 12.500L5 16l4 4',
  close: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20l1-4L16.500 4.500l3 3L8 19zM14 7l3 3',
  delete: 'M5 7h14M10 7V4.500h4V7M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  search: 'M4.5 10.5a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  note: 'M5 4h14v12l-4 4H5zM8.500 9h7M8.500 13h4',
  call: 'M6 4h3l1.500 4.500-2 1.500a11 11 0 0 0 5.500 5.500l1.500-2L20 15v3a2 2 0 0 1-2 2A14 14 0 0 1 4 6a2 2 0 0 1 2-2',
  email: 'M4 6h16v12H4zM4 7l8 6 8-6',
  stage: 'M5 12h14M14 7l5 5-5 5',
}
export type IconName = keyof typeof PATHS

export function Icon({ name }: { name: IconName }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
}

export function HollowIcon() {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" strokeDasharray="4 3.5" /></svg>
}
