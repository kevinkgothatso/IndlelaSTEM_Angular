import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { QaVideo } from '../../../../core/qa/qa.models';
import { fileSize } from '../../../../shared/file-size';
import { ruleMessage, textOrNull, textRule } from '../../../../shared/text-rule';
import { UploadedVideo, VideoUpload } from '../video-upload/video-upload';

/** The same sites as in the API (SaveVideoRequest). */
const VIDEO_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
];

export interface VideoDialogData {
  /** null adds a new video. */
  video: QaVideo | null;
  maxVideoBytes: number;
}

/** Add or edit one video: an uploaded file or a link (FR-QA-12). Closes with the video; it is saved with the form. */
@Component({
  selector: 'app-video-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatButtonToggleModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    VideoUpload,
  ],
  templateUrl: './video-dialog.html',
  styleUrl: './video-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoDialog {
  private readonly dialogRef = inject(MatDialogRef<VideoDialog, QaVideo>);
  private readonly data = inject<VideoDialogData>(MAT_DIALOG_DATA);
  protected readonly video = this.data.video;
  protected readonly maxVideoBytes = this.data.maxVideoBytes;

  protected readonly source = signal<'file' | 'link'>(this.video?.url === null ? 'file' : 'link');
  private readonly hasFile = this.video?.url === null;
  protected readonly currentFile = this.hasFile
    ? `Uploaded file (${fileSize(this.video?.sizeBytes ?? 0)})`
    : '';
  private newFile: UploadedVideo | null = null;
  protected readonly uploading = signal(false);
  protected readonly fileError = signal('');

  protected readonly form = inject(FormBuilder).nonNullable.group({
    url: [this.video?.url ?? '', [textRule('the link to the video', { max: 400 }), videoLink]],
    title: [this.video?.title ?? '', textRule('a title', { max: 150 })],
    speakerName: [this.video?.speakerName ?? '', textRule('a name', { max: 100, required: false })],
    speakerJobTitle: [
      this.video?.speakerJobTitle ?? '',
      textRule('a job title', { max: 100, required: false }),
    ],
    description: [
      this.video?.description ?? '',
      textRule('a description', { max: 1000, required: false }),
    ],
  });

  protected readonly message = ruleMessage;

  constructor() {
    this.choose(this.source());
  }

  protected choose(source: 'file' | 'link'): void {
    this.source.set(source);
    // A disabled control is not checked.
    this.form.controls.url[source === 'link' ? 'enable' : 'disable']();
  }

  protected onUploaded(file: UploadedVideo): void {
    this.newFile = file;
  }

  protected save(): void {
    const isFile = this.source() === 'file';
    const fileMissing = isFile && !this.newFile && !this.hasFile;
    if (fileMissing) {
      this.fileError.set('Choose a video file.');
    }
    if (this.form.invalid || fileMissing) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.dialogRef.close({
      id: this.video?.id ?? null,
      url: isFile ? null : value.url.trim(),
      uploadId: isFile ? (this.newFile?.uploadId ?? this.video?.uploadId) : undefined,
      sizeBytes: isFile ? (this.newFile?.sizeBytes ?? this.video?.sizeBytes ?? null) : null,
      title: value.title.trim(),
      speakerName: textOrNull(value.speakerName),
      speakerJobTitle: textOrNull(value.speakerJobTitle),
      description: textOrNull(value.description),
    });
  }
}

function videoLink(control: AbstractControl<string>): ValidationErrors | null {
  const text = control.value.trim();
  if (!text) {
    return null;
  }
  const url = URL.canParse(text) ? new URL(text) : null;
  return url?.protocol === 'https:' &&
    VIDEO_HOSTS.includes(url.hostname) &&
    url.pathname + url.search !== '/'
    ? null
    : { message: 'Enter a YouTube or Vimeo link that starts with https://.' };
}
