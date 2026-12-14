'use strict';

const path = require('path');

/**
 * Parse a single HTTP Range header (`bytes=start-end`, `bytes=start-`, or `bytes=-suffix`).
 * Mirrors RFC 9110 and studio/server.py behavior.
 *
 * Returns:
 * - { status: 'none' } when header is absent or not a bytes range
 * - { status: 'invalid' } when range is unsatisfiable (416)
 * - { status: 'ok', start, end, length } when satisfiable (206)
 */
function parseByteRange(rangeHeader, fileSize) {
  if (!rangeHeader || typeof rangeHeader !== 'string') {
    return { status: 'none' };
  }
  const trimmed = rangeHeader.trim();
  if (!trimmed.startsWith('bytes=')) {
    return { status: 'none' };
  }
  const spec = trimmed.slice('bytes='.length).trim();
  // Reject multi-range specs gracefully by checking simple single-range syntax
  const m = /^(\d*)-(\d*)$/.exec(spec);
  if (!m || (m[1] === '' && m[2] === '')) {
    return { status: 'invalid' };
  }
  if (!Number.isFinite(fileSize) || fileSize <= 0) {
    return { status: 'invalid' };
  }

  let start;
  let end;
  if (m[1] === '') {
    // Suffix byte range: bytes=-N
    const suffix = Number.parseInt(m[2], 10);
    if (!Number.isFinite(suffix) || suffix <= 0) {
      return { status: 'invalid' };
    }
    start = Math.max(0, fileSize - suffix);
    end = fileSize - 1;
  } else {
    start = Number.parseInt(m[1], 10);
    end = m[2] === '' ? fileSize - 1 : Number.parseInt(m[2], 10);
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return { status: 'invalid' };
    }
    end = Math.min(end, fileSize - 1);
  }

  if (start < 0 || start >= fileSize || end < start) {
    return { status: 'invalid' };
  }
  return { status: 'ok', start, end, length: end - start + 1 };
}

/**
 * Resolve a URL pathname safely inside rootDir and block hidden dotfiles and node_modules.
 * Returns null if the path escapes rootDir or targets a blocked segment.
 */
function resolveSafePath(rootDir, urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;

  const rootResolved = path.resolve(rootDir);
  const rel = decoded.replace(/^\/+/, '');
  const segments = rel.split(/[\\/]+/).filter(Boolean);
  for (const seg of segments) {
    if (seg === '..' || seg.startsWith('.') || seg === 'node_modules') {
      return null;
    }
  }
  const fullPath = path.resolve(rootResolved, rel);
  if (fullPath !== rootResolved && !fullPath.startsWith(rootResolved + path.sep)) {
    return null;
  }
  return fullPath;
}

/**
 * Build the root redirect target, preserving any deep-link query string
 * (e.g. /?frame=187&mode=diff -> /studio/index.html?frame=187&mode=diff).
 */
function buildRootRedirect(originalUrl) {
  const qIdx = typeof originalUrl === 'string' ? originalUrl.indexOf('?') : -1;
  if (qIdx >= 0) {
    return '/studio/index.html' + originalUrl.slice(qIdx);
  }
  return '/studio/index.html';
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

module.exports = {
  parseByteRange,
  resolveSafePath,
  buildRootRedirect,
  getMimeType,
};
