export type AboutMedia = {
  src: string;
  label: string;
  width: number;
  height: number;
  film?: boolean;
};
export const aboutStops: {
  distance: number;
  chapter: string;
  title: string;
  copy: string;
  detail: string;
  inscription: string;
  next: string;
  media: AboutMedia[];
}[];
export const ABOUT_END: number;

export function aboutMediaPreview(src: string): string;
