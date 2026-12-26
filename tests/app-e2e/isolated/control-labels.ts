import { expect, type Locator, type Page } from '@playwright/test';
/** A page can fit and still have a word split at the last letter inside a button.
 * Check individual word rectangles. Multi-word labels may wrap between words. */
export async function intactLabels(scope: Page | Locator) {
  const issues = await scope
    .locator('button, a, [role="button"], [role="link"], [role="tab"], summary, .import-review dt, .import-review dd')
    .evaluateAll(async (controls) => {
      await document.fonts.ready;
      const list = new Set<string>();
      for (const el of controls) {
        const box = el.getBoundingClientRect();
        if (
          !box.width ||
          !box.height ||
          el.closest('[inert], [hidden], [aria-hidden="true"]') ||
          getComputedStyle(el).visibility === 'hidden'
        )
          continue;
        const nodes = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        let node: Node | null;
        while ((node = nodes.nextNode()) !== null) {
          const parent = node.parentElement;
          if (
            !parent ||
            parent.closest('.sr-only,[aria-hidden="true"],svg, [hidden], .visually-hidden') ||
            parent.getBoundingClientRect().width < 2
          )
            continue;
          const text = node.textContent ?? '';
          if (text.length > 150 || /https?:|@/.test(text)) continue;
          const range = document.createRange();
          for (const match of text.matchAll(/[\p{L}]{3,24}/gu)) {
            range.setStart(node, match.index!);
            range.setEnd(node, match.index! + match[0].length);
            const visible = [...range.getClientRects()].filter((r) => r.height > 3 && r.width > 1);
            if (visible.length > 1 && Math.abs(visible.at(-1)!.top - visible[0]!.top) > 3)
              list.add('Palabra partida · ' + match[0] + ' · ' + text.trim().slice(0, 64));
          }
          if (
            !text.trim() ||
            el.children.length ||
            el.scrollWidth <= el.clientWidth + 1 ||
            getComputedStyle(el).textOverflow === 'ellipsis'
          )
            continue;
          list.add('Ancho del control · ' + text.trim().slice(0, 64));
        }
      }
      return [...list].slice(0, 15);
    });
  expect.soft(issues, 'Etiquetas completas, sin palabras partidas ni recortes').toEqual([]);
}
