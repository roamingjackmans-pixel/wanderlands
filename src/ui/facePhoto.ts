// Your face on your avatar: a photo from the camera or a file, cropped to a centred square and shrunk to a small
// JPEG (a data URL of a few KB) that rides in the avatar look, so the other seats see it on your head.
import { btn, h } from './dom';

export const FACE_SIZE = 128;
/** Longest face data URL accepted from a profile or another seat (a 128 px JPEG is far below this). */
export const FACE_MAX = 40_000;

/** Is this a face picture we made (a small JPEG data URL)? */
export function isFace(x: unknown): x is string {
  return typeof x === 'string' && x.startsWith('data:image/jpeg;base64,') && x.length <= FACE_MAX;
}

/** Draw the centre square of a picture (the face, if it was framed in the middle) into a small JPEG. */
function toFace(src: CanvasImageSource, w: number, h0: number, mirror: boolean): string {
  const c = document.createElement('canvas');
  c.width = c.height = FACE_SIZE;
  const g = c.getContext('2d')!;
  const side = Math.min(w, h0) * 0.8; // a little inside the frame: mostly face, less background
  const sx = (w - side) / 2, sy = Math.max(0, (h0 - side) / 2 - side * 0.05);
  if (mirror) { g.translate(FACE_SIZE, 0); g.scale(-1, 1); }
  g.drawImage(src, sx, sy, side, side, 0, 0, FACE_SIZE, FACE_SIZE);
  return c.toDataURL('image/jpeg', 0.78);
}

/** A picture file (an upload, or a phone camera shot) → a face. */
export function faceFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(toFace(img, img.naturalWidth, img.naturalHeight, false)); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a picture we can read.')); };
    img.src = url;
  });
}

/**
 * Take a photo with the camera: a small window with the live picture (mirrored, like a mirror) and a circle to put
 * your face in. Resolves with the face, or null if cancelled; rejects if there is no camera or it was refused.
 */
export async function faceFromCamera(): Promise<string | null> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('No camera here: upload a photo instead.');
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  return new Promise((resolve) => {
    const video = h('video', { class: 'face-video', autoplay: true, playsinline: true, muted: true }) as HTMLVideoElement;
    video.muted = true;
    video.srcObject = stream;
    const close = (face: string | null): void => {
      for (const t of stream.getTracks()) t.stop();
      overlay.remove();
      resolve(face);
    };
    const overlay = h('div', { class: 'overlay face-cam', role: 'dialog', 'aria-label': 'Take a photo of your face' },
      h('div', { class: 'panel wood face-panel' },
        h('h2', { class: 'display' }, 'Your face'),
        h('div', { class: 'face-frame' }, video, h('div', { class: 'face-ring', 'aria-hidden': 'true' })),
        h('p', { class: 'small muted' }, 'Put your face in the circle, then take the photo.'),
        h('div', { class: 'row' },
          btn('Cancel', () => close(null)),
          btn('Take photo', () => close(video.videoWidth ? toFace(video, video.videoWidth, video.videoHeight, false) : null), { cls: 'primary' }))));
    document.body.append(overlay);
  });
}
