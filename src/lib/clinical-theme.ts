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
    badgeBg: 'bg-[#0e2620]',
    badgeText: 'text-[#5fd4a7]',
    badgeBorder: 'border-[#1f5745]',
    dotColor: '#34d399',
  },
  cavity_involved: {
    key: 'cavity_involved',
    label: 'Cavity-Involved',
    shortLabel: 'Cavity',
    fill: 'rgba(234, 179, 8, 0.30)',
    stroke: '#eab308',
    badgeBg: 'bg-[#29210d]',
    badgeText: 'text-[#f0c35e]',
    badgeBorder: 'border-[#594418]',
    dotColor: '#eab308',
  },
  impacted: {
    key: 'impacted',
    label: 'Impacted',
    shortLabel: 'Impacted',
    fill: 'rgba(249, 115, 22, 0.34)',
    stroke: '#f97316',
    badgeBg: 'bg-[#2b1a0f]',
    badgeText: 'text-[#f59f5c]',
    badgeBorder: 'border-[#5e3418]',
    dotColor: '#f97316',
  },
  filling: {
    key: 'filling',
    label: 'Filling',
    shortLabel: 'Filling',
    fill: 'rgba(59, 130, 246, 0.30)',
    stroke: '#60a5fa',
    badgeBg: 'bg-[#102136]',
    badgeText: 'text-[#7bb5f7]',
    badgeBorder: 'border-[#214269]',
    dotColor: '#3b82f6',
  },
};

export const CONDITION_LIST: ConditionStyle[] = [
  CONDITION_STYLES.normal,
  CONDITION_STYLES.cavity_involved,
  CONDITION_STYLES.impacted,
  CONDITION_STYLES.filling,
];

