import BigNumber from 'bignumber.js';

BigNumber.config({ DECIMAL_PLACES: 2, ROUNDING_MODE: BigNumber.ROUND_HALF_UP });

export function calculateLegalInterest(
  principal: number,
  annualRatePercent: number,
  startDate: Date,
  endDate: Date = new Date()
): { interest: number; total: number; days: number } {
  const p = new BigNumber(principal);
  const rate = new BigNumber(annualRatePercent).dividedBy(100);
  const msPerDay = new BigNumber(1000 * 60 * 60 * 24);
  const days = new BigNumber(endDate.getTime() - startDate.getTime()).dividedBy(msPerDay).integerValue();
  const dailyRate = rate.dividedBy(365);
  const interest = p.multipliedBy(dailyRate).multipliedBy(days);
  return {
    interest: interest.toNumber(),
    total: p.plus(interest).toNumber(),
    days: days.toNumber(),
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('he-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('he-IL').format(num);
}
