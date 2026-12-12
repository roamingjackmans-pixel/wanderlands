// Which microphone the voice chat uses and which speaker plays the other players' voices, per browser. Ported from
// Roleplay20 (client/src/lib/audioDevices.js + shared/audioPick.js), which works well at the owner's table.
//
// The choice is remembered on this device (localStorage), by the device's id and its name, so it is found again even
// when a browser hands out new ids. A chosen device that isn't plugged in is skipped (the computer's default is used)
// until it comes back, and then it is used again by itself.

const KEY = 'wl.audioDevices';
const media: MediaDevices | null = typeof navigator !== 'undefined' && navigator.mediaDevices ? navigator.mediaDevices : null;

export interface Device { id: string; label: string }
interface Saved { mic?: Device | null; speaker?: Device | null }

/** Can this browser send audio to a chosen speaker? (Chrome, Edge, Firefox: yes; Safari: no.) */
export const outputPickSupported = typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
/** Can it list microphones at all? */
export const inputPickSupported = !!media?.enumerateDevices && !!media?.getUserMedia;

/**
 * saved = the device the player chose (null = the computer's default); list = devices now.
 * → { id, missing }: id '' means use the default; missing = they chose a device that isn't here (using the default).
 * Found by id first, then by name; a name shared by two devices is ambiguous and not used.
 */
export function pickDevice(saved: Device | null | undefined, list: Device[] = []): { id: string; missing: boolean } {
  if (!saved || !saved.id) return { id: '', missing: false };
  const byId = list.find((d) => d.id === saved.id);
  if (byId) return { id: byId.id, missing: false };
  const norm = (s: string): string => String(s || '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').trim().toLowerCase();
  const want = norm(saved.label);
  if (want) {
    const named = list.filter((d) => norm(d.label) === want);
    if (named.length === 1) return { id: named[0]!.id, missing: false };
  }
  return { id: '', missing: true };
}

/** A readable name: the browser's label without the USB id on the end, or "Microphone 2" before names are allowed. */
export function deviceLabel(label: string, kind: string, i = 0): string {
  const clean = String(label || '').replace(/\s*\([0-9a-f]{4}:[0-9a-f]{4}\)\s*$/i, '').trim();
  if (clean) return clean;
  return `${kind === 'audiooutput' ? 'Speaker' : 'Microphone'} ${i + 1}`;
}

function loadSaved(): Saved {
  try {
    return (JSON.parse(localStorage.getItem(KEY) || '{}') as Saved) || {};
  } catch {
    return {};
  }
}

export const devices = {
  saved: loadSaved(),
  inputs: [] as Device[], // microphones (no "default"/"communications" aliases)
  outputs: [] as Device[], // speakers and headphones
  named: false, // the browser shows device names (only once the mic has been allowed)
  micId: '', // the mic in use right now ('' = the computer's default)
  speakerId: '',
  micMissing: false,
  speakerMissing: false,
};

const micListeners = new Set<(id: string) => void>();
const speakerListeners = new Set<(id: string) => void>();
const listListeners = new Set<() => void>();
/** Called with the new mic id ('' = default) whenever the mic in use changes (a new pick, plugged in or out). */
export function onMicChange(fn: (id: string) => void): () => void {
  micListeners.add(fn);
  return () => micListeners.delete(fn);
}
/** Called with the new speaker id whenever the speaker in use changes. */
export function onSpeakerChange(fn: (id: string) => void): () => void {
  speakerListeners.add(fn);
  return () => speakerListeners.delete(fn);
}
/** Called whenever the device lists or the choice change (for the settings screen). */
export function onDevicesChange(fn: () => void): () => void {
  listListeners.add(fn);
  return () => listListeners.delete(fn);
}

function resolve(): void {
  const mic = pickDevice(devices.saved.mic, devices.inputs);
  const speaker = outputPickSupported ? pickDevice(devices.saved.speaker, devices.outputs) : { id: '', missing: false };
  const prev = { mic: devices.micId, speaker: devices.speakerId };
  Object.assign(devices, { micId: mic.id, micMissing: mic.missing, speakerId: speaker.id, speakerMissing: speaker.missing });
  if (prev.mic !== mic.id) for (const f of micListeners) try { f(mic.id); } catch (e) { console.warn('[audio] mic', e); }
  if (prev.speaker !== speaker.id) for (const f of speakerListeners) try { f(speaker.id); } catch (e) { console.warn('[audio] speaker', e); }
  for (const f of listListeners) try { f(); } catch { /* a closed screen */ }
}

/** Read the device lists again (on start, when something is plugged in or out, after the mic is allowed). */
export async function refreshDevices(): Promise<void> {
  if (!media?.enumerateDevices) return;
  let list: MediaDeviceInfo[] = [];
  try {
    list = await media.enumerateDevices();
  } catch {
    return;
  }
  // "default" and "communications" are Chrome's aliases for the computer's choice: that is our "Default" entry
  const real = (kind: MediaDeviceKind): Device[] => list
    .filter((d) => d.kind === kind && d.deviceId && d.deviceId !== 'default' && d.deviceId !== 'communications')
    .map((d, i) => ({ id: d.deviceId, label: deviceLabel(d.label, kind, i) }));
  devices.inputs = real('audioinput');
  devices.outputs = real('audiooutput');
  devices.named = list.some((d) => d.label);
  resolve();
}

/** Ask for the microphone once, so the browser shows device names. Returns false if it was blocked. */
export async function allowDeviceNames(): Promise<boolean> {
  if (!media?.getUserMedia) return false;
  try {
    const s = await media.getUserMedia({ audio: true });
    for (const t of s.getTracks()) t.stop();
    await refreshDevices();
    return true;
  } catch {
    return false;
  }
}

function save(saved: Saved): void {
  devices.saved = saved;
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    /* private window: just for now */
  }
  resolve();
}

/** Pick a microphone by id ('' = the computer's default). */
export function chooseMic(id: string): void {
  const d = devices.inputs.find((x) => x.id === id);
  save({ ...devices.saved, mic: d ? { id: d.id, label: d.label } : null });
}

/** Pick a speaker by id ('' = the computer's default). */
export function chooseSpeaker(id: string): void {
  const d = devices.outputs.find((x) => x.id === id);
  save({ ...devices.saved, speaker: d ? { id: d.id, label: d.label } : null });
}

/** getUserMedia audio constraints for the chosen mic (plus the given processing options). */
export function micConstraints(extra: MediaTrackConstraints = {}): MediaTrackConstraints {
  const id = devices.micId;
  return id ? { ...extra, deviceId: { exact: id } } : { ...extra };
}

/** Get the chosen microphone; if it can't be opened (unplugged a moment ago, or busy), fall back to the default. */
export async function openMic(extra: MediaTrackConstraints = {}): Promise<MediaStream> {
  if (!media?.getUserMedia) throw new Error('This browser has no microphone access.');
  try {
    return await media.getUserMedia({ audio: micConstraints(extra) });
  } catch (e) {
    if (!devices.micId || (e as { name?: string })?.name === 'NotAllowedError') throw e;
    return media.getUserMedia({ audio: { ...extra } });
  }
}

/** Send an <audio> element to the chosen speaker. Safe to call on any browser. */
export async function routeElement(el: HTMLAudioElement | null, id = devices.speakerId): Promise<void> {
  if (!el || !outputPickSupported) return;
  const sink = el as HTMLAudioElement & { sinkId?: string; setSinkId?: (id: string) => Promise<void> };
  try {
    if (sink.sinkId !== id) await sink.setSinkId?.(id);
  } catch (e) {
    console.warn('[audio] setSinkId', e);
  }
}

if (media?.addEventListener) {
  media.addEventListener('devicechange', () => void refreshDevices());
  void refreshDevices();
}
