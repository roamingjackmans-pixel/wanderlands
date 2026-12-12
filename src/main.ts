// Wander Lands: boot the app over the three.js canvas.
import { App } from './app';

const canvas = document.getElementById('scene') as HTMLCanvasElement | null;
const ui = document.getElementById('ui');
if (!canvas || !ui) throw new Error('index.html needs canvas#scene and div#ui');

const app = new App(canvas, ui);
app.start();
