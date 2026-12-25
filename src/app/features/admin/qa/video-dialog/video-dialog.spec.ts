import { HttpEventType, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { QaVideo } from '../../../../core/qa/qa.models';
import { VideoDialog } from './video-dialog';

const uploadUrl = '/api/admin/uploads/videos';
const saved: QaVideo = {
  id: 7,
  url: null,
  sizeBytes: 2 * 1024 * 1024,
  title: 'My first job',
  speakerName: null,
  speakerJobTitle: null,
  description: null,
};

describe('VideoDialog', () => {
  let fixture: ComponentFixture<VideoDialog>;
  let http: HttpTestingController;
  const close = vi.fn();
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(el().querySelectorAll('button')).find((b) => b.textContent?.includes(text))!;

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(video: QaVideo | null): Promise<void> {
    close.mockClear();
    TestBed.configureTestingModule({
      imports: [VideoDialog],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: { video, maxVideoBytes: 100 } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(VideoDialog);
    await settle();
  }

  async function chooseFile(file: File): Promise<void> {
    const picker = el().querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(picker, 'files', { value: [file], configurable: true });
    picker.dispatchEvent(new Event('change'));
    await settle();
  }

  async function type(name: string, text: string): Promise<void> {
    const input = el().querySelector<HTMLInputElement>(`[formControlName=${name}]`)!;
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await settle();
  }

  afterEach(() => http.verify());

  it('uploads a file with its progress, then closes with the upload (FR-QA-20)', async () => {
    await open(null);
    button('Upload a file').click();
    await type('title', 'My first job');
    button('Add video').click();
    await settle();
    expect(el().textContent).toContain('Choose a video file.');
    expect(close).not.toHaveBeenCalled();

    await chooseFile(new File(['1234567890'], 'talk.webm'));
    const upload = http.expectOne(`${uploadUrl}?fileName=talk.webm`);
    expect(upload.request.headers.get('Content-Type')).toBe('video/webm');
    upload.event({ type: HttpEventType.UploadProgress, loaded: 4, total: 10 });
    await settle();
    expect(el().textContent).toContain('40%');
    expect(button('Uploading...').disabled).toBe(true);

    upload.flush({ id: 'u1' });
    await settle();
    button('Add video').click();
    expect(close).toHaveBeenCalledWith(
      expect.objectContaining({ id: null, url: null, uploadId: 'u1', sizeBytes: 10 }),
    );
  });

  it('refuses other files and files that are too large', async () => {
    await open(null);
    button('Upload a file').click();
    await chooseFile(new File(['1'], 'talk.mov'));
    expect(el().textContent).toContain('Choose an MP4 or WebM file.');
    await chooseFile(new File(['1'.repeat(101)], 'talk.mp4'));
    expect(el().textContent).toContain('A video can be at most');
  });

  it('keeps the file of a saved video when only the title changes', async () => {
    await open(saved);
    expect(el().textContent).toContain('Uploaded file (2 MB)');
    await type('title', 'Another title');
    button('Update video').click();
    expect(close.mock.calls[0][0]).toMatchObject({ id: 7, url: null, title: 'Another title' });
    expect(close.mock.calls[0][0].uploadId).toBeUndefined();
  });
});
