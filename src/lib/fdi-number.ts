import type { FdiNumber } from '@/types/radiograph';

function isFdiNumber(value: string): value is FdiNumber {
  return /^[1-4][1-8]$/.test(value);
}

export function parseFdiNumber(value: string): FdiNumber {
  if (!isFdiNumber(value)) {
    throw new Error(`Backend returned invalid FDI tooth number: "${value}"`);
  }
  return value;
}
