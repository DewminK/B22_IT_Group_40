/**
 * Short names for the catalog page object, used by Member 4's plant tests (224024F).
 * New code should use pages/client/PlantCatalogPage.ts directly.
 */
import { plantCatalogPage } from "./pages/client/PlantCatalogPage";

export const CARD = ".plant-card";

export function visitCatalog(): void {
  plantCatalogPage.open();
}

export function searchCatalog(text: string): void {
  plantCatalogPage.search(text);
}
