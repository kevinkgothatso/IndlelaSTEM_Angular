import { HttpEventType } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { Subscription } from 'rxjs';
import { QaService } from '../../../../core/qa/qa.service';
import { readApiError } from '../../../../shared/api-errors';
import { fileSize } from '../../../../shared/file-size';

/** The same types as in the API (VideoFileType). */
const CONTENT_TYPES: Record<string, string> = { mp4: 'video/mp4', webm: 'video/webm' };

export interface UploadedVideo {
  uploadId: string;
  sizeBytes: number;
}

/** Chooses a video file and uploads it at once, with a progress bar (FR-QA-20). */
@Component({
  selector: 'app-video-upload',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule],
  template: `
    <input
      #picker
      type="file"
      accept=".mp4,.webm,video/mp4,video/webm"
      hidden
      (change)="choose(picker.files?.[0])"
    />
    @if (uploading()) {
      <div class="line">
        <span class="name">{{ fileName() }}</span>
        <span aria-live="off">{{ percent() }}%</span>
        <button mat-button type="button" (click)="cancel()">Cancel upload</button>
      </div>
      <mat-progress-bar
        [mode]="percent() < 100 ? 'determinate' : 'indeterminate'"
        [value]="percent()"
        [attr.aria-label]="'Uploading ' + fileName()"
      />
    } @else {
      <div class="line">
        @if (label()) {
          <mat-icon class="done" aria-hidden="true">check_circle</mat-icon>
          <span class="name" role="status">{{ label() }}</span>
        }
        <button mat-stroked-button type="button" (click)="picker.click()">
          <mat-icon>upload</mat-icon>
          {{ label() ? 'Replace file' : 'Choose file' }}
        </button>
      </div>
    }
    <p class="hint">MP4 or WebM, at most {{ size(maxBytes()) }}.</p>
    @if (error()) {
      <p class="dialog-error" role="alert">{{ error() }}</p>
    }
  `,
  styleUrl: './video-upload.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoUpload {
  private readonly qaService = inject(QaService);
  private readonly picker = viewChild.required<ElementRef<HTMLInputElement>>('picker');

  readonly maxBytes = input.required<number>();
  /** Describes the file that the video already has. Empty when it has none. */
  readonly current = input('');
  /** Set by the dialog when the admin tried to save without a file, and here when an upload fails. */
  readonly error = model('');
  readonly uploading = model(false);
  readonly uploaded = output<UploadedVideo>();

  protected readonly label = linkedSignal(() => this.current());
  protected readonly fileName = signal('');
  protected readonly percent = signal(0);
  protected readonly size = fileSize;
  private request?: Subscription;

  constructor() {
    // Closing the dialog stops the upload.
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  protected choose(file: File | undefined): void {
    // Without this, choosing the same file again after an error does nothing.
    this.picker().nativeElement.value = '';
    if (!file) {
      return;
    }
    const contentType = CONTENT_TYPES[file.name.split('.').pop()!.toLowerCase()];
    if (!contentType) {
      this.error.set('Choose an MP4 or WebM file.');
      return;
    }
    if (file.size > this.maxBytes()) {
      this.error.set(
        `This file is ${fileSize(file.size)}. A video can be at most ${fileSize(this.maxBytes())}.`,
      );
      return;
    }

    this.error.set('');
    this.fileName.set(file.name);
    this.percent.set(0);
    this.uploading.set(true);
    // Some computers do not know the type of a .webm file, so then it comes from the name.
    this.request = this.qaService.uploadVideo(file, file.type || contentType).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress) {
          this.percent.set(Math.floor((event.loaded / file.size) * 100));
        } else if (event.type === HttpEventType.Response) {
          this.uploading.set(false);
          this.label.set(`${file.name} (${fileSize(file.size)})`);
          this.uploaded.emit({ uploadId: event.body!.id, sizeBytes: file.size });
        }
      },
      error: (err: unknown) => {
        this.uploading.set(false);
        this.error.set(readApiError(err, 'The upload failed. Please try again.').message);
      },
    });
  }

  protected cancel(): void {
    this.request?.unsubscribe();
    this.uploading.set(false);
  }
}
