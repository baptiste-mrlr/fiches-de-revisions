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
  badge: string;
  iconBg: string;
  border: string;
  ring: string;
  accentBar: string;
}

const COLOR_MAP: Record<string, ColorTheme> = {
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300',
    border: 'hover:border-indigo-300 dark:hover:border-indigo-700',
    ring: 'focus-visible:ring-indigo-500',
    accentBar: 'bg-indigo-600 dark:bg-indigo-400',
  },
  orange: {
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    iconBg: 'bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300',
    border: 'hover:border-orange-300 dark:hover:border-orange-700',
    ring: 'focus-visible:ring-orange-500',
    accentBar: 'bg-orange-600 dark:bg-orange-400',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300',
    border: 'hover:border-emerald-300 dark:hover:border-emerald-700',
    ring: 'focus-visible:ring-emerald-500',
    accentBar: 'bg-emerald-600 dark:bg-emerald-400',
  },
  rose: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-300',
    border: 'hover:border-rose-300 dark:hover:border-rose-700',
    ring: 'focus-visible:ring-rose-500',
    accentBar: 'bg-rose-600 dark:bg-rose-400',
  },
  fuchsia: {
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800',
    iconBg: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/60 dark:text-fuchsia-300',
    border: 'hover:border-fuchsia-300 dark:hover:border-fuchsia-700',
    ring: 'focus-visible:ring-fuchsia-500',
    accentBar: 'bg-fuchsia-600 dark:bg-fuchsia-400',
  },
  cyan: {
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800',
    iconBg: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/60 dark:text-cyan-300',
    border: 'hover:border-cyan-300 dark:hover:border-cyan-700',
    ring: 'focus-visible:ring-cyan-500',
    accentBar: 'bg-cyan-600 dark:bg-cyan-400',
  },
  blue: {
    badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    iconBg: 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300',
    border: 'hover:border-blue-300 dark:hover:border-blue-700',
    ring: 'focus-visible:ring-blue-500',
    accentBar: 'bg-blue-600 dark:bg-blue-400',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300',
    border: 'hover:border-amber-300 dark:hover:border-amber-700',
    ring: 'focus-visible:ring-amber-500',
    accentBar: 'bg-amber-600 dark:bg-amber-400',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
    iconBg: 'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300',
    border: 'hover:border-violet-300 dark:hover:border-violet-700',
    ring: 'focus-visible:ring-violet-500',
    accentBar: 'bg-violet-600 dark:bg-violet-400',
  },
};

export function getMatiereColors(couleur: string): ColorTheme {
  return COLOR_MAP[couleur] ?? COLOR_MAP.indigo;
}
