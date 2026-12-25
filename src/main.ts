// Wander Lands: boot the app over the three.js canvas.
import { App } from './app';
import { sculptReady } from './scene/figure';

const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
const ui = document.getElementById('ui');
if (!canvas || !ui) throw new Error('index.html needs canvas#scene and div#ui');

// the furniture is carved as the table is built, so wait the few milliseconds the mesh thinner takes to load
void sculptReady.then(() => new App(canvas, ui).start());
