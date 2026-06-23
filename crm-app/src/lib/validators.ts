export function validateIsraeliId(id: string): boolean {
  const cleaned = id.replace(/\D/g, '');
  if (cleaned.length !== 9) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    let digit = parseInt(cleaned[i]) * ((i % 2) + 1);
    if (digit > 9) digit -= 9;
    sum += digit;
  }
  return sum % 10 === 0;
}

export function validateIsraeliCompanyNumber(num: string): boolean {
  const cleaned = num.replace(/\D/g, '');
  if (cleaned.length !== 9) return false;
  const digits = cleaned.split('').map(Number);
  if (digits[0] !== 5 && digits[0] !== 6) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) {
    let d = digits[i] * ((i % 2 === 0) ? 1 : 2);
    if (d > 9) d -= 9;
    sum += d;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return checkDigit === digits[8];
}

export function validateIsraeliIdOrCompany(value: string): boolean {
  return validateIsraeliId(value) || validateIsraeliCompanyNumber(value);
}

export function validateIsraeliPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^0(5[0-9]|[2-9][0-9])\d{7}$/.test(cleaned);
}

export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 10) {
    return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return phone;
}
