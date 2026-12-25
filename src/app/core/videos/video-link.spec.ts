import { readVideoLink } from './video-link';

describe('readVideoLink', () => {
  const youTube = 'https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?autoplay=1&rel=0';

  it.each([
    'https://youtu.be/aqz-KE-bpKQ?si=abc',
    'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=30s',
    'https://m.youtube.com/watch?app=desktop&v=aqz-KE-bpKQ',
    'https://youtube.com/shorts/aqz-KE-bpKQ',
    'https://www.youtube.com/live/aqz-KE-bpKQ',
    'https://www.youtube.com/embed/aqz-KE-bpKQ',
  ])('reads %s', (link) => {
    expect(readVideoLink(link)).toEqual({ site: 'YouTube', embedUrl: youTube });
  });

  it.each([
    ['https://vimeo.com/76979871', ''],
    ['https://vimeo.com/channels/staffpicks/76979871', ''],
    ['https://player.vimeo.com/video/76979871?h=8272103f6e', '&h=8272103f6e'],
    ['https://vimeo.com/76979871/8272103f6e', '&h=8272103f6e'],
  ])('reads %s', (link, code) => {
    expect(readVideoLink(link)).toEqual({
      site: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/76979871?autoplay=1&dnt=1${code}`,
    });
  });

  it('has no player for a link that is not one video', () => {
    expect(readVideoLink('https://www.youtube.com/@channel').embedUrl).toBeNull();
    expect(readVideoLink('https://www.youtube.com/watch?v=%22onload%3D1').embedUrl).toBeNull();
    expect(readVideoLink('https://vimeo.com/watch').embedUrl).toBeNull();
  });
});
