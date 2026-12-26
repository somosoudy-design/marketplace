import { expect, type Page } from '@playwright/test';

/** The page can fit while a control sticks out of its card, especially with native scrollbars. */
export async function fieldsInside(page: Page, label: string) {
  const overflow = await page
    .locator(
      'main input:not([type="file"]), main select, main textarea, main button, dialog button, dialog input:not([type="file"]),dialog textarea, dialog select',
    )
    .evaluateAll(async (els) => {
      await document.fonts.ready;
      const issues: string[] = [];
      for (const control of els) {
        const rect = control.getBoundingClientRect();
        if (
          rect.width < 4 ||
          rect.height < 4 ||
          control.closest('[hidden],[aria-hidden="true"],[inert],.sr-only') ||
          getComputedStyle(control).visibility === 'hidden'
        )
          continue;
        const box = control.closest('dialog,section,[role="dialog"],main');
        if (!box) continue;
        const edge = box.getBoundingClientRect();
        let left = Math.max(edge.left, 0),
          right = Math.min(edge.right, document.documentElement.clientWidth);
        const panel = control.closest('.panel-data');
        if (
          panel &&
          getComputedStyle(panel.querySelector('table')!).display === 'table' &&
          panel.querySelector('p:not([hidden])')
        )
          continue;
        if (rect.left >= left - 2 && rect.right <= right + 2) continue;
        const name = (
          control.getAttribute('aria-label') ||
          control.getAttribute('placeholder') ||
          control.textContent ||
          control.tagName
        )
          .trim()
          .slice(0, 42);
        issues.push(
          name +
            ' · ' +
            Math.round(rect.left) +
            '–' +
            Math.round(rect.right) +
            ' px en ' +
            Math.round(left) +
            '–' +
            Math.round(right),
        );
      }
      return issues.slice(0, 7);
    });
  expect.soft(overflow, label + ' · campos y botones dentro de la tarjeta').toEqual([]);
}
