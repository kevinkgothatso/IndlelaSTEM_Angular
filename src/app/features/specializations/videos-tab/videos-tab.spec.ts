import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Video } from '../../../core/videos/videos.models';
import { VideosTab } from './videos-tab';

const upload: Video = {
  id: 'v1',
  title: 'A day as a developer',
  speakerName: 'Thandi',
  speakerJobTitle: 'Software developer',
  description: 'What I learned at university.',
  externalUrl: null,
};
const link: Video = {
  id: 'v2',
  title: 'My first job',
  speakerName: null,
  speakerJobTitle: null,
  description: null,
  externalUrl: 'https://youtu.be/aqz-KE-bpKQ',
};

describe('VideosTab', () => {
  let fixture: ComponentFixture<VideosTab>;
  const el = () => fixture.nativeElement as HTMLElement;
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);

  async function open(videos: Video[]): Promise<void> {
    TestBed.configureTestingModule({
      imports: [VideosTab],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(VideosTab);
    fixture.componentRef.setInput('slug', 'ict-devops');
    fixture.componentRef.setInput('active', true);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/specializations/ict-devops/videos')
      .flush(videos);
    await fixture.whenStable();
    fixture.detectChanges();
    pause.mockClear();
  }

  it('says "No videos yet" (FR-VID-06)', async () => {
    await open([]);
    expect(el().textContent?.trim()).toBe('No videos yet');
  });

  it('shows the title, speaker, job title and description (FR-VID-01)', async () => {
    await open([upload]);
    for (const text of [
      'A day as a developer',
      'Thandi, Software developer',
      'What I learned at university.',
    ]) {
      expect(el().textContent).toContain(text);
    }
  });

  it('plays an uploaded file in the page, and loads nothing before that (FR-VID-03, FR-VID-04)', async () => {
    await open([upload]);
    const player = el().querySelector('video')!;
    expect(player.getAttribute('src')).toBe('/api/videos/v1/stream');
    expect(player.preload).toBe('none');
    expect(player.controls).toBe(true);
    expect(player.autoplay).toBe(false);
  });

  it("opens the site's player of a link only after a press on play, and closes it with the tab", async () => {
    await open([upload, link]);
    expect(el().querySelector('iframe')).toBeNull();
    el().querySelector<HTMLButtonElement>('button[aria-label="Play My first job"]')!.click();
    fixture.detectChanges();
    expect(el().querySelector('iframe')!.src).toContain('youtube-nocookie.com/embed/aqz-KE-bpKQ');
    expect(pause).toHaveBeenCalledTimes(1);

    fixture.componentRef.setInput('active', false);
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el().querySelector('iframe')).toBeNull();
    expect(pause).toHaveBeenCalledTimes(2);
  });

  it('has only an icon to open a link on its site, and none for an uploaded file', async () => {
    await open([upload, link]);
    const icons = el().querySelectorAll<HTMLAnchorElement>('a.open');
    expect(icons.length).toBe(1);
    expect(icons[0].href).toBe(link.externalUrl);
    expect(icons[0].getAttribute('aria-label')).toBe('Open My first job on YouTube');
    expect(el().textContent).not.toContain('Open on');
  });

  it('only links to a channel, which has no player', async () => {
    await open([{ ...link, externalUrl: 'https://www.youtube.com/@channel' }]);
    expect(el().querySelector('button')).toBeNull();
    expect(el().querySelector<HTMLAnchorElement>('a.cover')!.target).toBe('_blank');
  });

  it('says so when a file cannot be played', async () => {
    await open([upload]);
    el().querySelector('video')!.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(el().querySelector('[role=alert]')).not.toBeNull();
  });
});
