/** Test data and checks shared by the four M6 feature files (224024F). */
import { Before, DataTable, Given, Then } from "@badeball/cypress-cucumber-preprocessor";
import { createCatalogPlants, resetM6, salesOf, SHEET_PLANTS } from "../../catalog";

Before(() => {
  resetM6();
});

Given("the 13 catalog plants of the test sheet exist", () => {
  createCatalogPlants(SHEET_PLANTS);
});

Given("these catalog plants exist:", (table: DataTable) => {
  createCatalogPlants(
    table.hashes().map((row) => ({
      name: row.Name,
      category: row.Category,
      price: row.Price,
      quantity: Number(row.Quantity),
    })),
  );
});

Then("no purchase of {string} was created", (shortName: string) => {
  salesOf(shortName).then((sales) => {
    expect(sales.length, `sales of ${shortName}`).to.eq(0);
  });
});
