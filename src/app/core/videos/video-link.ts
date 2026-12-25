export interface VideoLink {
  site: 'YouTube' | 'Vimeo';
  /** The address of the site's player. null when the link is not to one video, for example a channel. */
  embedUrl: string | null;
}

/**
 * Reads a YouTube or Vimeo link. The player address is built from the video's id alone, so nothing else in
 * the link reaches the page. The players start at once, because they are only shown after the user pressed
 * play (FR-VID-04).
 */
export function readVideoLink(link: string): VideoLink {
  const url = new URL(link);
  const path = url.pathname.split('/').filter((part) => part);

  if (url.hostname.endsWith('vimeo.com')) {
    // vimeo.com/123, vimeo.com/channels/name/123, player.vimeo.com/video/123. An unlisted video also has
    // a code: vimeo.com/123/abc or ?h=abc.
    const index = path.findIndex((part) => /^\d+$/.test(part));
    if (index < 0) {
      return { site: 'Vimeo', embedUrl: null };
    }
    const code = [url.searchParams.get('h'), path[index + 1]].find(
      (c) => c && /^[\da-f]+$/i.test(c),
    );
    return {
      site: 'Vimeo',
      embedUrl: `https://player.vimeo.com/video/${path[index]}?autoplay=1&dnt=1${code ? `&h=${code}` : ''}`,
    };
  }

  // youtu.be/ID, youtube.com/watch?v=ID, and youtube.com/embed/ID, /shorts/ID or /live/ID.
  const id =
    url.hostname === 'youtu.be'
      ? path[0]
      : path[0] === 'watch'
        ? url.searchParams.get('v')
        : ['embed', 'shorts', 'live'].includes(path[0])
          ? path[1]
          : null;
  return {
    site: 'YouTube',
    embedUrl:
      id && /^[\w-]{11}$/.test(id)
        ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`
        : null,
  };
}
