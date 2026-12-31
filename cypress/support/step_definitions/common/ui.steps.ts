/**
 * Shared UI steps: the Admin login, page title and address, the Admin left navigation panel,
 * and the filters and sortable column headers of the Admin list pages.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { exactly, waitForListReload } from "../../ui";

Given("the Admin is logged in", () => {
  cy.loginAdminUI();
});

Then("the browser tab title is {string}", (title: string) => {
  cy.title().should("eq", title);
});

Then("the page {string} is displayed", (path: string) => {
  cy.location("pathname").should("eq", path);
});

// ---------------------------------------------------------------- Admin left navigation panel

Then("the left navigation panel lists these items, each with an icon:", (table: DataTable) => {
  const items = table.raw().flat();
  cy.get("#admin-sidebar").should("be.visible");
  cy.get("#admin-menu .nav-link")
    .should("have.length", items.length)
    .each(($link, index) => {
      expect($link.text().trim(), `menu item ${index + 1}`).to.eq(items[index]);
      expect($link.find("i.bi"), `icon of ${items[index]}`).to.have.length(1);
      cy.wrap($link).should("be.visible");
    });
});

Then("only {string} is highlighted in the left navigation panel", (item: string) => {
  cy.get("#admin-menu .nav-link.active")
    .should("have.length", 1)
    .and("have.text", item)
    .and("have.attr", "aria-current", "page");
});

When("the Admin clicks {string} in the left navigation panel", (item: string) => {
  cy.contains("#admin-menu .nav-link span", exactly(item))
    .closest("a")
    .click();
});

// ---------------------------------------------------------------- Admin list pages

/** The select element whose label is the given text, e.g. "Status". */
function filter(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy
    .contains("label", exactly(label))
    .invoke("attr", "for")
    .then((id) => cy.get(`#${id}`));
}

Then("the {string} filter shows {string}", (label: string, option: string) => {
  filter(label).find("option:selected").should("have.text", option);
});

When("the Admin selects {string} in the {string} filter", (option: string, label: string) => {
  // The filter applies as soon as it changes.
  waitForListReload(() => {
    filter(label).select(option);
  });
});

When("the Admin clicks the {string} column header", (column: string) => {
  waitForListReload(() => {
    cy.contains("th[data-sort] .sort-label", exactly(column)).click();
  });
});

Then("an upward arrow is shown on the {string} column header", (column: string) => {
  cy.contains("th[data-sort] .sort-label", exactly(column))
    .closest("th")
    .should("have.attr", "aria-sort", "ascending")
    .find(".sort-icon")
    .should("have.class", "bi-arrow-up")
    .and("be.visible");
});
