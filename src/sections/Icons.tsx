import { siWhatsapp } from 'simple-icons'
/** Ícones simples em SVG (traço/forma própria); decorativos, por isso aria-hidden. */
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: false } as const

export const GithubIcon = () => (
  <svg {...base} fill="currentColor" stroke="none"><path d="M12 2a10 10 0 0 0-3.16 19.5c.5.1.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.9.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" /></svg>
)
export const LinkedinIcon = () => (
  <svg {...base} fill="currentColor" stroke="none"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9.75h4v11.5H3V9.75Zm6.5 0h3.83v1.57h.06c.53-.95 1.84-1.95 3.78-1.95 4.04 0 4.78 2.55 4.78 5.88v6H18v-5.32c0-1.27-.02-2.9-1.84-2.9-1.84 0-2.12 1.38-2.12 2.81v5.41H9.5V9.75Z" /></svg>
)
export const WhatsappIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={siWhatsapp.path} /></svg>
)
export const PinIcon = () => (
  <svg {...base} width="16" height="16"><path d="M20 10c0 5.4-8 11.5-8 11.5S4 15.4 4 10a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="2.8" /></svg>
)
export const MailIcon = () => (
  <svg {...base}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 7 8.5 6 8.5-6" /></svg>
)
export const ArrowLeftIcon = () => (
  <svg {...base}><path d="M19 12H5m6-6-6 6 6 6" /></svg>
)
export const ArrowRightIcon = () => (
  <svg {...base}><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
)
export const ExternalIcon = () => (
  <svg {...base}><path d="M14 4h6v6m0-6-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
)
export const CodeIcon = () => (
  <svg {...base}><path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 5l-4 14" /></svg>
)
export const SunIcon = () => (
  <svg {...base}><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4 1.4-1.4" /></svg>
)
export const MoonIcon = () => (
  <svg {...base}><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z" /></svg>
)
export const CloseIcon = () => (
  <svg {...base}><path d="M6 6l12 12M18 6 6 18" /></svg>
)
export const MenuIcon = () => (
  <svg {...base}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
)
