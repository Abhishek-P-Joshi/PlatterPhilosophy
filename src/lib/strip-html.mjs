// Sätteri Markdown plugin: removes raw HTML from Markdown (recipe Notes), so content
// can't inject markup or scripts. The HTML is dropped, not escaped: Notes are plain Markdown.
import { defineMdastPlugin } from 'satteri';

export const stripHtml = defineMdastPlugin({
  name: 'strip-raw-html',
  html(node, ctx) {
    ctx.removeNode(node);
  },
});
