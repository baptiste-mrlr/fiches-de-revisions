import { useEffect, useState } from 'react';
import type { AvatarColor, UserProfileInfo } from '../types';

export interface AvatarThemeOption {
  id: AvatarColor;
  label: string;
  bgClass: string;
  ringClass: string;
  swatchClass: string;
}

export const AVATAR_THEMES: AvatarThemeOption[] = [
  {
    id: 'indigo',
    label: 'Indigo IAE',
    bgClass: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white',
    ringClass: 'ring-indigo-500/30',
    swatchClass: 'bg-indigo-600',
  },
  {
    id: 'violet',
    label: 'Violet',
    bgClass: 'bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white',
    ringClass: 'ring-violet-500/30',
    swatchClass: 'bg-violet-600',
  },
  {
    id: 'emerald',
    label: 'Émeraude',
    bgClass: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white',
    ringClass: 'ring-emerald-500/30',
    swatchClass: 'bg-emerald-600',
  },
  {
    id: 'amber',
    label: 'Ambre',
    bgClass: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white',
    ringClass: 'ring-amber-500/30',
    swatchClass: 'bg-amber-500',
  },
  {
    id: 'rose',
    label: 'Framboise',
    bgClass: 'bg-gradient-to-br from-rose-600 to-pink-600 text-white',
    ringClass: 'ring-rose-500/30',
    swatchClass: 'bg-rose-600',
  },
  {
    id: 'sky',
    label: 'Azur',
    bgClass: 'bg-gradient-to-br from-sky-600 to-blue-600 text-white',
    ringClass: 'ring-sky-500/30',
    swatchClass: 'bg-sky-600',
  },
  {
    id: 'teal',
    label: 'Sarcelle',
    bgClass: 'bg-gradient-to-br from-teal-600 to-cyan-600 text-white',
    ringClass: 'ring-teal-500/30',
    swatchClass: 'bg-teal-600',
  },
  {
    id: 'orange',
    label: 'Corail',
    bgClass: 'bg-gradient-to-br from-orange-500 to-red-600 text-white',
    ringClass: 'ring-orange-500/30',
    swatchClass: 'bg-orange-500',
  },
];

const THEME_BY_ID: Record<AvatarColor, AvatarThemeOption> = Object.fromEntries(
  AVATAR_THEMES.map((t) => [t.id, t]),
) as Record<AvatarColor, AvatarThemeOption>;

const SIZE_CLASSES = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-14 w-14 text-lg',
  xl: 'h-20 w-20 text-2xl',
} as const;

export function getFullDisplayName(
  profile?: UserProfileInfo,
  authDisplayName?: string | null,
  email?: string | null,
): string {
  const full = [profile?.firstName?.trim(), profile?.lastName?.trim()].filter(Boolean).join(' ');
  if (full) return full;
  if (authDisplayName?.trim()) return authDisplayName.trim();
  if (email?.trim()) return email.split('@')[0];
  return 'Étudiant L3 MDO';
}

export function computeInitials(
  profile?: UserProfileInfo,
  authDisplayName?: string | null,
  email?: string | null,
): string {
  const f = profile?.firstName?.trim();
  const l = profile?.lastName?.trim();
  if (f && l) return `${f[0]}${l[0]}`.toUpperCase();
  if (f) return f.slice(0, 2).toUpperCase();

  const source = authDisplayName?.trim() || email?.split('@')[0] || '';
  const parts = source
    .replace(/[^a-zA-ZÀ-ÿ0-9\s._-]/g, '')
    .split(/[\s._-]+/)
    .filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1 && parts[0].length >= 2) return parts[0].slice(0, 2).toUpperCase();
  if (parts.length === 1) return parts[0].toUpperCase();
  return 'L3';
}

interface UserAvatarProps {
  profile?: UserProfileInfo;
  displayName?: string | null;
  email?: string | null;
  authPhotoUrl?: string | null;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

export function UserAvatar({
  profile,
  displayName,
  email,
  authPhotoUrl,
  size = 'md',
  className = '',
}: UserAvatarProps) {
  const theme = THEME_BY_ID[profile?.avatarColor ?? 'indigo'] ?? AVATAR_THEMES[0];
  const photoSrc = profile?.photoDataUrl || (!profile?.avatarEmoji ? authPhotoUrl || '' : '');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoSrc]);

  const sizeCls = SIZE_CLASSES[size];

  if (photoSrc && !imgFailed) {
    return (
      <img
        src={photoSrc}
        alt={`Avatar de ${getFullDisplayName(profile, displayName, email)}`}
        onError={() => setImgFailed(true)}
        className={`${sizeCls} shrink-0 rounded-full object-cover ring-2 ${theme.ringClass} ${className}`}
      />
    );
  }

  const initials = computeInitials(profile, displayName, email);

  return (
    <span
      aria-hidden="true"
      className={`${sizeCls} ${theme.bgClass} inline-flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-tight shadow-xs ring-2 ${theme.ringClass} select-none ${className}`}
    >
      {profile?.avatarEmoji ? (
        <span className="leading-none">{profile.avatarEmoji}</span>
      ) : (
        <span>{initials}</span>
      )}
    </span>
  );
}
