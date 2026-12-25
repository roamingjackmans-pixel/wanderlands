// Avatar creator: the table turns into a mirror (table.setMode('mirror')) and every change previews live.
import type { AvatarLook } from '../core/types';
import { btn, h, hex } from './dom';
import { CLOTH, DICE_COLORS, EYES, HATS, OUTFITS, PETS, randomLook, SKINS, SPECIES, TOKENS, TRIM } from './profile';
import { titleCase } from './words';
import { faceFromCamera, faceFromFile } from './facePhoto';

const LABELS: Record<string, string> = {
  none: 'None', wizard: 'Wizard hat', hood: 'Hood', horned: 'Horned helm', crown: 'Crown', plague: 'Plague mask', mask: 'Mask', flowers: 'Flower crown',
  robe: 'Robe', leather: 'Leathers', plate: 'Plate', rags: 'Rags', cloak: 'Cloak',
  toad: 'Toad', raven: 'Raven', slime: 'Slime', cat: 'Cat', wisp: 'Wisp', lizardfolk: 'Lizardfolk',
};
const label = (s: string): string => LABELS[s] ?? titleCase(s);

export function avatarScreen(start: AvatarLook, preview: (l: AvatarLook) => Promise<void> | void, onDone: (l: AvatarLook) => void, onCancel: (() => void) | null): HTMLElement {
  let look: AvatarLook = { ...start };
  const body = h('div', { class: 'form avatar-form' });
  // a new shape is sculpted in the background; say so if it takes more than a blink
  const status = h('span', { class: 'muted small avatar-status', role: 'status' });
  let shown = 0;
  const show = (): void => {
    const n = ++shown, t = setTimeout(() => { if (n === shown) status.textContent = 'Sculpting your new look…'; }, 250);
    void Promise.resolve(preview(look)).then(() => { clearTimeout(t); if (n === shown) status.textContent = ''; });
  };
  const root = h('div', { class: 'screen avatar-screen' }, h('div', { class: 'panel wood avatar-panel' },
    h('h1', { class: 'display' }, 'Look in the mirror'),
    h('p', { class: 'muted small' }, 'This is you at the table, in every game. Hold the right mouse button to look around.'),
    body, status,
    h('div', { class: 'row' },
      btn('Randomise', () => set(randomLook(Math.random, look.name))),
      onCancel ? btn('Cancel', onCancel) : null,
      btn('Done', () => onDone({ ...look, name: look.name.trim() || 'Wanderer' }), { cls: 'primary' }))));

  const set = (l: AvatarLook): void => {
    look = l;
    show();
    draw();
  };
  const patch = (p: Partial<AvatarLook>): void => set({ ...look, ...p });

  const chips = <K extends keyof AvatarLook>(title: string, key: K, values: readonly AvatarLook[K][]): HTMLElement =>
    h('div', { class: 'field' }, h('span', null, title), h('div', { class: 'seg wrap', role: 'radiogroup', 'aria-label': title },
      ...values.map((v) => h('button', {
        type: 'button', class: `btn small ${look[key] === v ? 'on' : ''}`, role: 'radio', 'aria-checked': String(look[key] === v),
        onclick: () => {
          const p = { [key]: v } as Partial<AvatarLook>;
          if (key === 'species') {
            const skins = SKINS[v as AvatarLook['species']];
            if (!skins.includes(look.skin)) p.skin = skins[0]!;
          }
          patch(p);
        },
      }, label(String(v))))));

  const swatches = (title: string, key: 'skin' | 'eyes' | 'outfitColor' | 'trimColor' | 'tokenColor' | 'diceColor', values: number[]): HTMLElement =>
    h('div', { class: 'field' }, h('span', null, title), h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': title },
      ...values.map((v) => h('button', {
        type: 'button', class: `swatch ${look[key] === v ? 'on' : ''}`, style: `--c:${hex(v)}`, role: 'radio',
        'aria-checked': String(look[key] === v), 'aria-label': `${title} ${hex(v)}`, onclick: () => patch({ [key]: v }),
      }))));

  const draw = (): void => {
    const name = h('input', { type: 'text', value: look.name, maxlength: 24, 'aria-label': 'Name' });
    name.addEventListener('input', () => { look = { ...look, name: name.value }; show(); });
    body.replaceChildren(
      h('label', { class: 'field' }, h('span', null, 'Name'), name),
      chips('Species', 'species', SPECIES),
      swatches('Skin', 'skin', SKINS[look.species]),
      swatches('Eyes', 'eyes', EYES),
      chips('Headwear', 'hat', HATS),
      chips('Outfit', 'outfit', OUTFITS),
      swatches('Outfit colour', 'outfitColor', CLOTH),
      swatches('Trim colour', 'trimColor', TRIM),
      chips('Pet', 'pet', PETS),
      swatches('Token colour', 'tokenColor', TOKENS),
      swatches('Dice colour', 'diceColor', DICE_COLORS),
      faceField());
  };

  // your own face, wrapped onto your avatar's (everyone at the table sees it)
  const faceNote = h('span', { class: 'small muted face-note' });
  const faceField = (): HTMLElement => {
    const file = h('input', { type: 'file', accept: 'image/*', capture: 'user', class: 'face-file', 'aria-label': 'Upload a photo of your face' }) as HTMLInputElement;
    file.addEventListener('change', () => {
      const f = file.files?.[0];
      if (!f) return;
      faceFromFile(f).then((face) => patch({ face }), (e: Error) => { faceNote.textContent = e.message; });
    });
    return h('div', { class: 'field face-field' }, h('span', null, 'Your face'),
      h('div', { class: 'row face-row' },
        look.face ? h('img', { class: 'face-thumb', src: look.face, alt: 'Your face' }) : null,
        btn('Take a photo', () => {
          faceFromCamera().then((face) => { if (face) patch({ face }); }, () => { faceNote.textContent = 'The camera is off or blocked: upload a photo instead.'; });
        }),
        btn('Upload a photo', () => file.click()),
        look.face ? btn('Remove', () => { const { face: _drop, ...rest } = look; set(rest); }) : null,
        file),
      faceNote);
  };
  draw();
  show();
  return root;
}
