'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const {
  parseByteRange,
  resolveSafePath,
  buildRootRedirect,
  getMimeType,
} = require('./server-utils');
const { createApp } = require('./server');

test('parseByteRange handles standard, open-ended, suffix, and invalid ranges', () => {
  assert.deepEqual(parseByteRange(undefined, 1000), { status: 'none' });
  assert.deepEqual(parseByteRange('bytes=0-99', 1000), {
    status: 'ok',
    start: 0,
    end: 99,
    length: 100,
  });
  assert.deepEqual(parseByteRange('bytes=900-', 1000), {
    status: 'ok',
    start: 900,
    end: 999,
    length: 100,
  });
  assert.deepEqual(parseByteRange('bytes=0-5000', 1000), {
    status: 'ok',
    start: 0,
    end: 999,
    length: 1000,
  });
  assert.deepEqual(parseByteRange('bytes=-100', 1000), {
    status: 'ok',
    start: 900,
    end: 999,
    length: 100,
  });
  assert.deepEqual(parseByteRange('bytes=500-400', 1000), { status: 'invalid' });
  assert.deepEqual(parseByteRange('bytes=1000-1100', 1000), { status: 'invalid' });
  assert.deepEqual(parseByteRange('bytes=-', 1000), { status: 'invalid' });
});

test('resolveSafePath blocks traversal, dotfiles, and node_modules', () => {
  const root = path.resolve('/tmp/studio-root');
  assert.equal(resolveSafePath(root, '/studio/index.html'), path.join(root, 'studio', 'index.html'));
  assert.equal(resolveSafePath(root, '/../etc/passwd'), null);
  assert.equal(resolveSafePath(root, '/studio/../.env'), null);
  assert.equal(resolveSafePath(root, '/.git/config'), null);
  assert.equal(resolveSafePath(root, '/node_modules/express/package.json'), null);
});

test('buildRootRedirect preserves deep-link query params', () => {
  assert.equal(buildRootRedirect('/'), '/studio/index.html');
  assert.equal(buildRootRedirect('/?frame=187&mode=diff'), '/studio/index.html?frame=187&mode=diff');
});

test('getMimeType maps studio assets accurately', () => {
  assert.equal(getMimeType('index.html'), 'text/html; charset=utf-8');
  assert.equal(getMimeType('episode.json'), 'application/json; charset=utf-8');
  assert.equal(getMimeType('captain_traced.mp4'), 'video/mp4');
  assert.equal(getMimeType('shot_000.jpg'), 'image/jpeg');
});

function httpRequest(port, reqPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: reqPath, method: 'GET', headers },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: Buffer.concat(chunks),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

test('Express app serves redirect, health, static JSON, and HTTP Range 206/416', async () => {
  const app = createApp(__dirname);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  try {
    const rootRes = await httpRequest(port, '/?frame=187&mode=diff');
    assert.equal(rootRes.status, 302);
    assert.equal(rootRes.headers.location, '/studio/index.html?frame=187&mode=diff');

    const healthRes = await httpRequest(port, '/api/health');
    assert.equal(healthRes.status, 200);
    const health = JSON.parse(healthRes.body.toString('utf8'));
    assert.equal(health.ok, true);

    const rangeRes = await httpRequest(port, '/studio/index.html', { Range: 'bytes=0-99' });
    assert.equal(rangeRes.status, 206);
    assert.equal(rangeRes.body.length, 100);
    assert.match(rangeRes.headers['content-range'], /^bytes 0-99\/\d+$/);
    assert.equal(rangeRes.headers['accept-ranges'], 'bytes');
    assert.equal(rangeRes.headers['cache-control'], 'no-cache');

    const badRangeRes = await httpRequest(port, '/studio/index.html', { Range: 'bytes=500-400' });
    assert.equal(badRangeRes.status, 416);
    assert.match(badRangeRes.headers['content-range'], /^bytes \*\/\d+$/);

    const epRes = await httpRequest(port, '/studio/data/episode.json');
    assert.equal(epRes.status, 200);
    const ep = JSON.parse(epRes.body.toString('utf8'));
    assert.equal(ep.meta.shots, 111);
    assert.equal(ep.meta.gate.version, 'v9');

    const blockedRes = await httpRequest(port, '/.gitignore');
    assert.equal(blockedRes.status, 403);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
