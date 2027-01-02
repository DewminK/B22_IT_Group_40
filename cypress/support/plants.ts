/**
 * Helpers for the Member 4 Plant Management tests (step_definitions/m4).
 */
import { adminApi, ENDPOINTS, testPlant, testSubCategory } from "./api";
import { ctx, fillTokens } from "./context";
import type { Page, Plant } from "./types";

/** The ID of this scenario's main category "M<uid>" (created together with the sub-category). */
export function testMainCategoryId(): Cypress.Chainable<number> {
  return testSubCategory().then(() => ctx.categoryIds[0]);
}

/**
 * Replaces the plant tokens of a feature file, then the shared tokens ({uid}, {UID}, ...):
 *   {testSub}        ID of the sub-category "S<uid>"
 *   {testMain}       ID of the main category "M<uid>"
 *   {plant:Fern A}   ID of the test plant "Fern A <uid>"
 * Call it inside the command chain, after the Given steps have created the data.
 */
export function fillPlantTokens(text: string): string {
  return fillTokens(
    text
      .replace(/\{testSub\}/g, String(ctx.subCategoryId ?? "{testSub}"))
      .replace(/\{testMain\}/g, String(ctx.categoryIds[0] ?? "{testMain}"))
      .replace(/\{plant:([^}]+)\}/g, (_, shortName: string) => String(testPlant(shortName).id)),
  );
}

/** Finds a plant by its full name through GET /api/admin/plants?search=... (null when there is none). */
export function findPlantByName(name: string): Cypress.Chainable<Plant | null> {
  const query = new URLSearchParams({ search: name, size: "100" });
  return adminApi<Page<Plant>>("GET", `${ENDPOINTS.plants}?${query}`).then((res) => {
    expect(res.status, `GET plants with search "${name}"`).to.eq(200);
    const found = res.body.data!.content.find((plant) => plant.name.toLowerCase() === name.toLowerCase());
    return cy.wrap<Plant | null>(found ?? null, { log: false });
  });
}

/** Adds a plant made by a test (through the UI or the API) to the plants that are deleted after the scenario. */
export function deleteAfterScenario(plantId: number): void {
  if (!ctx.plantIds.includes(plantId)) ctx.plantIds.push(plantId);
}

