import {
  BookOpen,
  Briefcase,
  Globe,
  Lightbulb,
  Network,
  Palette,
  Scale,
  ShoppingBag,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  Users,
  ShoppingBag,
  TrendingUp,
  Scale,
  Palette,
  Network,
  Globe,
  Briefcase,
  Lightbulb,
};

export function getMatiereIcon(name: string): LucideIcon {
  return ICON_MAP[name] ?? BookOpen;
}

export interface ColorTheme {
  hex: string;
  badge: string;
  iconBg: string;
  border: string;
  ring: string;
  accentBar: string;
  accentText: string;
  softBg: string;
  heroGradient: string;
}

const COLOR_MAP: Record<string, ColorTheme> = {
  indigo: {
    hex: '#4f46e5',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300',
    border: 'hover:border-indigo-300 dark:hover:border-indigo-700',
    ring: 'focus-visible:ring-indigo-500',
    accentBar: 'bg-indigo-600 dark:bg-indigo-400',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    softBg: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    heroGradient: 'bg-gradient-to-br from-indigo-50/90 via-white to-white dark:from-indigo-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  orange: {
    hex: '#ea580c',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    iconBg: 'bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300',
    border: 'hover:border-orange-300 dark:hover:border-orange-700',
    ring: 'focus-visible:ring-orange-500',
    accentBar: 'bg-orange-600 dark:bg-orange-400',
    accentText: 'text-orange-600 dark:text-orange-400',
    softBg: 'bg-orange-50 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
    heroGradient: 'bg-gradient-to-br from-orange-50/90 via-white to-white dark:from-orange-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  emerald: {
    hex: '#059669',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
    border: 'hover:border-emerald-300 dark:hover:border-emerald-700',
    ring: 'focus-visible:ring-emerald-500',
    accentBar: 'bg-emerald-600 dark:bg-emerald-400',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    softBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
    heroGradient: 'bg-gradient-to-br from-emerald-50/90 via-white to-white dark:from-emerald-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  rose: {
    hex: '#e11d48',
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300',
    border: 'hover:border-rose-300 dark:hover:border-rose-700',
    ring: 'focus-visible:ring-rose-500',
    accentBar: 'bg-rose-600 dark:bg-rose-400',
    accentText: 'text-rose-600 dark:text-rose-400',
    softBg: 'bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    heroGradient: 'bg-gradient-to-br from-rose-50/90 via-white to-white dark:from-rose-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  fuchsia: {
    hex: '#c026d3',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800',
    iconBg: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/60 dark:text-fuchsia-300',
    border: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-700',
    ring: 'focus-visible:ring-fuchsia-500',
    accentBar: 'bg-fuchsia-600 dark:bg-fuchsia-400',
    accentText: 'text-fuchsia-600 dark:text-fuchsia-400',
    softBg: 'bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-950/70 dark:text-fuchsia-300',
    heroGradient: 'bg-gradient-to-br from-fuchsia-50/90 via-white to-white dark:from-fuchsia-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  cyan: {
    hex: '#0891b2',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    iconBg: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/60 dark:text-cyan-300',
    border: 'hover:border-cyan-300 dark:hover:border-cyan-700',
    ring: 'focus-visible:ring-cyan-500',
    accentBar: 'bg-cyan-600 dark:bg-cyan-400',
    accentText: 'text-cyan-600 dark:text-cyan-400',
    softBg: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
    heroGradient: 'bg-gradient-to-br from-cyan-50/90 via-white to-white dark:from-cyan-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  blue: {
    hex: '#2563eb',
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    iconBg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300',
    border: 'hover:border-blue-300 dark:hover:border-blue-700',
    ring: 'focus-visible:ring-blue-500',
    accentBar: 'bg-blue-600 dark:bg-blue-400',
    accentText: 'text-blue-600 dark:text-blue-400',
    softBg: 'bg-blue-50 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
    heroGradient: 'bg-gradient-to-br from-blue-50/90 via-white to-white dark:from-blue-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  amber: {
    hex: '#d97706',
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300',
    border: 'hover:border-amber-300 dark:hover:border-amber-700',
    ring: 'focus-visible:ring-amber-500',
    accentBar: 'bg-amber-600 dark:bg-amber-400',
    accentText: 'text-amber-600 dark:text-amber-400',
    softBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
    heroGradient: 'bg-gradient-to-br from-amber-50/90 via-white to-white dark:from-amber-950/45 dark:via-slate-900 dark:to-slate-900',
  },
  violet: {
    hex: '#7c3aed',
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    iconBg: 'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300',
    border: 'hover:border-violet-300 dark:hover:border-violet-700',
    ring: 'focus-visible:ring-violet-500',
    accentBar: 'bg-violet-600 dark:bg-violet-400',
    accentText: 'text-violet-600 dark:text-violet-400',
    softBg: 'bg-violet-50 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    heroGradient: 'bg-gradient-to-br from-violet-50/90 via-white to-white dark:from-violet-950/45 dark:via-slate-900 dark:to-slate-900',
  },
};

export function getMatiereColors(couleur: string): ColorTheme {
  return COLOR_MAP[couleur] ?? COLOR_MAP.indigo;
}
