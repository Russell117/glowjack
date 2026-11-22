#!/usr/bin/env node
/**
 * Build Linux AppImage + .deb from an isolated copy of this wrapper.
 *
 * electron-builder walks up to a parent package.json with a "workspaces"
 * field and then resolves dependencies from that root. This game repo has
 * an npm workspace for the UI, so a build run inside the tree packed
 * winston without logform and other nested production deps. Copying the
 * wrapper to a temp directory outside the workspace avoids that.
 */
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const src = path.resolve(__dirname, '..');
const destRoot = path.resolve(src, '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glowjack-kang-pack-'));

function run(cmd, args, cwd) {
  console.log('+', cmd, args.join(' '), '(in', cwd, ')');
  const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', env: process.env });
  if (r.status !== 0) {
    throw new Error(`${cmd} ${args.join(' ')} failed with status ${r.status}`);
  }
}


function sha256(file) {
  const crypto = require('crypto');
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function stageBins(root) {
  const bins = path.join(root, 'resources', 'bins');
  if (fs.existsSync(bins)) {
    fs.rmSync(bins, { recursive: true, force: true });
  }
  fs.mkdirSync(bins, { recursive: true });
  const holochainName = 'holochain-v0.7.1-glowjack';
  const lairName = 'lair-keystore-glowjack';
  const expect = {
    holochain: '0c14700874349c8417c4bfebfe845e7ab036757442e4388e50dd622bb3c89974',
    lair: '87c7a02556d47d950f0d4284bfdb4e37737b0bc98afe038955817793606d669a',
  };
  const local = {
    holochain: '/workspace/puff-button-test/bin/holochain',
    lair: '/workspace/puff-button-test/bin/lair-keystore',
  };
  const canCopy =
    fs.existsSync(local.holochain) &&
    fs.existsSync(local.lair) &&
    sha256(local.holochain) === expect.holochain &&
    sha256(local.lair) === expect.lair;
  if (canCopy) {
    fs.copyFileSync(local.holochain, path.join(bins, holochainName));
    fs.copyFileSync(local.lair, path.join(bins, lairName));
    fs.chmodSync(path.join(bins, holochainName), 0o755);
    fs.chmodSync(path.join(bins, lairName), 0o755);
    console.log('staged glowjack-named 0.7.1 binaries from local verified copies');
  } else {
    run('yarn', ['fetch:binaries'], root);
  }
  for (const name of [holochainName, lairName]) {
    const p = path.join(bins, name);
    if (!fs.existsSync(p)) throw new Error('missing required binary ' + p);
  }
}

function copyTree() {
  fs.cpSync(src, tmp, {
    recursive: true,
    dereference: false,
    filter: (p) => {
      const rel = path.relative(src, p);
      if (!rel || rel === '.') return true;
      const parts = rel.split(path.sep);
      // Keep a resources/bins symlink; skip heavy or generated trees.
      const skip = new Set(['node_modules', 'dist', 'out', '.git']);
      if (skip.has(parts[0])) return false;
      if (rel.startsWith('resources/') && parts[1] && parts[1] !== 'bins' && parts[1] !== 'icons') {
        // resources (except bins symlink / icons sources) are rebuilt by pouch:unpack
        // but bins must remain. Allow the resources directory itself and bins/icons.
      }
      return true;
    },
  });
  // Ensure the released webhapp is in the pouch if the source has one.
  const pouchSrc = path.join(src, 'pouch');
  const pouchDst = path.join(tmp, 'pouch');
  fs.mkdirSync(pouchDst, { recursive: true });
  if (fs.existsSync(pouchSrc)) {
    for (const f of fs.readdirSync(pouchSrc)) {
      if (f.endsWith('.webhapp') || f === 'README.md') {
        fs.copyFileSync(path.join(pouchSrc, f), path.join(pouchDst, f));
      }
    }
  }
}

try {
  console.log('Packing Linux builds in', tmp);
  copyTree();
  // The source tree may have a bins symlink to another wrapper's binaries,
  // named for that app id. Replace it with glowjack-named 0.7.1 binaries
  // (local copies if the checksums match, otherwise download).
  stageBins(tmp);
  run('yarn', ['install', '--frozen-lockfile'], tmp);
  run('yarn', ['build:linux'], tmp);
  const distSrc = path.join(tmp, 'dist');
  const distDst = path.join(src, 'dist');
  fs.mkdirSync(distDst, { recursive: true });
  for (const f of fs.readdirSync(distSrc)) {
    if (f.endsWith('.AppImage') || f.endsWith('.deb')) {
      fs.copyFileSync(path.join(distSrc, f), path.join(distDst, f));
      const also = path.join(destRoot, f);
      fs.copyFileSync(path.join(distSrc, f), also);
      console.log('copied', f);
    }
  }
  // keep a copy of linux-unpacked for asar inspection
  const unpacked = path.join(distSrc, 'linux-unpacked');
  if (fs.existsSync(unpacked)) {
    const uDst = path.join(distDst, 'linux-unpacked');
    fs.rmSync(uDst, { recursive: true, force: true });
    fs.cpSync(unpacked, uDst, { recursive: true });
  }
  console.log('Linux packages ready in', distDst);
} finally {
  // leave tmp on failure for inspection? always clean to save disk
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}
