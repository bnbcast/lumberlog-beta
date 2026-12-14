'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const {
  parseByteRange,
  resolveSafePath,
  buildRootRedirect,
  getMimeType,
} = require('./server-utils');

const ROOT = __dirname;
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const HOST = '0.0.0.0';

function createApp(rootDir = ROOT) {
  const app = express();
  app.disable('x-powered-by');

  // Common headers matching studio/server.py (HTTP Range + no-cache)
  app.use((req, res, next) => {
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'no-cache');
    next();
  });

  app.get('/', (req, res) => {
    res.redirect(302, buildRootRedirect(req.originalUrl));
  });

  app.get('/studio', (req, res) => {
    res.redirect(302, buildRootRedirect(req.originalUrl));
  });

  app.get('/studio/', (req, res) => {
    res.redirect(302, buildRootRedirect(req.originalUrl));
  });

  app.get('/api/health', (req, res) => {
    res.status(200).json({ ok: true, root: rootDir });
  });

  // Serve local Three.js modules safely (zero CDN dependencies, zero 404s)
  const threeDir = path.join(rootDir, 'node_modules', 'three');
  if (fs.existsSync(threeDir)) {
    app.use('/vendor/three', express.static(threeDir, { etag: true, maxAge: 0 }));
  }

  // Static file serving with full HTTP Range support (206/416)
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return next();
    }

    const filePath = resolveSafePath(rootDir, req.path);
    if (!filePath) {
      return res.status(403).type('text/plain').send('Forbidden');
    }

    fs.stat(filePath, (err, stat) => {
      if (err) {
        return res.status(404).type('text/plain').send('Not Found');
      }
      if (stat.isDirectory()) {
        const indexPath = path.join(filePath, 'index.html');
        return fs.stat(indexPath, (idxErr, idxStat) => {
          if (idxErr || !idxStat.isFile()) {
            return res.status(404).type('text/plain').send('Not Found');
          }
          return streamFile(req, res, indexPath, idxStat.size);
        });
      }
      if (!stat.isFile()) {
        return res.status(404).type('text/plain').send('Not Found');
      }
      return streamFile(req, res, filePath, stat.size);
    });
  });

  return app;
}

function streamFile(req, res, filePath, fileSize) {
  const contentType = getMimeType(filePath);
  const rangeResult = parseByteRange(req.headers.range, fileSize);

  if (rangeResult.status === 'invalid') {
    res.status(416);
    res.setHeader('Content-Range', `bytes */${fileSize}`);
    return res.end();
  }

  res.setHeader('Content-Type', contentType);

  if (rangeResult.status === 'ok') {
    const { start, end, length } = rangeResult;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', String(length));
    if (req.method === 'HEAD') {
      return res.end();
    }
    const stream = fs.createReadStream(filePath, { start, end });
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.destroy();
    });
    return stream.pipe(res);
  }

  res.status(200);
  res.setHeader('Content-Length', String(fileSize));
  if (req.method === 'HEAD') {
    return res.end();
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) res.status(500).end();
    else res.destroy();
  });
  return stream.pipe(res);
}

if (require.main === module) {
  const app = createApp(ROOT);
  app.listen(PORT, HOST, () => {
    console.log(`Traced Studio server listening on http://${HOST}:${PORT}/`);
  });
}

module.exports = { createApp };
