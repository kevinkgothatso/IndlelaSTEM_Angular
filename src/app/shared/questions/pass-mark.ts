/** Same pass mark as the API (SRS 7.2). Only used for the label next to a stored score. */
export function passLabel(scorePercent: number): 'Pass' | 'Fail' {
  return scorePercent >= 50 ? 'Pass' : 'Fail';
}
