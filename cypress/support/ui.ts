/**
 * Helpers for the Admin list pages (Categories, Plants, Sales, Users): the summary line,
 * waiting for the list to reload, and reading rows on every page.
 */

/** "Showing 11–20 of 23 categories" or "Showing 23 of 23 categories" (one row on the page). */
export const SUMMARY_PATTERN = /^Showing (\d+)(?:–(\d+))? of (\d+) \S+$/;

export interface ListSummary {
  from: number;
  to: number;
  total: number;
}

export function parseSummary(text: string): ListSummary {
  const match = SUMMARY_PATTERN.exec(text.trim());
  if (!match) throw new Error(`Not a list summary line: "${text}"`);
  const from = Number(match[1]);
  return { from, to: match[2] ? Number(match[2]) : from, total: Number(match[3]) };
}

/** Waits until the list has loaded and yields the numbers in its summary line. */
export function readSummary(): Cypress.Chainable<ListSummary> {
  return cy
    .get('[data-testid="list-summary"]')
    .invoke("text")
    .should("match", SUMMARY_PATTERN)
    .then((text) => parseSummary(String(text)));
}

/**
 * Runs an action that reloads the list (sorting, a filter, another page) and waits until the
 * new rows are shown. The current rows are marked first; the page replaces every row when the
 * new data arrives, so no marked row is left once it has finished.
 */
export function waitForListReload(action: () => void): void {
  cy.get("tbody tr", { log: false }).invoke("attr", "data-stale", "true");
  action();
  cy.get("tbody tr[data-stale]", { log: false }).should("not.exist");
  readSummary();
}

/**
 * Reads every row on every page, clicking "Next" until it is disabled (or there is only one page),
 * and yields the rows together with the total from the summary line.
 */
export function collectAllPages<T>(readRow: (row: JQuery<HTMLElement>) => T): Cypress.Chainable<{ rows: T[]; total: number }> {
  const rows: T[] = [];
  const readPage = (): Cypress.Chainable<{ rows: T[]; total: number }> =>
    readSummary().then((summary) => {
      cy.get("tbody tr", { log: false }).each(($row) => {
        rows.push(readRow($row));
      });
      return cy.get('[data-testid="pagination"]', { log: false }).then(($pagination) => {
        const next = $pagination.find('button[aria-label="Next page"]');
        if (next.length === 0 || next.prop("disabled")) {
          return cy.wrap({ rows, total: summary.total }, { log: false });
        }
        waitForListReload(() => cy.wrap(next).click());
        return readPage();
      });
    });
  return readPage();
}

/** Escapes text for use inside a RegExp. */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Matches the whole text of an element, e.g. a column header or a menu item. */
export function exactly(text: string): RegExp {
  return new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
}

/**
 * Clicks a category's Delete button and waits until the confirmation dialog has finished opening.
 * Bootstrap ignores a close request while the dialog is still opening, so clicking a dialog
 * button too early leaves it open.
 */
export function openDeleteDialog(name: string): void {
  let opened = false;
  cy.document().then((doc) => {
    doc.addEventListener("shown.bs.modal", () => { opened = true; }, { once: true });
  });
  cy.get(`button[aria-label="Delete ${name}"]`).should("be.visible").click();
  cy.wrap(null).should(() => {
    expect(opened, "delete dialog finished opening").to.eq(true);
  });
}

/** Types a name in the category search box and waits for the new rows. */
export function searchCategory(name: string): void {
  readSummary(); // the list has finished its first load
  cy.get("tbody tr", { log: false }).invoke("attr", "data-stale", "true");
  cy.get('[data-testid="category-search"]').clear().type(`${name}{enter}`);
  cy.get("tbody tr[data-stale]", { log: false }).should("not.exist");
  cy.contains("tbody td.category-name", exactly(name)).should("be.visible");
}
