/** Phones are left out: the models are too big for them. */
export const isPhone = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  || (navigator as Navigator & { userAgentData?: { mobile?: boolean } }).userAgentData?.mobile === true;

/** A first guess that needs no waiting, so the line's place can be kept while localEngine.ts looks properly. */
export const localPossible = () => !isPhone() && (("gpu" in navigator && ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) >= 8) || "LanguageModel" in globalThis);
