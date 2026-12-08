import type { ToothConditionClass } from '@/types/radiograph';

export interface ConditionStyle {
  key: ToothConditionClass;
  label: string;
  shortLabel: string;
  fill: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
}

export const CONDITION_STYLES: Record<ToothConditionClass, ConditionStyle> = {
  normal: {
    key: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    fill: 'rgba(45, 212, 191, 0.24)',
    stroke: '#2dd4bf',
    badgeBg: 'bg-emerald-500/15',
    badgeText: 'text-emerald-300',
    badgeBorder: 'border-emerald-500/40',
    dotColor: '#22c55e',
  },
  cavity_involved: {
    key: 'cavity_involved',
    label: 'Cavity-Involved',
    shortLabel: 'Cavity',
    fill: 'rgba(234, 179, 8, 0.30)',
    stroke: '#eab308',
    badgeBg: 'bg-amber-500/15',
    badgeText: 'text-amber-300',
    badgeBorder: 'border-amber-500/40',
    dotColor: '#eab308',
  },
  impacted: {
    key: 'impacted',
    label: 'Impacted',
    shortLabel: 'Impacted',
    fill: 'rgba(249, 115, 22, 0.34)',
    stroke: '#f97316',
    badgeBg: 'bg-orange-500/15',
    badgeText: 'text-orange-300',
    badgeBorder: 'border-orange-500/40',
    dotColor: '#f97316',
  },
  filling: {
    key: 'filling',
    label: 'Filling',
    shortLabel: 'Filling',
    fill: 'rgba(59, 130, 246, 0.30)',
    stroke: '#60a5fa',
    badgeBg: 'bg-blue-500/15',
    badgeText: 'text-blue-300',
    badgeBorder: 'border-blue-500/40',
    dotColor: '#3b82f6',
  },
};

export const CONDITION_LIST: ConditionStyle[] = [
  CONDITION_STYLES.normal,
  CONDITION_STYLES.cavity_involved,
  CONDITION_STYLES.impacted,
  CONDITION_STYLES.filling,
];

