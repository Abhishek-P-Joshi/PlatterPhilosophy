// Sätteri Markdown plugin that keeps recipe Notes to plain, safe Markdown:
// - raw HTML is dropped (not escaped), so Notes can't inject markup or scripts;
// - links must be http(s), mailto, or on this site; others (javascript:, data:, ...) become plain text;
// - images must be local files, so a Note can't make readers load third-party images.
import { defineMdastPlugin } from 'satteri';

// Browsers ignore whitespace and control characters inside a URL scheme ("java\tscript:").
const scheme = (url) => {
  const match = /^([a-z][a-z0-9+.-]*):/i.exec(String(url ?? '').replace(/[\u0000- \u007f]/g, ''));
  return match ? match[1].toLowerCase() : null;
};

export const isSafeLink = (url) => {
  const s = scheme(url);
  return s === null || s === 'http' || s === 'https' || s === 'mailto';
};

export const isLocalImage = (url) => {
  const clean = String(url ?? '').trim();
  return scheme(clean) === null && !clean.startsWith('//');
};

export const stripHtml = defineMdastPlugin({
  name: 'safe-notes',
  html(node, ctx) {
    ctx.removeNode(node);
  },
  link(node, ctx) {
    if (!isSafeLink(node.url)) ctx.replaceNode(node, node.children);
  },
  definition(node, ctx) {
    if (!isSafeLink(node.url)) ctx.removeNode(node);
  },
  image(node, ctx) {
    if (!isLocalImage(node.url)) ctx.removeNode(node);
  },
});
