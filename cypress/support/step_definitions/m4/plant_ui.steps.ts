/**
 * Member 4 (224092J): Admin Plants pages and the Client Plant Catalog (TC-PLANT-UI-01..15).
 *
 * Every scenario has one Given, one When and one Then. When steps that open a dialog or a page
 * note what they see (in `notes`), and the Then steps check those notes together with the page
 * that is open at the end. Waiting for a page or for loaded data happens in the When steps
 * (synchronisation); the expected results are checked only in the Then steps.
 *
 * The plants of a scenario are named "<short name> <uid>", so searching for the uid shows only
 * this scenario's plants, whatever else is in the database.
 */
import { Before, DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { testPlant } from "../../api";
import { ctx, fillTokens } from "../../context";
import { deleteAfterScenario, findPlantByName } from "../../plants";
import { exactly } from "../../ui";

const ROWS = "#plants-body tr";
const LIST_API = { method: "GET", pathname: "/api/admin/plants" } as const;
/** Bootstrap's red for invalid fields (#dc3545). */
const RED = "rgb(220, 53, 69)";

const testId = (id: string) => `[data-testid="${id}"]`;

/** The Add / Edit Plant form fields by their label, and the message element below each one. */
const FIELDS: Record<string, { input: string; error: string }> = {
  "Plant Name": { input: testId("plant-name"), error: testId("plant-name-error") },
  Category: { input: testId("plant-category"), error: testId("plant-category-error") },
  Price: { input: testId("plant-price"), error: testId("plant-price-error") },
  Quantity: { input: testId("plant-quantity"), error: testId("plant-quantity-error") },
};

function field(label: string): { input: string; error: string } {
  const found = FIELDS[label];
  if (!found) throw new Error(`Unknown plant form field "${label}"`);
  return found;
}

/** What the When steps saw, checked later by the Then steps. Cleared before every scenario. */
let notes: { dialogText?: string; dialogButtons?: string[]; editValues?: Record<string, string>; savedMessage?: string } = {};

Before(() => {
  notes = {};
});

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** Waits until the page script has drawn the page (it hides the body until then). */
function pageDrawn(): void {
  cy.get("body").should("not.have.class", "d-none");
}

/** Runs an action that reloads the plant list and waits until the new rows are drawn. */
function reloadList(action: () => void): void {
  cy.intercept(LIST_API).as("plantList");
  cy.get(ROWS, { log: false }).invoke("attr", "data-stale", "true");
  action();
  cy.wait("@plantList");
  cy.get(`${ROWS}[data-stale]`, { log: false }).should("not.exist");
}

/** The row of a test plant, found by its full name. */
function rowOf(shortName: string): Cypress.Chainable<JQuery<HTMLTableRowElement>> {
  return cy.contains(`${ROWS} .plant-name`, exactly(testPlant(shortName).name)).closest("tr");
}

/** The cell of a row in the column with the given header. */
function cellOf(shortName: string, header: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get("#plants-body", { log: false }).closest("table").find("thead th").then(($headers) => {
    const index = [...$headers].findIndex((th) => normalize(th.textContent ?? "") === header);
    expect(index, `column "${header}"`).to.be.greaterThan(-1);
    return rowOf(shortName).find("td").eq(index);
  });
}

function listedNames(): Cypress.Chainable<string[]> {
  return cy.get(`${ROWS} .plant-name`, { log: false }).then(($names) => [...$names].map((el) => normalize(el.textContent ?? "")));
}

// ---------------------------------------------------------------- opening pages

Given("the Admin opens the Plants page", () => {
  cy.intercept(LIST_API).as("plantList");
  cy.visit("/admin/plants");
  cy.wait("@plantList");
  pageDrawn();
});

Given("the Admin opens the Add Plant page", () => {
  cy.visit("/admin/plants/add");
  pageDrawn();
  // The categories are loaded when the Category dropdown has more than "Select a category".
  cy.get(field("Category").input).find("option").should("have.length.greaterThan", 1);
});

When("the Admin opens the Edit page with the plant ID {string}", (id: string) => {
  cy.visit(`/admin/plants/edit/${id}`);
  pageDrawn();
});

// ---------------------------------------------------------------- the plant list

When("the Admin searches the plants for {string}", (text: string) => {
  reloadList(() => {
    cy.get(testId("plant-search")).clear().type(fillTokens(text));
    cy.get(testId("plant-search-button")).click();
  });
});

When("the Admin clicks Delete on the plant {string}", (shortName: string) => {
  rowOf(shortName).find(".btn-delete").click();
  // Bootstrap ignores clicks while the dialog fades in, so wait until it has finished opening.
  cy.get(testId("confirm-dialog")).should("be.visible").and("have.class", "show");
  cy.wait(500);
  cy.get(testId("confirm-message")).invoke("text").then((text) => (notes.dialogText = normalize(String(text))));
  cy.get(testId("confirm-dialog"))
    .find(".modal-footer button")
    .then(($buttons) => (notes.dialogButtons = [...$buttons].map((b) => normalize(b.textContent ?? ""))));
});

When("the Admin clicks {string} in the delete dialog", (button: string) => {
  if (button === "Delete") {
    cy.intercept("DELETE", "/api/admin/plants/*").as("deletePlant");
    reloadListAfterDelete();
  } else if (button === "Cancel") {
    cy.get(testId("confirm-cancel")).click();
    cy.get(testId("confirm-dialog")).should("not.be.visible");
  } else {
    throw new Error(`Unknown dialog button "${button}"`);
  }
});

/** Clicks Delete in the dialog and waits for the API answer and for the page to show the result. */
function reloadListAfterDelete(): void {
  cy.get(testId("confirm-ok")).click();
  cy.wait("@deletePlant");
  cy.get(testId("confirm-dialog")).should("not.be.visible");
  cy.get(testId("page-alert")).should("be.visible");
}

When("the Admin clicks Edit on the plant {string}", (shortName: string) => {
  const plant = testPlant(shortName);
  rowOf(shortName).find(".btn-edit").click();
  cy.location("pathname").should("eq", `/admin/plants/edit/${plant.id}`);
  pageDrawn();
  cy.get(field("Plant Name").input).should("have.value", plant.name);
  cy.get("body").then(() => {
    const values: Record<string, string> = {};
    cy.get(field("Plant Name").input).invoke("val").then((v) => (values["Plant Name"] = String(v)));
    cy.get(field("Category").input).find("option:selected").invoke("text").then((t) => (values.Category = normalize(String(t))));
    cy.get(field("Price").input).invoke("val").then((v) => (values.Price = String(v)));
    cy.get(field("Quantity").input).invoke("val").then((v) => (values.Quantity = String(v)));
    cy.wrap(values, { log: false }).then(() => (notes.editValues = values));
  });
});

When("the Admin changes the price to {string} and clicks Save", (price: string) => {
  cy.intercept("PUT", "/api/admin/plants/*").as("savePlant");
  cy.get(field("Price").input).clear().type(price);
  cy.get(testId("plant-save")).click();
  cy.wait("@savePlant");
  cy.location("pathname").should("eq", "/admin/plants");
  pageDrawn();
  noteSavedMessage();
});

/** The message at the top of the list after saving. Searching again clears it, so it is noted here. */
function noteSavedMessage(): void {
  cy.get(testId("page-alert")).should("be.visible").invoke("text").then((text) => (notes.savedMessage = normalize(String(text))));
}

// ---------------------------------------------------------------- the Add Plant form

When("the Admin fills the plant form with:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, value]) => {
    const text = fillTokens(value);
    if (label === "Category") cy.get(field(label).input).select(text);
    else if (text !== "") cy.get(field(label).input).clear().type(text);
  });
});

When("the Admin clicks Save on the plant form", () => {
  cy.get(testId("plant-save")).click();
  // Let the page settle, so the Then steps see what stays on the screen and not a short flash.
  cy.wait(1000);
});

When("the Admin saves the new plant {string}", (name: string) => {
  const fullName = fillTokens(name);
  cy.intercept("POST", "/api/admin/plants").as("createPlant");
  cy.get(testId("plant-save")).click();
  cy.wait("@createPlant");
  cy.location("pathname").should("eq", "/admin/plants");
  pageDrawn();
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
  cy.get(field("Category").input).should("be.visible").focus();
});

// ---------------------------------------------------------------- the Client Plant Catalog

When("a Guest looks up the plant {string} in the Plant Catalog", (shortName: string) => {
  const plant = testPlant(shortName);
  cy.clearAllLocalStorage();
  cy.visit("/client/plants");
  pageDrawn();
  cy.get(testId("catalog-search")).clear().type(plant.name);
  cy.get(testId("catalog-search-button")).click();
  cy.get(`.plant-card[data-id="${plant.id}"]`).should("be.visible");
});

// ---------------------------------------------------------------- checks: plant list

Then("the plant list has these columns in this order:", (table: DataTable) => {
  cy.get("#plants-body")
    .closest("table")
    .find("thead th")
    .then(($headers) => {
      expect([...$headers].map((th) => normalize(th.textContent ?? "")), "column headers").to.deep.eq(table.raw().flat());
    });
});

Then("the row of {string} shows the test sub-category with its main category below it", (shortName: string) => {
  // The sub-category and the main category are two lines of the cell, so the cell text has them
  // directly one after the other.
  cellOf(shortName, "Category").should(($cell) => {
    expect($cell.text().replace(/\s+/g, ""), "Category cell (sub-category, then main category)").to.eq(`S${ctx.uid}M${ctx.uid}`);
  });
});

Then("the row of {string} shows the price {string} and the quantity {string}", (shortName: string, price: string, quantity: string) => {
  cellOf(shortName, "Price").should(($cell) => expect(normalize($cell.text()), "Price").to.eq(price));
  rowOf(shortName).find(".quantity-value").should(($q) => expect(normalize($q.text()), "Quantity").to.eq(quantity));
});

Then("the row of {string} has the Edit and Delete actions", (shortName: string) => {
  rowOf(shortName).find(".btn-edit").should("be.visible").and("contain.text", "Edit");
  rowOf(shortName).find(".btn-delete").should("be.visible").and("contain.text", "Delete");
});

Then("the Low badge is shown for {string}", (shortName: string) => {
  rowOf(shortName).find(".badge-low").should("be.visible").and("have.text", "Low");
});

Then("the Low badge is not shown for {string}", (shortName: string) => {
  rowOf(shortName).find(".badge-low").should("not.exist");
});

Then("the plants are listed in this order:", (table: DataTable) => {
  const expected = table.raw().flat().map((shortName) => testPlant(shortName).name);
  listedNames().should("deep.eq", expected);
});

Then("the plant list shows only these plants:", (table: DataTable) => {
  const expected = table.raw().flat().map((shortName) => testPlant(shortName).name).sort();
  listedNames().then((names) => expect([...names].sort(), "listed plants").to.deep.eq(expected));
});

Then("the plant list has no plant rows and shows {string}", (message: string) => {
  cy.get(`${ROWS} .plant-name`).should("not.exist");
  cy.get("#plants-body").should("be.visible").and("contain.text", message);
});

Then("the plant {string} is still listed", (shortName: string) => {
  rowOf(shortName).should("be.visible");
});

Then("the plant {string} is no longer listed", (shortName: string) => {
  cy.get(`${ROWS} .plant-name`, { log: false }).should(($names) => {
    const names = [...$names].map((el) => normalize(el.textContent ?? ""));
    expect(names, "listed plants").not.to.include(testPlant(shortName).name);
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
  cy.get(testId("confirm-dialog")).should("not.be.visible");
  cy.get("body").then(($body) => {
    const alert = $body.find(testId("page-alert"));
    const shown = alert.length > 0 && alert.is(":visible") && normalize(alert.text()) !== "";
    expect(shown, "a page message is displayed").to.eq(false);
  });
});

Then("the message {string} was displayed after saving", (message: string) => {
  expect(notes.savedMessage, "message at the top of the list after saving").to.contain(message);
});

Then("the page message {string} is displayed", (message: string) => {
  cy.get(testId("page-alert")).should("be.visible").and("contain.text", message);
});

// ---------------------------------------------------------------- checks: Add / Edit Plant form

Then("the Add Plant form shows these messages in red below the fields:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, message]) => {
    cy.get(field(label).input).should("have.class", "is-invalid");
    cy.get(field(label).error).should("be.visible").and("have.css", "color", RED).and("have.text", message);
  });
});

Then("the Admin stays on the Add Plant page", () => {
  cy.location("pathname").should("eq", "/admin/plants/add");
});

Then("the Category dropdown starts with {string}", (text: string) => {
  cy.get(field("Category").input).find("option").first().should("have.text", text);
});

Then("the test sub-category is listed under the test main category in the Category dropdown", () => {
  cy.get(field("Category").input)
    .find(`optgroup[label="M${ctx.uid}"] option`)
    .then(($options) => expect([...$options].map((o) => normalize(o.textContent ?? ""))).to.include(`S${ctx.uid}`));
});

Then("the test main category cannot be selected in the Category dropdown", () => {
  cy.get(field("Category").input)
    .find("option")
    .then(($options) => expect([...$options].map((o) => normalize(o.textContent ?? ""))).not.to.include(`M${ctx.uid}`));
});

Then("the Edit page had these values filled in:", (table: DataTable) => {
  const expected = Object.fromEntries(Object.entries(table.rowsHash()).map(([label, value]) => [label, fillTokens(value)]));
  expect(notes.editValues, "values on the Edit page").to.deep.eq(expected);
});

Then("{string} and a {string} button are displayed instead of the plant form", (message: string, button: string) => {
  cy.get(testId("plant-not-found")).should("be.visible").and("contain.text", message);
  cy.get(testId("back-to-plants")).should("be.visible").and("contain.text", button);
  cy.get(field("Plant Name").input).should("not.be.visible");
});

// ---------------------------------------------------------------- checks: Plant Catalog

Then("the Plant Catalog shows the price {string} for {string}", (price: string, shortName: string) => {
  cy.get(`.plant-card[data-id="${testPlant(shortName).id}"] .plant-price`).should(($price) =>
    expect(normalize($price.text()), "price on the card").to.contain(price),
  );
});
