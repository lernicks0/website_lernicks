(function (root) {
  'use strict';

  function detectFormat(content) {
    // HTML fragments are part of Markdown, even when they appear first.
    return 'mixed';
  }

  function resolveFormat(format, content) {
    return ['html', 'mixed', 'markdown', 'latex'].includes(format) ? format : detectFormat(content);
  }

  const mathDelimiters = [
    { left: '$$', right: '$$', display: true },
    { left: '\\[', right: '\\]', display: true },
    { left: '\\begin{equation}', right: '\\end{equation}', display: true },
    { left: '\\begin{align}', right: '\\end{align}', display: true },
    { left: '\\begin{gather}', right: '\\end{gather}', display: true },
    { left: '$', right: '$', display: false },
    { left: '\\(', right: '\\)', display: false }
  ];

  function findMathEnd(source, start, right) {
    if (source.indexOf(right, start) === -1) return -1;
    let braces = 0;
    for (let index = start; index < source.length; index++) {
      if (braces <= 0 && source.startsWith(right, index)) return index + right.length;
      if (source[index] === '\\') index++;
      else if (source[index] === '{') braces++;
      else if (source[index] === '}') braces--;
    }
    return -1;
  }

  function preserveMath(md) {
    // Keep the original TeX bytes through Markdown parsing and HTML sanitization.
    md.inline.ruler.before('escape', 'mk_math_inline', (state, silent) => {
      const start = state.pos;
      const delimiter = mathDelimiters.find(({ left }) => state.src.startsWith(left, start));
      if (!delimiter) return false;
      const end = findMathEnd(state.src, start + delimiter.left.length, delimiter.right);
      if (end === -1 || end > state.posMax) return false;
      if (!silent) state.push('mk_math_inline', '', 0).content = state.src.slice(start, end);
      state.pos = end;
      return true;
    });

    md.block.ruler.before('fence', 'mk_math_block', (state, startLine, endLine, silent) => {
      const start = state.bMarks[startLine] + state.tShift[startLine];
      const delimiter = mathDelimiters.find(({ left, display }) => display && state.src.startsWith(left, start));
      if (!delimiter || state.src.indexOf(delimiter.right, start + delimiter.left.length) === -1) return false;
      for (let line = startLine; line < endLine; line++) {
        if (state.sCount[line] < state.blkIndent && !state.isEmpty(line)) return false;
        const lineStart = line === startLine ? start + delimiter.left.length : state.bMarks[line];
        if (!state.src.slice(lineStart, state.eMarks[line]).trimEnd().endsWith(delimiter.right)) continue;
        const content = state.getLines(startLine, line + 1, state.blkIndent, false).trim();
        const end = findMathEnd(content, delimiter.left.length, delimiter.right);
        if (end === -1) continue;
        if (end !== content.length) return false;
        if (!silent) {
          const token = state.push('mk_math_block', '', 0);
          token.content = content;
          token.map = [startLine, line + 1];
          state.line = line + 1;
        }
        return true;
      }
      return false;
    }, { alt: ['paragraph', 'reference', 'blockquote'] });

    md.renderer.rules.mk_math_inline = (tokens, index) => '<span>' + md.utils.escapeHtml(tokens[index].content) + '</span>';
    md.renderer.rules.mk_math_block = (tokens, index) => '<div class="math-block">' + md.utils.escapeHtml(tokens[index].content) + '</div>\n';
  }

  function renderMarkdown(target, content, deferImages = false) {
    if (typeof root.markdownit !== 'function') return false;
    const md = root.markdownit({ html: true, breaks: true, linkify: true, typographer: true }).use(preserveMath);
    return insertMarkdownHtml(target, md.render(String(content)), deferImages);
  }

  function escapeLatexText(source) {
    const escapeHtml = value => value.replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
    const markers = /[\\$]/g;
    const verbatim = /\\begin\{verbatim\}[\s\S]*?\\end\{verbatim\}/y;
    let result = '', offset = 0;
    for (let match; (match = markers.exec(source));) {
      const start = match.index;
      verbatim.lastIndex = start;
      if (verbatim.test(source)) {
        markers.lastIndex = verbatim.lastIndex;
        continue;
      }
      const delimiter = mathDelimiters.find(({ left }) => source.startsWith(left, start));
      const end = delimiter ? findMathEnd(source, start + delimiter.left.length, delimiter.right) : -1;
      if (end === -1) {
        if (match[0] === '\\') markers.lastIndex++;
        continue;
      }
      result += escapeHtml(source.slice(offset, start));
      // Decode these characters only after the legacy prose formatter has run.
      result += escapeHtml(source.slice(start, end)).replace(/[\\{}\r\n]/g, character => '&#' + character.charCodeAt(0) + ';');
      markers.lastIndex = offset = end;
    }
    return result + escapeHtml(source.slice(offset));
  }

  function insertMarkdownHtml(target, rendered, deferImages = false) {
    if (!root.DOMPurify || !root.DOMPurify.isSupported) return false;
    const clean = root.DOMPurify.sanitize(rendered, {
      USE_PROFILES: { html: true },
      FORBID_TAGS: ['style', 'form', 'input', 'textarea', 'select', 'button', 'link', 'meta', 'base'],
      SANITIZE_NAMED_PROPS: true,
      RETURN_DOM_FRAGMENT: true
    });
    for (const link of clean.querySelectorAll('a[href]')) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }
    if (deferImages) {
      const images = Array.from(clean.querySelectorAll('img[src], img[srcset]'));
      for (const image of images.slice(1)) {
        if (!image.hasAttribute('loading')) image.loading = 'lazy';
        if (!image.hasAttribute('decoding')) image.decoding = 'async';
      }
    }
    target.replaceChildren(clean);
    return true;
  }

  function renderHtml(target, content) {
    const frame = document.createElement('iframe');
    frame.className = 'html-frame';
    frame.title = 'HTML 文档预览';
    // Never add allow-same-origin: uploaded scripts must not read the editor or its key.
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    const policy = "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline' https://cdn.jsdelivr.net; img-src https: data:; font-src https://cdn.jsdelivr.net data:; media-src https: data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
    // Put restrictions before any user content, including scripts in its <head>.
    frame.srcdoc = '<!doctype html><meta http-equiv="Content-Security-Policy" content="' + policy + '"><meta name="viewport" content="width=device-width,initial-scale=1">' + String(content);
    target.classList.add('html-preview');
    target.replaceChildren(frame);
  }

  const api = { detectFormat, resolveFormat, renderHtml, renderMarkdown, mathDelimiters, escapeLatexText };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MkHtml = api;
})(typeof window === 'object' ? window : globalThis);
