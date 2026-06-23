import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatDate(dateString: string): string {
  try {
    return format(new Date(dateString), 'dd/MM/yyyy', { locale: he });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString: string): string {
  try {
    return format(new Date(dateString), 'dd/MM/yyyy HH:mm', { locale: he });
  } catch {
    return dateString;
  }
}

export function getDebtAgingCategory(openedDate: string): string {
  const days = Math.floor((Date.now() - new Date(openedDate).getTime()) / (1000 * 60 * 60 * 24));
  if (days <= 30) return 'שוטף';
  if (days <= 60) return '30-60 יום';
  if (days <= 90) return '60-90 יום';
  return 'מעל 90 יום';
}

export function getDebtAgingDays(openedDate: string): number {
  return Math.floor((Date.now() - new Date(openedDate).getTime()) / (1000 * 60 * 60 * 24));
}
