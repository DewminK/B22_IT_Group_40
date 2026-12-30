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

export function readSummary(): Cypress.Chainable<ListSummary> {
  return cy
    .get('[data-testid="list-summary"]')
    .invoke("text")
    .should("match", SUMMARY_PATTERN)
    .then((text) => parseSummary(String(text)));
}

export function waitForListReload(action: () => void): void {
  cy.get("tbody tr", { log: false }).invoke("attr", "data-stale", "true");
  action();
  cy.get("tbody tr[data-stale]", { log: false }).should("not.exist");
  readSummary();
}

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

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function exactly(text: string): RegExp {
  return new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
}
