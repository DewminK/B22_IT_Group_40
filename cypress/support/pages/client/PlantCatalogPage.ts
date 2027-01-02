import { searchCatalog, visitCatalog } from "../../catalog_page";
import { catalogCard } from "../plant_catalog_page";

class PlantCatalogPage {
  readonly path = "/client/plants";

  buyButton(plantId: number) { return catalogCard(plantId).find(".btn-buy"); }

  open(): void {
    visitCatalog();
  }

  buy(plant: { id: number; name: string }): void {
    searchCatalog(plant.name);
    this.buyButton(plant.id).should("be.enabled").click();
  }
}

export const plantCatalogPage = new PlantCatalogPage();
