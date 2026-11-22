// Optional offline narrator voice. Synthesis runs in a worker thread
// (onnxruntime-node + eSpeak-NG wasm phonemizer) from resources/kokoro; the UI fetches
// webhapp://.../__rr/kokoro/... and gets raw 24 kHz float32 PCM back.
import path from 'path';
import fs from 'fs';
import os from 'os';
import { Worker } from 'worker_threads';
import { RESOURCES_DIRECTORY } from './const';

const DIR = path.join(RESOURCES_DIRECTORY, 'kokoro');
const VOICES: { id: string; label: string; lang: string; speed?: number; file?: string }[] = [
  { id: 'bm_george', label: 'George · British man', lang: 'en-GB' },
  { id: 'bm_fable', label: 'Fable · British man', lang: 'en-GB' },
  { id: 'bf_emma', label: 'Emma · British woman', lang: 'en-GB' },
  { id: 'bf_isabella', label: 'Isabella · British woman', lang: 'en-GB' },
  { id: 'af_heart', label: 'Heart · American woman', lang: 'en-US' },
  { id: 'af_bella', label: 'Bella · American woman', lang: 'en-US' },
  { id: 'am_michael', label: 'Michael · American man', lang: 'en-US' },
  // Australian: Piper en_AU-librivox-medium (CC BY 4.0), speaker numbers
  { id: 'au_5', label: 'Banjo · Australian man', lang: 'en-AU', speed: 1, file: 'piper' },
  { id: 'au_6', label: 'Flynn · Australian man', lang: 'en-AU', speed: 1, file: 'piper' },
  { id: 'au_3', label: 'Kirra · Australian woman', lang: 'en-AU', speed: 1, file: 'piper' },
  { id: 'au_9', label: 'Willow · Australian woman', lang: 'en-AU', speed: 1, file: 'piper' },
  { id: 'au_1', label: 'Bindi · Australian woman', lang: 'en-AU', speed: 1, file: 'piper' },
];
type Out = { pcm: Uint8Array<ArrayBuffer>; rate: number };
type Job = { res: (b: Out) => void; rej: (e: Error) => void };
let worker: Worker | null = null;
let ready: Promise<void> | null = null;
let seq = 0;
const jobs = new Map<number, Job>();

function available(): boolean {
  return fs.existsSync(path.join(DIR, 'engine.cjs')) && fs.existsSync(path.join(DIR, 'kokoro-q8.onnx'));
}
function voiceList() {
  return VOICES.filter((v) =>
    v.file === 'piper'
      ? fs.existsSync(path.join(DIR, 'piper', 'en_AU-librivox-medium.onnx'))
      : fs.existsSync(path.join(DIR, 'voices', v.id + '.bin'))
  );
}
function start(): Promise<void> {
  if (ready) return ready;
  ready = new Promise<void>((resolve, reject) => {
    const threads = Math.max(1, Math.min(8, os.cpus().length - 1));
    const w = new Worker(path.join(DIR, 'engine.cjs'), { workerData: { kokoro: true, threads } });
    worker = w;
    w.on('message', (m) => {
      if (m && 'ready' in m) return m.ready ? resolve() : reject(new Error(m.error || 'kokoro load failed'));
      const j = jobs.get(m.id);
      if (!j) return;
      jobs.delete(m.id);
      if (m.error) j.rej(new Error(m.error));
      else j.res({ pcm: new Uint8Array(m.pcm.buffer as ArrayBuffer, m.pcm.byteOffset, m.pcm.byteLength), rate: m.rate || 24000 });
    });
    const dead = (e: unknown) => {
      console.error('[kokoro] worker stopped', e);
      worker = null;
      ready = null;
      reject(e instanceof Error ? e : new Error(String(e)));
      for (const j of jobs.values()) j.rej(new Error('kokoro worker stopped'));
      jobs.clear();
    };
    w.on('error', dead);
    w.on('exit', (code) => { if (worker === w) dead(new Error('exit ' + code)); });
  });
  ready.catch(() => {});
  return ready;
}
async function synth(text: string, voice: string, speed: number): Promise<Out> {
  await start();
  return new Promise<Out>((res, rej) => {
    const id = ++seq;
    jobs.set(id, { res, rej });
    worker!.postMessage({ id, text, voice, speed });
  });
}

const json = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

export async function kokoroApi(cmd: string, params: URLSearchParams): Promise<Response> {
  if (cmd === 'info') return json({ ok: available(), voices: available() ? voiceList() : [], defaultVoice: 'bm_george', speed: 0.95 });
  if (!available()) return json({ error: 'Kokoro voice not installed' }, 404);
  if (cmd === 'warm') {
    try { await start(); return json({ ok: true }); } catch (e) { return json({ ok: false, error: String(e) }, 500); }
  }
  if (cmd === 'tts') {
    const text = (params.get('text') || '').slice(0, 1200);
    const voice = params.get('voice') || 'bm_george';
    let speed = parseFloat(params.get('speed') || '0.95');
    if (!isFinite(speed)) speed = 0.95;
    speed = Math.max(0.5, Math.min(2, speed));
    if (!voiceList().some((v) => v.id === voice)) return json({ error: 'unknown voice' }, 400);
    try {
      const t0 = Date.now();
      const out = await synth(text, voice, speed);
      return new Response(out.pcm, {
        status: 200,
        headers: { 'Content-Type': 'application/octet-stream', 'X-Sample-Rate': String(out.rate), 'X-Synth-Ms': String(Date.now() - t0) },
      });
    } catch (e) {
      return json({ error: String((e as Error).message || e) }, 500);
    }
  }
  return json({ error: 'unknown' }, 404);
}
