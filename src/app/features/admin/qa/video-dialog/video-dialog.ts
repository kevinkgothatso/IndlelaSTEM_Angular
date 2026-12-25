import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { QaVideo } from '../../../../core/qa/qa.models';
import { ruleMessage, textOrNull, textRule } from '../../../../shared/text-rule';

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

/** Add or edit one video link (FR-QA-12). Closes with the video; it is saved with the form. */
@Component({
  selector: 'app-video-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
  ],
  templateUrl: './video-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoDialog {
  private readonly dialogRef = inject(MatDialogRef<VideoDialog, QaVideo>);
  /** null adds a new video. */
  protected readonly video = inject<QaVideo | null>(MAT_DIALOG_DATA);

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

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    this.dialogRef.close({
      id: this.video?.id ?? null,
      url: value.url.trim(),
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
