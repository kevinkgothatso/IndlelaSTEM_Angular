/** Short rand amounts as people say them: 60000 is "R60k", 1500000 is "R1.5m". */
export function shortRand(amount: number): string {
  if (amount >= 1_000_000) {
    return `R${trim(amount / 1_000_000)}m`;
  }
  if (amount >= 1_000) {
    return `R${trim(amount / 1_000)}k`;
  }
  return `R${amount}`;
}

/** Full rand amounts with a space as the thousands separator: "R 1 500 000" (SRS 7.4). */
export function fullRand(amount: number): string {
  return `R ${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`;
}

/** "a software developer", "an IT technician". */
export function withArticle(noun: string): string {
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}

function trim(value: number): string {
  return (Math.round(value * 10) / 10).toString();
}
