import { exactly, waitForListReload } from "../../ui";

class ListPage {
  filter(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
    return cy
      .contains("label", exactly(label))
      .invoke("attr", "for")
      .then((id) => cy.get(`#${id}`));
  }

  selectedOption(label: string) { return this.filter(label).find("option:selected"); }
  columnLabel(column: string) { return cy.contains("th[data-sort] .sort-label", exactly(column)); }
  columnHeader(column: string) { return this.columnLabel(column).closest("th"); }

  selectFilter(label: string, option: string): void {
    waitForListReload(() => {
      this.filter(label).select(option);
    });
  }

  sortBy(column: string): void {
    waitForListReload(() => {
      this.columnLabel(column).click();
    });
  }
}

export const listPage = new ListPage();
