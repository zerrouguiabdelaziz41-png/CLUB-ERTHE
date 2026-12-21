/** Keep browser-side email checks aligned with guest-registration database validation. */
export function isValidEmailAddress(value: string): boolean {
  const email = value.trim();
  return email.length <= 254 && /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(email);
}
