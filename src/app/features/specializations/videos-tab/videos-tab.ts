import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DomSanitizer } from '@angular/platform-browser';
import { readVideoLink } from '../../../core/videos/video-link';
import { VideosService } from '../../../core/videos/videos.service';

/**
 * The Videos tab for an enrolled user (FR-VID): uploaded files play in the browser's own player, and
 * YouTube and Vimeo links in the site's player. Nothing is loaded from a video, or from those sites,
 * before the user presses play (FR-VID-04, NFR-PERF-05).
 */
@Component({
  selector: 'app-videos-tab',
  imports: [MatIconModule, MatProgressSpinnerModule],
  templateUrl: './videos-tab.html',
  styleUrl: './videos-tab.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideosTab {
  private readonly videosService = inject(VideosService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly slug = input.required<string>();
  /** False while another tab is open. The page keeps this tab, so a video would go on playing. */
  readonly active = input.required<boolean>();

  protected readonly videos = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.videosService.getVideos(slug),
  });

  protected readonly cards = computed(() =>
    (this.videos.hasValue() ? this.videos.value() : []).map((video) => {
      const link = video.externalUrl ? readVideoLink(video.externalUrl) : null;
      return {
        ...video,
        speaker: [video.speakerName, video.speakerJobTitle].filter((text) => text).join(', '),
        streamUrl: this.videosService.streamUrl(video.id),
        site: link?.site,
        // Safe: readVideoLink builds the address from a checked video id.
        embedUrl: link?.embedUrl
          ? this.sanitizer.bypassSecurityTrustResourceUrl(link.embedUrl)
          : null,
      };
    }),
  );

  /** The link whose player is shown. One video plays at a time. */
  protected readonly openLink = signal<string | null>(null);
  /** Uploaded files that the browser could not play. */
  protected readonly failed = signal<ReadonlySet<string>>(new Set());

  constructor() {
    effect(() => {
      if (!this.active()) {
        this.openLink.set(null);
        this.pauseFiles();
      }
    });
  }

  protected playLink(id: string): void {
    this.pauseFiles();
    this.openLink.set(id);
  }

  protected onFilePlay(event: Event): void {
    this.openLink.set(null);
    this.pauseFiles(event.target);
  }

  protected onFileError(id: string): void {
    this.failed.update((ids) => new Set(ids).add(id));
  }

  private pauseFiles(except: EventTarget | null = null): void {
    for (const player of this.host.nativeElement.querySelectorAll('video')) {
      if (player !== except) {
        player.pause();
      }
    }
  }
}
