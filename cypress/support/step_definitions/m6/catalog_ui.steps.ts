/**
 * Client Plant Catalog and Plant Details pages (TC-CTLG-UI-01..10, 224024F).
 * The When steps note the plant cards they see, and the Then steps check those notes.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { testPlant } from "../../api";
import { categoryName, categoryPath, note, m6 } from "../../catalog";
import { fillTokens } from "../../context";
import {
  badgeIn, CARD, checkBadge, normalize, pageDrawn, readCards, reloadCatalog, searchCatalog, visitCatalog, type Card,
} from "../../catalog_page";
import { exactly } from "../../ui";

const LAST = "last shown cards";

function noteCards(name = LAST): void {
  readCards().then((cards) => {
    m6.notes[name] = cards;
    m6.notes[LAST] = cards;
  });
}

function notedCard(shortName: string): Card {
  const card = note<Card[]>(LAST).find((item) => item.name === shortName);
  expect(card, `card of ${shortName}`).to.exist;
  return card as Card;
}

/** Chooses an option by its text in whichever dropdown has it. The page reloads the list immediately. */
function chooseOption(text: string): void {
  cy.contains("select option", exactly(text)).then(($option) => {
    reloadCatalog(() => cy.wrap($option.closest("select")).select(String($option.val())));
  });
}

// ---------------------------------------------------------------- opening and using the catalog

Given("a Guest is on the Plant Catalog page", () => visitCatalog());
Given("the Client is on the Plant Catalog page", () => visitCatalog());

When("the catalog is searched for {string}", (text: string) => {
  searchCatalog(fillTokens(text));
  noteCards();
});

When("the plants shown are noted as {string}", (name: string) => noteCards(name));

When("the catalog summary line is noted as {string}", (name: string) => {
  cy.contains(/Showing \d+(–\d+)? of \d+ plants?/).invoke("text").then((text) => {
    m6.notes[name] = normalize(String(text));
  });
});

When("the next page of the catalog is opened", () => {
  reloadCatalog(() => cy.get('button[aria-label="Next page"], a[aria-label="Next page"]').first().click());
  noteCards();
});

When("the options of the catalog category filter are noted", () => {
  cy.contains("select", "All categories").find("option").then(($options) => {
    m6.notes.options = [...$options].map((option) => normalize(option.textContent ?? ""));
  });
});

When("the main category {string} is chosen in the catalog filter", (category: string) => {
  chooseOption(`All ${categoryName(category)}`);
  noteCards();
});

When("the sub-category {string} is chosen in the catalog filter", (category: string) => {
  chooseOption(categoryName(category));
  noteCards();
});

When("the catalog is sorted by {string}", (option: string) => {
  chooseOption(option);
  noteCards();
});

When("the Guest clicks the disabled Buy button of {string}", (shortName: string) => {
  // force: a real user can also click a disabled button; nothing may happen.
  cy.get(`${CARD}[data-id="${testPlant(shortName).id}"] .btn-buy`).click({ force: true });
  cy.wait(500, { log: false });
});

When("the Guest clicks the plant name {string}", (shortName: string) => {
  const plant = testPlant(shortName);
  cy.get(`${CARD}[data-id="${plant.id}"]`).contains("a", plant.name).click();
  cy.location("pathname").should("eq", `/client/plants/${plant.id}`);
  pageDrawn();
  cy.contains("h1, h2, h3, h4", plant.name).should("be.visible");
  badgeIn(() => cy.get<HTMLElement>("body")).then((badge) => {
    cy.get("body").then(($body) => {
      m6.notes.details = {
        text: normalize($body[0].innerText),
        badge,
        buyButtons: $body.find("a:visible, button:visible").filter((_, el) => /^Buy( Now)?$/.test(normalize(el.textContent ?? ""))).length,
      };
    });
  });
});

When("the Guest clicks Back to Catalog", () => {
  cy.contains("a:visible, button:visible", /Back to Catalog/i).click();
});

When("the Guest opens the Plant Details page of the plant ID {int}", (id: number) => {
  cy.visit(`/client/plants/${id}`, { failOnStatusCode: false });
  pageDrawn();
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
  cy.contains(message).should("be.visible");
  cy.get(CARD).should("not.exist");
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
    const details = note<{ text: string; badge: Card["badge"]; buyButtons: number }>("details");
    expect(details.text, "plant name").to.contain(testPlant(shortName).name);
    expect(details.text, "category").to.contain(categoryPath(category));
    expect(details.text, "price").to.contain(price);
    checkBadge(details.badge, colour, badge);
    expect(details.buyButtons, "Buy buttons").to.eq(1);
  },
);

Then("the Plant Details page shows {string} without plant details or a Buy button", (message: string) => {
  cy.contains(message).should("be.visible");
  cy.get("body").should(($body) => {
    const buttons = $body.find("a:visible, button:visible").filter((_, el) => /^Buy( Now)?$/.test(normalize(el.textContent ?? "")));
    expect(buttons.length, "Buy buttons").to.eq(0);
    expect($body[0].innerText, "stock badge").not.to.match(/In Stock|Out of Stock|Only \d+ left/);
  });
});
