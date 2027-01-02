import { CARD, searchCatalog, visitCatalog } from "../../catalog_page";

class PlantCatalogPage {
  readonly path = "/client/plants";

  /** The card of a plant in the catalog, found by the plant ID. */
  card(plantId: number) { return cy.get(`${CARD}[data-id="${plantId}"]`); }
  buyButton(plantId: number) { return this.card(plantId).find(".btn-buy"); }

  open(): void {
    visitCatalog();
  }

  search(text: string): void {
    searchCatalog(text);
  }

  buy(plant: { id: number; name: string }): void {
    searchCatalog(plant.name);
    this.buyButton(plant.id).should("be.enabled").click();
  }
}

export const plantCatalogPage = new PlantCatalogPage();
