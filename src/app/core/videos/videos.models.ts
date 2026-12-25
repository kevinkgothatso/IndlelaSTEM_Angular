/** One video of a specialization (FR-VID-01). */
export interface Video {
  id: string;
  title: string;
  speakerName: string | null;
  speakerJobTitle: string | null;
  description: string | null;
  /** YouTube or Vimeo. null for an uploaded file, which plays from `VideosService.streamUrl`. */
  externalUrl: string | null;
}
