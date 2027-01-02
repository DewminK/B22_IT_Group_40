/**
 * Client Plant Catalog and Plant Details pages (TC-CTLG-UI-01..10, 224024F).
 * The When steps note the plant cards they see, and the Then steps check those notes.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { testPlant } from "../../api";
import { categoryName, categoryPath, note, m6 } from "../../catalog";
import { fillTokens } from "../../context";
import { plantCatalogPage, type Card } from "../../pages/client/PlantCatalogPage";
import { plantDetailsPage, type PlantDetails } from "../../pages/client/PlantDetailsPage";
import { checkBadge, normalize } from "../../pages/client/stockBadge";

const LAST = "last shown cards";

function noteCards(name = LAST): void {
  plantCatalogPage.readCards().then((cards) => {
    m6.notes[name] = cards;
    m6.notes[LAST] = cards;
  });
}

function notedCard(shortName: string): Card {
  const card = note<Card[]>(LAST).find((item) => item.name === shortName);
  expect(card, `card of ${shortName}`).to.exist;
  return card as Card;
}

// ---------------------------------------------------------------- opening and using the catalog

Given("a Guest is on the Plant Catalog page", () => plantCatalogPage.open());
Given("the Client is on the Plant Catalog page", () => plantCatalogPage.open());

When("the catalog is searched for {string}", (text: string) => {
  plantCatalogPage.search(fillTokens(text));
  noteCards();
});

When("the plants shown are noted as {string}", (name: string) => noteCards(name));

When("the catalog summary line is noted as {string}", (name: string) => {
  plantCatalogPage.summary().invoke("text").then((text) => {
    m6.notes[name] = normalize(String(text));
  });
});

When("the next page of the catalog is opened", () => {
  plantCatalogPage.goToNextPage();
  noteCards();
});

When("the options of the catalog category filter are noted", () => {
  plantCatalogPage.categoryOptions().then(($options) => {
    m6.notes.options = [...$options].map((option) => normalize(option.textContent ?? ""));
  });
});

When("the main category {string} is chosen in the catalog filter", (category: string) => {
  plantCatalogPage.chooseOption(`All ${categoryName(category)}`);
  noteCards();
});

When("the sub-category {string} is chosen in the catalog filter", (category: string) => {
  plantCatalogPage.chooseOption(categoryName(category));
  noteCards();
});

When("the catalog is sorted by {string}", (option: string) => {
  plantCatalogPage.chooseOption(option);
  noteCards();
});

When("the Guest clicks the disabled Buy button of {string}", (shortName: string) => {
  plantCatalogPage.clickDisabledBuy(testPlant(shortName).id);
});

When("the Guest clicks the plant name {string}", (shortName: string) => {
  const plant = testPlant(shortName);
  plantCatalogPage.clickPlantName(plant.id, plant.name);
  cy.location("pathname").should("eq", plantDetailsPage.pathOf(plant.id));
  plantDetailsPage.waitUntilReady();
  plantDetailsPage.heading(plant.name).should("be.visible");
  plantDetailsPage.readDetails().then((details) => {
    m6.notes.details = details;
  });
});

When("the Guest clicks Back to Catalog", () => {
  plantDetailsPage.goBackToCatalog();
});

When("the Guest opens the Plant Details page of the plant ID {int}", (id: number) => {
  plantDetailsPage.openPlant(id);
});

// ---------------------------------------------------------------- checks: catalog

Then("the plants noted as {string} are in this order:", (name: string, table: DataTable) => {
  expect(note<Card[]>(name).map((card) => card.name), name).to.deep.eq(table.raw().flat());
});

Then("only these plants are shown in the catalog, in this order:", (table: DataTable) => {
  expect(note<Card[]>(LAST).map((card) => card.name), "plants shown").to.deep.eq(table.raw().flat());
});

Then("the catalog summary line noted as {string} is {string}", (name: string, text: string) => {
  expect(note<string>(name), name).to.contain(text);
});

Then("every card noted as {string} shows a category, a price with 2 decimals, a stock badge and a Buy button", (name: string) => {
  note<Card[]>(name).forEach((card) => {
    expect(card.text, `category on the card of ${card.name}`).to.match(/\S+ > \S+/);
    expect(card.price, `price on the card of ${card.name}`).to.match(/^\d{1,3}(,\d{3})*\.\d{2}$/);
    expect(card.badge?.text, `badge on the card of ${card.name}`).to.match(/^(In Stock|Out of Stock|Only \d+ left)$/);
    expect(card.hasBuy, `Buy button on the card of ${card.name}`).to.eq(true);
  });
});

Then("the cards noted as {string} show these details:", (name: string, table: DataTable) => {
  const cards = note<Card[]>(name);
  table.hashes().forEach((row) => {
    const card = cards.find((item) => item.name === row.Name);
    expect(card, `card of ${row.Name}`).to.exist;
    expect(card!.text, `category of ${row.Name}`).to.contain(categoryPath(row.Category));
    expect(card!.price, `price of ${row.Name}`).to.eq(row.Price);
  });
});

Then("the catalog shows the message {string} and no plants", (message: string) => {
  plantCatalogPage.message(message).should("be.visible");
  plantCatalogPage.cards().should("not.exist");
});

Then("the category filter lists the test categories in this order:", (table: DataTable) => {
  const options = note<string[]>("options");
  const expected = table.raw().flat().map((text) =>
    text.startsWith("All ") ? `All ${categoryName(text.slice(4))}` : categoryName(text),
  );
  expect(options[0], "first option").to.eq("All categories");
  expect(options.filter((option) => expected.includes(option)), "test categories").to.deep.eq(expected);
});

Then("the prices noted as {string} go from {word} to {word}", (name: string, from: string, _to: string) => {
  const prices = note<Card[]>(name).map((card) => Number(card.price.replace(/,/g, "")));
  const sorted = [...prices].sort((a, b) => (from === "highest" ? b - a : a - b));
  expect(prices, name).to.deep.eq(sorted);
});

Then("the first plant noted as {string} is {string} with the price {string}", (name: string, plant: string, price: string) => {
  const first = note<Card[]>(name)[0];
  expect(first.name, "first plant").to.eq(plant);
  expect(first.price, "price of the first plant").to.eq(price);
});

Then("the card of {string} has the {word} badge {string}", (shortName: string, colour: string, text: string) => {
  checkBadge(notedCard(shortName).badge, colour, text);
});

Then("the Buy button of {string} is enabled", (shortName: string) => {
  expect(notedCard(shortName).buyEnabled, `Buy of ${shortName} enabled`).to.eq(true);
});

Then("the Buy button of {string} is disabled", (shortName: string) => {
  expect(notedCard(shortName).buyEnabled, `Buy of ${shortName} enabled`).to.eq(false);
});

// ---------------------------------------------------------------- checks: Plant Details

Then(
  "the Plant Details page showed {string}, {string}, the price {string}, a {word} {string} badge and a Buy button",
  (shortName: string, category: string, price: string, colour: string, badge: string) => {
    const details = note<PlantDetails>("details");
    expect(details.text, "plant name").to.contain(testPlant(shortName).name);
    expect(details.text, "category").to.contain(categoryPath(category));
    expect(details.text, "price").to.contain(price);
    checkBadge(details.badge, colour, badge);
    expect(details.buyButtons, "Buy buttons").to.eq(1);
  },
);

Then("the Plant Details page shows {string} without plant details or a Buy button", (message: string) => {
  plantDetailsPage.message(message).should("be.visible");
  plantDetailsPage.body().should(($body) => {
    expect(plantDetailsPage.countBuyButtons($body), "Buy buttons").to.eq(0);
    expect($body[0].innerText, "stock badge").not.to.match(/In Stock|Out of Stock|Only \d+ left/);
  });
});
