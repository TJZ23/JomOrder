import { Award, Crown, Star, Trophy } from 'lucide-react';
import { getTranslation, type TranslationKey } from '../data/i18n';
import type { AchievementBadge, Language } from '../types/jomorder';

interface BadgeChipProps {
  badge: AchievementBadge;
  language: Language;
  compact?: boolean;
}

const TIER_STYLES: Record<AchievementBadge['tier'], string> = {
  bronze:
    'bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border-amber-300/80 dark:border-amber-700/70',
  silver:
    'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600',
  gold:
    'bg-amber-100 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 border-amber-400/80 dark:border-amber-500/60',
  legend:
    'bg-emerald-950 dark:bg-emerald-500/25 text-amber-300 dark:text-amber-200 border-emerald-700 dark:border-emerald-500/60',
};

function renderTierIcon(tier: AchievementBadge['tier'], className: string) {
  switch (tier) {
    case 'bronze':
      return <Award className={className} aria-hidden="true" />;
    case 'silver':
      return <Star className={className} aria-hidden="true" />;
    case 'gold':
      return <Trophy className={className} aria-hidden="true" />;
    case 'legend':
      return <Crown className={className} aria-hidden="true" />;
  }
}

export function BadgeChip({ badge, language, compact = false }: BadgeChipProps) {
  const titleKey = `badge_${badge.id}_title` as TranslationKey;
  const label = getTranslation(language, titleKey);

  return (
    <span
      className={`inline-flex items-center gap-1 border rounded-lg font-bold whitespace-nowrap shrink-0 ${
        TIER_STYLES[badge.tier]
      } ${compact ? 'px-1.5 py-0.5 text-[10px] max-w-[128px]' : 'px-2 py-0.5 text-[11px]'}`}
      title={label}
    >
      {renderTierIcon(badge.tier, compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0')}
      <span className={compact ? 'truncate' : undefined}>{label}</span>
    </span>
  );
}
