// Chromium baseline #46: 792,493 decoded bytes / 251,583 HTTP-encoded bytes.
export const MAX_INITIAL_BYTES=816_000;
export const MAX_ENCODED_BYTES=260_000;
export const MAX_GROWTH_RATIO=0.02;
export function assertInitialJsBudget(candidate,base,max=MAX_INITIAL_BYTES) {
  for (const value of [candidate,...(base===undefined?[]:[base])]) {
    if (!Number.isSafeInteger(value) || value<=0) throw Error('Medição de JS inválida');
  }
  const cap=base===undefined?max:Math.min(max,Math.floor(base*(1+MAX_GROWTH_RATIO)));
  if (candidate>cap) throw Error(`PEM-051: ${candidate} bytes de JS inicial superam o limite de ${cap}`);
}
