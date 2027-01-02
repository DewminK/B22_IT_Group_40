/**
 * Member 4 (224092J): Admin Plants pages and the Client Plant Catalog (TC-PLANT-UI-01..15).
 *
 * Page Object Model: the selectors and page actions are in the page objects
 * (pages/admin/PlantListPage.ts, pages/admin/PlantFormPage.ts, pages/client/PlantCatalogPage.ts),
 * which use the shared pages in pages/common. These steps only call the page objects and check the results.
 *
 * Every scenario has one Given, one When and one Then. When steps note what they see (in `notes`),
 * and the Then steps check those notes together with the page that is open at the end.
 */
import { Before, DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { testPlant } from "../../api";
import { ctx, fillTokens } from "../../context";
import { plantFormPage, type FieldLabel } from "../../pages/admin/PlantFormPage";
import { plantListPage } from "../../pages/admin/PlantListPage";
import { plantCatalogPage } from "../../pages/client/PlantCatalogPage";
import { adminLayout } from "../../pages/common/AdminLayout";
import { confirmDialog } from "../../pages/common/ConfirmDialog";
import { deleteAfterScenario, findPlantByName } from "../../plants";

/** Bootstrap's red for invalid fields (#dc3545). */
const RED = "rgb(220, 53, 69)";

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const nameOf = (shortName: string) => testPlant(shortName).name;

/** What the When steps saw, checked later by the Then steps. Cleared before every scenario. */
let notes: { dialogText?: string; dialogButtons?: string[]; editValues?: Record<string, string>; savedMessage?: string } = {};

Before(() => {
  notes = {};
});

/** The message at the top of the list after saving. Searching again clears it, so it is noted here. */
function noteSavedMessage(): void {
  adminLayout.pageAlert().should("be.visible");
  plantListPage.pageAlertText().then((text) => (notes.savedMessage = text));
}

// ---------------------------------------------------------------- opening pages

Given("the Admin opens the Plants page", () => {
  plantListPage.openAndWait();
});

Given("the Admin opens the Add Plant page", () => {
  plantFormPage.openAdd();
});

When("the Admin opens the Edit page with the plant ID {string}", (id: string) => {
  plantFormPage.openEdit(id);
});

// ---------------------------------------------------------------- the plant list

When("the Admin searches the plants for {string}", (text: string) => {
  plantListPage.search(fillTokens(text));
});

When("the Admin clicks Delete on the plant {string}", (shortName: string) => {
  plantListPage.clickDelete(nameOf(shortName));
  plantListPage.dialogMessage().then((text) => (notes.dialogText = text));
  plantListPage.dialogButtons().then((labels) => (notes.dialogButtons = labels));
});

When("the Admin clicks {string} in the delete dialog", (button: string) => {
  if (button === "Delete") plantListPage.confirmDelete();
  else if (button === "Cancel") plantListPage.cancelDelete();
  else throw new Error(`Unknown dialog button "${button}"`);
});

When("the Admin clicks Edit on the plant {string}", (shortName: string) => {
  const plant = testPlant(shortName);
  plantListPage.clickEdit(plant.name);
  cy.location("pathname").should("eq", `/admin/plants/edit/${plant.id}`);
  plantFormPage.waitUntilReady();
  plantFormPage.input("Plant Name").should("have.value", plant.name);
  plantFormPage.values().then((values) => (notes.editValues = values));
});

When("the Admin changes the price to {string} and clicks Save", (price: string) => {
  plantFormPage.fill("Price", price);
  plantFormPage.saveChanges();
  noteSavedMessage();
});

// ---------------------------------------------------------------- the Add Plant form

When("the Admin fills the plant form with:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, value]) => {
    plantFormPage.fill(label as FieldLabel, fillTokens(value));
  });
});

When("the Admin clicks Save on the plant form", () => {
  plantFormPage.clickSave();
  // Let the page settle, so the Then steps see what stays on the screen and not a short flash.
  cy.wait(1000);
});

When("the Admin saves the new plant {string}", (name: string) => {
  const fullName = fillTokens(name);
  plantFormPage.saveNewPlant();
  noteSavedMessage();
  // The plant made through the page is deleted again after the scenario.
  findPlantByName(fullName).then((plant) => {
    if (plant) {
      deleteAfterScenario(plant.id);
      ctx.plants["new plant"] = { id: plant.id, name: plant.name, price: String(plant.price), quantity: plant.quantity };
    }
  });
});

When("the Admin opens the Category dropdown", () => {
  plantFormPage.input("Category").should("be.visible").focus();
});

// ---------------------------------------------------------------- the Client Plant Catalog

When("a Guest looks up the plant {string} in the Plant Catalog", (shortName: string) => {
  const plant = testPlant(shortName);
  cy.clearAllLocalStorage();
  plantCatalogPage.open();
  plantCatalogPage.search(plant.name);
  plantCatalogPage.card(plant.id).should("be.visible");
});

// ---------------------------------------------------------------- checks: plant list

Then("the plant list has these columns in this order:", (table: DataTable) => {
  plantListPage.headers().should("deep.eq", table.raw().flat());
});

Then("the row of {string} shows the test sub-category with its main category below it", (shortName: string) => {
  // The sub-category and the main category are two lines of the cell, so the cell text has them
  // directly one after the other.
  plantListPage.cell(nameOf(shortName), "Category").should(($cell) => {
    expect($cell.text().replace(/\s+/g, ""), "Category cell (sub-category, then main category)").to.eq(`S${ctx.uid}M${ctx.uid}`);
  });
});

Then("the row of {string} shows the price {string} and the quantity {string}", (shortName: string, price: string, quantity: string) => {
  plantListPage.cell(nameOf(shortName), "Price").should(($cell) => expect(normalize($cell.text()), "Price").to.eq(price));
  plantListPage.quantity(nameOf(shortName)).should(($q) => expect(normalize($q.text()), "Quantity").to.eq(quantity));
});

Then("the row of {string} has the Edit and Delete actions", (shortName: string) => {
  plantListPage.editButton(nameOf(shortName)).should("be.visible").and("contain.text", "Edit");
  plantListPage.deleteButton(nameOf(shortName)).should("be.visible").and("contain.text", "Delete");
});

Then("the Low badge is shown for {string}", (shortName: string) => {
  plantListPage.lowBadge(nameOf(shortName)).should("be.visible").and("have.text", "Low");
});

Then("the Low badge is not shown for {string}", (shortName: string) => {
  plantListPage.lowBadge(nameOf(shortName)).should("not.exist");
});

Then("the plants are listed in this order:", (table: DataTable) => {
  plantListPage.listedNames().should("deep.eq", table.raw().flat().map(nameOf));
});

Then("the plant list shows only these plants:", (table: DataTable) => {
  const expected = table.raw().flat().map(nameOf).sort();
  plantListPage.listedNames().then((names) => expect([...names].sort(), "listed plants").to.deep.eq(expected));
});

Then("the plant list has no plant rows and shows {string}", (message: string) => {
  plantListPage.plantNameCells().should("not.exist");
  plantListPage.listBody().should("be.visible").and("contain.text", message);
});

Then("the plant {string} is still listed", (shortName: string) => {
  plantListPage.row(nameOf(shortName)).should("be.visible");
});

Then("the plant {string} is no longer listed", (shortName: string) => {
  plantListPage.plantNameCells().should(($names) => {
    const names = [...$names].map((el) => normalize(el.textContent ?? ""));
    expect(names, "listed plants").not.to.include(nameOf(shortName));
  });
});

// ---------------------------------------------------------------- checks: dialog and messages

Then("the delete dialog asked {string}", (text: string) => {
  expect(notes.dialogText, "delete dialog text").to.eq(fillTokens(text));
});

Then("the delete dialog had the buttons {string} and {string}", (first: string, second: string) => {
  expect(notes.dialogButtons, "delete dialog buttons").to.deep.eq([first, second]);
});

Then("the delete dialog is closed and no page message is displayed", () => {
  confirmDialog.root().should("not.be.visible");
  plantListPage.pageAlertText().should("eq", "");
});

Then("the message {string} was displayed after saving", (message: string) => {
  expect(notes.savedMessage, "message at the top of the list after saving").to.contain(message);
});

Then("the page message {string} is displayed", (message: string) => {
  adminLayout.pageAlert().should("be.visible").and("contain.text", message);
});

// ---------------------------------------------------------------- checks: Add / Edit Plant form

Then("the Add Plant form shows these messages in red below the fields:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, message]) => {
    plantFormPage.input(label as FieldLabel).should("have.class", "is-invalid");
    plantFormPage.error(label as FieldLabel).should("be.visible").and("have.css", "color", RED).and("have.text", message);
  });
});

Then("the Admin stays on the Add Plant page", () => {
  cy.location("pathname").should("eq", plantFormPage.path);
});

Then("the Category dropdown starts with {string}", (text: string) => {
  plantFormPage.categoryOptions().first().should("have.text", text);
});

Then("the test sub-category is listed under the test main category in the Category dropdown", () => {
  plantFormPage.subCategoriesUnder(`M${ctx.uid}`).should("include", `S${ctx.uid}`);
});

Then("the test main category cannot be selected in the Category dropdown", () => {
  plantFormPage.categoryOptionTexts().should("not.include", `M${ctx.uid}`);
});

Then("the Edit page had these values filled in:", (table: DataTable) => {
  const expected = Object.fromEntries(Object.entries(table.rowsHash()).map(([label, value]) => [label, fillTokens(value)]));
  expect(notes.editValues, "values on the Edit page").to.deep.eq(expected);
});

Then("{string} and a {string} button are displayed instead of the plant form", (message: string, button: string) => {
  plantFormPage.notFound().should("be.visible").and("contain.text", message);
  plantFormPage.backToPlants().should("be.visible").and("contain.text", button);
  plantFormPage.input("Plant Name").should("not.be.visible");
});

// ---------------------------------------------------------------- checks: Plant Catalog

Then("the Plant Catalog shows the price {string} for {string}", (price: string, shortName: string) => {
  plantCatalogPage.card(testPlant(shortName).id).find(".plant-price").should(($price) =>
    expect(normalize($price.text()), "price on the card").to.contain(price),
  );
});
