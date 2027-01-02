/**
 * Page object of one plant card in the Client Plant Catalog, Member 4 (224092J).
 * Opening and searching the catalog use M6's shared catalog_page.ts (visitCatalog, searchCatalog).
 */
import { CARD } from "../catalog_page";

/** The card of a plant in the catalog, found by the plant ID. */
export function catalogCard(plantId: number): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get(`${CARD}[data-id="${plantId}"]`);
}
