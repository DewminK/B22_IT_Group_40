/**
 * Helpers for the Plant Catalog, Plant Details and Buy Plant tests (224024F, step_definitions/catalog).
 *
 * Every scenario creates its own categories and plants and adds the scenario's uid to their names
 * ("Sword Fern" becomes "Sword Fern ab12cd"). Searching for the uid therefore shows only this scenario's
 * plants, whatever else is in the database. The common After hook deletes them again.
 */
import { adminApi, adminListAll, ENDPOINTS, testPlant } from "./api";
import { ctx } from "./context";
import type { Category, Plant, Sale } from "./types";

export const PUBLIC_PLANTS = "/api/client/public/plants";

export interface CatalogRow {
  name: string;
  category: string;
  price: string;
  quantity: number;
}

/** The 13 plants of the test sheet. */
export const SHEET_PLANTS: CatalogRow[] = [
  { name: "Sword Fern", category: "Indoor > Ferns", price: "12.50", quantity: 10 },
  { name: "Lady Fern", category: "Indoor > Ferns", price: "15.00", quantity: 4 },
  { name: "Zebra Haworthia", category: "Indoor > Succulents", price: "8.00", quantity: 3 },
  { name: "Echeveria Rose", category: "Indoor > Succulents", price: "20.00", quantity: 0 },
  { name: "Fan Palm", category: "Outdoor > Palms", price: "45.99", quantity: 5 },
  { name: "Bamboo Palm", category: "Outdoor > Palms", price: "30.00", quantity: 20 },
  { name: "Bottle Palm", category: "Outdoor > Palms", price: "35.00", quantity: 20 },
  { name: "Date Palm", category: "Outdoor > Palms", price: "40.00", quantity: 20 },
  { name: "Kentia Palm", category: "Outdoor > Palms", price: "60.00", quantity: 20 },
  { name: "Parlor Palm", category: "Outdoor > Palms", price: "25.00", quantity: 20 },
  { name: "Royal Palm", category: "Outdoor > Palms", price: "70.00", quantity: 20 },
  { name: "Sago Palm", category: "Outdoor > Palms", price: "50.00", quantity: 20 },
  { name: "Sentry Palm", category: "Outdoor > Palms", price: "55.00", quantity: 20 },
];

/** Category names may have at most 10 characters, so the sheet's names are shortened before the uid. */
const SHORT: Record<string, string> = {
  Indoor: "Ind",
  Outdoor: "Outd",
  Ferns: "Fern",
  Succulents: "Succ",
  Palms: "Palm",
};

export function categoryName(sheetName: string): string {
  const short = SHORT[sheetName];
  if (!short) throw new Error(`Unknown test category "${sheetName}"`);
  return `${short}${ctx.uid}`;
}

/** "Indoor > Ferns" with the names this scenario really uses. */
export function categoryPath(sheetPath: string): string {
  return sheetPath.split(" > ").map(categoryName).join(" > ");
}

/** What the When steps saw, checked later by the Then steps. Cleared before every scenario. */
export const m6: { categoryIds: Record<string, number>; notes: Record<string, any> } = { categoryIds: {}, notes: {} };

export function resetM6(): void {
  m6.categoryIds = {};
  m6.notes = {};
}

export function note<T>(name: string): T {
  if (!(name in m6.notes)) throw new Error(`Nothing was noted as "${name}" in this scenario`);
  return m6.notes[name] as T;
}

function ensureCategory(sheetName: string, parent: string | null): void {
  cy.wrap(null, { log: false }).then(() => {
    if (m6.categoryIds[sheetName]) return;
    const parentId = parent ? m6.categoryIds[parent] : null;
    adminApi<Category>("POST", ENDPOINTS.categories, { name: categoryName(sheetName), parentId }).then((res) => {
      expect(res.status, `create category "${sheetName}": ${res.body.message}`).to.eq(201);
      m6.categoryIds[sheetName] = res.body.data!.id;
      ctx.categoryIds.push(res.body.data!.id);
    });
  });
}

export function createCatalogPlants(rows: CatalogRow[]): void {
  rows.forEach((row) => {
    const [main, sub] = row.category.split(" > ");
    ensureCategory(main, null);
    ensureCategory(sub, main);
    cy.wrap(null, { log: false }).then(() => {
      adminApi<Plant>("POST", ENDPOINTS.plants, {
        name: `${row.name} ${ctx.uid}`,
        categoryId: m6.categoryIds[sub],
        price: row.price,
        quantity: row.quantity,
      }).then((res) => {
        expect(res.status, `create plant "${row.name}": ${res.body.message}`).to.eq(201);
        const { id, name } = res.body.data!;
        ctx.plantIds.push(id);
        ctx.plants[row.name] = { id, name, price: row.price, quantity: row.quantity };
      });
    });
  });
}

/** The name used in the feature file for a plant id, so results can be compared with the test sheet. */
export function shortNameOf(id: number): string {
  const found = Object.entries(ctx.plants).find(([, plant]) => plant.id === id);
  return found ? found[0] : `(another plant, id ${id})`;
}

/** All sales of a test plant, read from the Admin sales API. */
export function salesOf(shortName: string): Cypress.Chainable<Sale[]> {
  const plant = testPlant(shortName);
  return adminListAll<Sale>(ENDPOINTS.sales, { search: plant.name }).then((sales) =>
    sales.filter((sale) => sale.plantId === plant.id),
  );
}
