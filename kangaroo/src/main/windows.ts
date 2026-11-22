import path from 'path';
import fs from 'fs';
import url from 'url';
import { AppAuthenticationToken, InstalledAppId } from '@holochain/client';
import {
  BrowserWindow,
  NativeImage,
  nativeImage,
  net,
  powerSaveBlocker,
  session,
  shell,
} from 'electron';
import { is } from '@electron-toolkit/utils';
import { app } from 'electron';

// Glowjack does not fetch a remote catalog. These helpers stay as local-only stubs.
const RR_REMOTE_PREFIXES = ['reader/books/', 'amp/sf/'];
const RR_FRESH_PREFIXES = ['amp/radio/'];
const RR_PROXY_PREFIXES = ['draw/api/', 'slither-ws/status'];
const RR_BOOKS = 'reader/books/';
const rrCacheRoot = () => path.join(app.getPath('userData'), 'rr-cache');
const rrJson = (o: unknown, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const rrSafeId = (id: string) => /^[a-z0-9][a-z0-9-]{0,80}$/.test(id);

async function rrRemoteCached(rel: string): Promise<Response> {
  void rel;
  return new Response('Not found', { status: 404 });
}

async function rrRemoteFresh(rel: string): Promise<Response> {
  void rel;
  return new Response('Not found', { status: 404 });
}

async function rrProxy(rel: string, search: string, request: Request): Promise<Response> {
  void rel; void search; void request;
  return new Response('Not found', { status: 404 });
}

async function rrOnline(): Promise<Response> {
  return rrJson({ online: false });
}

// Hearthblock online rooms: the game's own server functions and WebRTC signalling live on its host
const HB_PREFIXES = ['_serverFn/', 'api/rtc'];
async function hbProxy(rel: string, search: string, request: Request): Promise<Response> {
  void rel; void search; void request;
  return new Response('Not found', { status: 404 });
}

// keep the screen awake while the visualiser is open
let rrAwakeId: number | null = null;
function rrAwake(on: boolean): Response {
  try {
    if (on && rrAwakeId === null) rrAwakeId = powerSaveBlocker.start('prevent-display-sleep');
    if (!on && rrAwakeId !== null) {
      powerSaveBlocker.stop(rrAwakeId);
      rrAwakeId = null;
    }
  } catch (e) {
    /* ignore */
  }
  return rrJson({ awake: rrAwakeId !== null });
}

function rrApi(cmd: string): Response {
  const [verb, id] = cmd.split('/');
  if (verb === 'keepawake') return rrAwake(id === 'on');
  if (verb === 'info') return rrJson({ kangaroo: true, product: KANGAROO_CONFIG.productName, version: KANGAROO_CONFIG.version });
  if (!id || !rrSafeId(id)) return rrJson({ error: 'bad id' }, 400);
  const dir = path.join(rrCacheRoot(), RR_BOOKS, id);
  if (verb === 'book-status') {
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8'));
      const chs: { file: string }[] = meta.chapters || [];
      let bytes = fs.statSync(path.join(dir, 'meta.json')).size;
      for (const c of chs) {
        const f = path.join(dir, c.file);
        if (!fs.existsSync(f)) return rrJson({ saved: false });
        bytes += fs.statSync(f).size;
      }
      return rrJson({ saved: true, bytes, chapters: chs.length, title: meta.title });
    } catch (e) {
      return rrJson({ saved: false });
    }
  }
  if (verb === 'book-delete') {
    fs.rmSync(dir, { recursive: true, force: true });
    return rrJson({ ok: true });
  }
  return rrJson({ error: 'unknown' }, 404);
}
import { ICON_PATH, KANGAROO_CONFIG } from './const';
import { kokoroApi } from './kokoro';
import { SplashScreenType } from './types';

let RR_CHAT_TOKEN: AppAuthenticationToken | undefined;
export function setRRChat(token: AppAuthenticationToken | undefined): void {
  RR_CHAT_TOKEN = token;
}

export type UISource =
  | {
      type: 'path';
      path: string;
    }
  | {
      type: 'port';
      port: number;
    };

export const createHappWindow = async (
  uiSource: UISource,
  appId: InstalledAppId,
  appPort: number,
  appAuthToken: AppAuthenticationToken,
  openDevtools: boolean
): Promise<BrowserWindow> => {
  // TODO create mapping between installed-app-id's and window ids
  if (!appPort) throw new Error('App port not defined.');

  if (uiSource.type === 'path') {
    const ses = session.defaultSession;
    ses.protocol.handle('webhapp', async (request) => {
      // Strip query/hash, serve directory index.html files, never let "x/index.html" resolve to the root page.
      const reqUrl = new URL(request.url);
      let rel = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, '');
      if (rel.split('/').includes('..')) return new Response('Bad path', { status: 400 });
      if (rel === '') rel = 'index.html';
      if (rel.startsWith('__rr/kokoro/')) return kokoroApi(rel.slice(12), reqUrl.searchParams);
      if (rel === '__rr/online') return rrOnline();
      if (HB_PREFIXES.some((p) => rel.startsWith(p))) return hbProxy(rel, reqUrl.search, request);
      if (rel.startsWith('__rr/')) return rrApi(rel.slice(5));
      if (RR_PROXY_PREFIXES.some((p) => rel.startsWith(p))) return rrProxy(rel, reqUrl.search, request);
      if (RR_FRESH_PREFIXES.some((p) => rel.startsWith(p))) return rrRemoteFresh(rel);
      let abs = path.join(uiSource.path, rel);
      if (fs.existsSync(abs) && fs.statSync(abs).isDirectory()) {
        rel = path.posix.join(rel, 'index.html');
        abs = path.join(abs, 'index.html');
      }
      const serveRoot = async () => {
        const indexHtmlResponse = await net.fetch(url.pathToFileURL(path.join(uiSource.path, 'index.html')).toString());
        const content = await indexHtmlResponse.text();
        let modifiedContent = content.replace(
          '<head>',
          `<head><script type="module">window.__HC_LAUNCHER_ENV__ = { APP_INTERFACE_PORT: ${appPort}, INSTALLED_APP_ID: "${appId}", APP_INTERFACE_TOKEN: [${appAuthToken}] };${RR_CHAT_TOKEN ? `window.__RR_CHAT_ENV__ = { APP_INTERFACE_PORT: ${appPort}, INSTALLED_APP_ID: "optional-chat", APP_INTERFACE_TOKEN: [${RR_CHAT_TOKEN}] };` : ''}</script>`
        );
        modifiedContent = modifiedContent.replace(/<title>.*?<\/title>/i, '');
        return new Response(modifiedContent, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      };
      if (rel === 'index.html') return serveRoot();
      if (fs.existsSync(abs)) return net.fetch(url.pathToFileURL(abs).toString());
      if (RR_REMOTE_PREFIXES.some((p) => rel.startsWith(p))) return rrRemoteCached(rel);
      if (KANGAROO_CONFIG.fallbackToIndexHtml && !path.extname(rel)) return serveRoot();
      return new Response('Not found', { status: 404 });
    });
  }

  let icon: NativeImage | undefined;

  if (uiSource.type === 'path') {
    if (fs.existsSync(ICON_PATH)) {
      icon = nativeImage.createFromPath(ICON_PATH);
    }
  } else {
    try {
      const iconResponse = await net.fetch(`http://localhost:${uiSource.port}/icon.png`);
      if (iconResponse.status === 404) {
        console.warn(
          'No icon.png found. It is recommended to put an icon.png file (1024x1024 pixel) in the root of your UI assets directory.'
        );
      } else {
        const buffer = await iconResponse.arrayBuffer();
        icon = nativeImage.createFromBuffer(Buffer.from(buffer));
      }
    } catch (e) {
      console.error('Failed to get icon.png: ', e);
    }
  }

  console.log('Instantiating browser window');

  const happWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    icon,
    title: KANGAROO_CONFIG.productName,
    webPreferences: {
      preload: path.resolve(__dirname, '../preload/happ.js'),
    },
  });

  console.log('setLinkOpenHandlers');

  setLinkOpenHandlers(happWindow);

  happWindow.on('page-title-updated', (evt) => {
    evt.preventDefault();
  });

  if (openDevtools) happWindow.webContents.openDevTools();

  if (uiSource.type === 'port') {
    try {
      // Check whether dev server is responsive and index.html exists
      await net.fetch(`http://localhost:${uiSource.port}/index.html`);
    } catch (e) {
      console.error(`No index.html file found at http://localhost:${uiSource.port}/index.html`, e);
      if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        happWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
      } else {
        happWindow.loadFile(path.join(__dirname, '../renderer/indexNotFound.html'));
      }
      happWindow.show();
      return happWindow;
    }
    await happWindow.loadURL(`http://localhost:${uiSource.port}`);
  } else if (uiSource.type === 'path') {
    try {
      console.log('loading URL');
      await happWindow.loadURL(`webhapp://webhappwindow/index.html`);
      console.log('URL loaded');
    } catch (e) {
      console.error('[ERROR] Failed to fetch index.html');

      if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        happWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
      } else {
        happWindow.loadFile(path.join(__dirname, '../renderer/indexNotFound2.html'));
      }
      happWindow.show();
      return happWindow;
    }
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    throw new Error(`Unsupported uiSource type: ${(uiSource as any).type}`);
  }

  happWindow.show();

  return happWindow;
};

export function setLinkOpenHandlers(browserWindow: BrowserWindow): void {
  // links should open in the system default application
  // instead of the webview
  browserWindow.webContents.on('will-navigate', (e) => {
    if (e.url.startsWith('http://localhost') || e.url.startsWith('http://127.0.0.1')) {
      // ignore dev server reload
      return;
    }
    if (
      e.url.startsWith('http://') ||
      e.url.startsWith('https://') ||
      e.url.startsWith('mailto://')
    ) {
      e.preventDefault();
      shell.openExternal(e.url);
    }
  });

  browserWindow.webContents.on('will-frame-navigate', (e) => {
    if (e.url.startsWith('http://localhost') || e.url.startsWith('http://127.0.0.1')) {
      // ignore dev server reload
      return;
    }
    if (
      e.url.startsWith('http://') ||
      e.url.startsWith('https://') ||
      e.url.startsWith('mailto://')
    ) {
      e.preventDefault();
      shell.openExternal(e.url);
    }
  });

  // Links with target=_blank should open in the system default browser and
  // happ windows are not allowed to spawn new electron windows
  browserWindow.webContents.setWindowOpenHandler((details) => {
    if (details.url.startsWith('http://') || details.url.startsWith('https://')) {
      shell.openExternal(details.url);
    }
    return { action: 'deny' };
  });
}

export const createSplashWindow = (type: SplashScreenType): BrowserWindow => {
  let htmlFile: string;
  switch (type) {
    case SplashScreenType.EnterPassword: {
      htmlFile = 'enterPassword.html';
      break;
    }
    case SplashScreenType.LoadingOnly: {
      htmlFile = 'loading.html';
      break;
    }
    case SplashScreenType.PasswordSetup: {
      htmlFile = 'setupPassword.html';
      break;
    }
    case SplashScreenType.PasswordSetupOtional: {
      htmlFile = 'setupPasswordOptional.html';
      break;
    }
  }

  const splashWindow = new BrowserWindow({
    height: 450,
    width: 800,
    center: true,
    resizable: false,
    frame: false,
    show: false,
    backgroundColor: '#fbf9f7',
    webPreferences: {
      preload: path.join(__dirname, '../preload/splashscreen.js'),
    },
  });

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    splashWindow.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/${htmlFile}`);
  } else {
    splashWindow.loadFile(path.join(__dirname, `../renderer/${htmlFile}`));
  }

  splashWindow.once('ready-to-show', () => {
    splashWindow.webContents.send('name-and-version', {
      productName: KANGAROO_CONFIG.productName,
      version: KANGAROO_CONFIG.version,
    });
    splashWindow.show();
  });

  return splashWindow;
};
