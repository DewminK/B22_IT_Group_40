/** Public Plant Catalog and Plant Details API (TC-CTLG-API-01..09, 224024F). */
import { DataTable, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { keepResponse, publicApi, testPlant } from "../../api";
import { categoryPath, m6, PUBLIC_PLANTS, shortNameOf } from "../../catalog";
import { cents, ctx } from "../../context";

interface CatalogPlant {
  id: number;
  name: string;
  categoryName: string;
  categoryPath: string;
  price: number;
  stockStatus: string;
  stockLabel: string;
  canBuy: boolean;
  availableQuantity?: number | null;
}

function catalogPlants(name?: string): CatalogPlant[] {
  const res = name ? ctx.responses[name] : ctx.res;
  const content = res?.body?.data?.content;
  expect(content, "data.content of the catalog response").to.be.an("array");
  return content as CatalogPlant[];
}

function catalogPlant(shortName: string): CatalogPlant {
  const plant = catalogPlants().find((item) => item.id === testPlant(shortName).id);
  expect(plant, `${shortName} in the catalog response`).to.exist;
  return plant as CatalogPlant;
}

// ---------------------------------------------------------------- requests

When("a Guest requests the catalog plants of the main category {string}", (category: string) => {
  const id = m6.categoryIds[category];
  publicApi("GET", `${PUBLIC_PLANTS}?categoryId=${id}`).then((res) => keepResponse("main category", res));
});

When("a Guest requests the plant details of {string}", (shortName: string) => {
  publicApi("GET", `${PUBLIC_PLANTS}/${testPlant(shortName).id}`).then((res) => keepResponse("plant details", res));
});

// ---------------------------------------------------------------- checks

Then("the {string} catalog response lists at most {int} plants in name order", (name: string, max: number) => {
  const names = catalogPlants(name).map((plant) => plant.name.toLowerCase());
  expect(names.length, "number of plants").to.be.within(1, max);
  expect(names, "plant names from A to Z").to.deep.eq([...names].sort());
});

Then("the catalog response lists exactly these plants in this order:", (table: DataTable) => {
  expect(catalogPlants().map((plant) => shortNameOf(plant.id)), "plants in the response").to.deep.eq(table.raw().flat());
});

Then("every plant in the catalog response has an id, name, category, category path, price and stock status", () => {
  catalogPlants().forEach((plant) => {
    expect(plant.id, "id").to.be.a("number");
    expect(plant.name, "name").to.be.a("string").and.not.be.empty;
    expect(plant.categoryName, `categoryName of ${plant.name}`).to.be.a("string").and.not.be.empty;
    expect(plant.categoryPath, `categoryPath of ${plant.name}`).to.contain(" > ");
    expect(plant.price, `price of ${plant.name}`).to.be.a("number");
    expect(plant.stockStatus, `stockStatus of ${plant.name}`).to.be.oneOf(["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"]);
  });
});

Then("the catalog response shows these category paths:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    expect(catalogPlant(row.Name).categoryPath, `categoryPath of ${row.Name}`).to.eq(categoryPath(row["Category path"]));
  });
});

Then("the prices in the catalog response go from highest to lowest", () => {
  const prices = catalogPlants().map((plant) => cents(plant.price));
  expect(prices, "prices in cents").to.deep.eq([...prices].sort((a, b) => b - a));
});

Then("the catalog response shows this stock information:", (table: DataTable) => {
  table.hashes().forEach((row) => {
    const plant = catalogPlant(row.Name);
    expect(plant.stockStatus, `stockStatus of ${row.Name}`).to.eq(row.Status);
    expect(plant.stockLabel, `stockLabel of ${row.Name}`).to.eq(row.Label);
    expect(plant.canBuy, `canBuy of ${row.Name}`).to.eq(row["Can buy"] === "true");
    // "hidden" means the public API must not reveal the quantity (null or no field at all).
    const shown = plant.availableQuantity ?? "hidden";
    expect(String(shown), `availableQuantity of ${row.Name}`).to.eq(row["Available quantity"]);
  });
});

Then("the plant details response is for {string} with the category path {string}", (shortName: string, path: string) => {
  const data = ctx.res!.body.data as CatalogPlant;
  expect(data.name, "data.name").to.eq(testPlant(shortName).name);
  expect(data.categoryPath, "data.categoryPath").to.eq(categoryPath(path));
});

Then("the plant details response does not reveal the stock quantity", () => {
  const data = ctx.res!.body.data as CatalogPlant & { quantity?: number };
  expect(data.availableQuantity ?? null, "data.availableQuantity").to.eq(null);
  expect(data.quantity ?? null, "data.quantity").to.eq(null);
});
