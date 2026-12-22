import { fullRand, shortRand, withArticle } from './rand';

describe('rand formatting', () => {
  it('shortens amounts the way people say them', () => {
    expect(shortRand(60_000)).toBe('R60k');
    expect(shortRand(1_500_000)).toBe('R1.5m');
    expect(shortRand(2_000_000)).toBe('R2m');
    expect(shortRand(450)).toBe('R450');
  });

  it('writes full amounts with spaces between thousands', () => {
    expect(fullRand(60_000)).toBe('R 60 000');
    expect(fullRand(1_500_000)).toBe('R 1 500 000');
  });

  it('picks a or an', () => {
    expect(withArticle('software developer')).toBe('a software developer');
    expect(withArticle('engineer')).toBe('an engineer');
  });
});
