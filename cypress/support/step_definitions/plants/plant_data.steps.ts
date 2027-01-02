/**
 * Member 4 (224092J): test data for the Plant Management tests (TC-PLANT-UI-.. and TC-PLANT-API-..).
 *
 * Every scenario makes its own data through the API: a main category "M<uid>" with a sub-category
 * "S<uid>", and plants named "<short name> <uid>" (for example "Boston Fern k3x9q2").
 * Nothing depends on plant or category IDs of one database, so the tests also run on the empty
 * database that Jenkins starts for every build. The afterEach hook in common/hooks.ts deletes the
 * data again.
 */
import { DataTable, Given, Then } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, adminSale, createPlant, ENDPOINTS, testPlant, testSubCategory } from "../../api";
import { ctx, fillTokens } from "../../context";
import { findPlantByName, testMainCategoryId } from "../../plants";
import type { Category, Plant } from "../../types";

// ---------------------------------------------------------------- preconditions

Given("the plant test sub-category exists", () => {
  testSubCategory();
});

Given("these plants exist for the plant tests:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    createPlant(row.Name, row.Price, Number(row.Quantity));
  });
});

Given("the plant {string} has a sale of {int}", (shortName: string, quantity: number) => {
  adminSale(shortName, quantity).its("status").should("eq", 201);
});

Given("a second sub-category under the test main category has these plants:", (table: DataTable) => {
  testMainCategoryId().then((mainId) => {
    adminApi<Category>("POST", ENDPOINTS.categories, { name: `T${ctx.uid}`, parentId: mainId }).then((res) => {
      expect(res.status, `create category "T${ctx.uid}": ${res.body.message}`).to.eq(201);
      const subId = res.body.data!.id;
      ctx.categoryIds.push(subId);
      table.hashes().forEach((row) => {
        const body = { name: `${row.Name} ${ctx.uid}`, categoryId: subId, price: row.Price, quantity: Number(row.Quantity) };
        adminApi<Plant>("POST", ENDPOINTS.plants, body).then((created) => {
          expect(created.status, `create plant "${row.Name}": ${created.body.message}`).to.eq(201);
          const plant = created.body.data!;
          ctx.plantIds.push(plant.id);
          ctx.plants[row.Name] = { id: plant.id, name: plant.name, price: row.Price, quantity: Number(row.Quantity) };
        });
      });
    });
  });
});

// ---------------------------------------------------------------- checks through the API

Then("the plant {string} still exists in the system", (shortName: string) => {
  cy.wrap(null, { log: false }).then(() => {
    const plant = testPlant(shortName);
    adminApi("GET", `${ENDPOINTS.plants}/${plant.id}`).its("status").should("eq", 200);
  });
});

Then("the plant {string} no longer exists in the system", (shortName: string) => {
  cy.wrap(null, { log: false }).then(() => {
    const plant = testPlant(shortName);
    adminApi("GET", `${ENDPOINTS.plants}/${plant.id}`).its("status").should("eq", 404);
  });
});

Then("no plant named {string} exists", (name: string) => {
  findPlantByName(fillTokens(name)).should("eq", null);
});
