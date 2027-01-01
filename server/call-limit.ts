/** A broken setting must not switch a daily limit off. */
export function providerCallLimit(value: string | undefined, fallback: number) {
  const parsed = value?.trim() ? Number(value) : NaN;
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : fallback;
}
