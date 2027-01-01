/** Client Buy Plant page (TC-BUY-UI-01..05, 224024F). */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ENDPOINTS, testPlant } from "../../api";
import { credentials, submitLoginForm } from "../../auth";
import { note, m6 } from "../../catalog";
import { CARD, checkBadge, normalize, pageDrawn, readCards, searchCatalog, visitCatalog, type Card } from "../../catalog_page";
import { ctx } from "../../context";

const RED = "rgb(220, 53, 69)";
const ERROR = ".invalid-feedback:visible";

const buyPath = (shortName: string) => `/client/plants/${testPlant(shortName).id}/buy`;
const quantityInput = () => cy.get('#quantity, input[name="quantity"], input[type="number"]').first();
const confirmButton = () => cy.contains("button", /Confirm Purchase/i);

/** Visible text of the page on one line, so a label and its value can be checked together. */
function pageText(): Cypress.Chainable<string> {
  return cy.get("body").then(($body) => normalize($body[0].innerText));
}

function enterQuantity(value: string): void {
  quantityInput().clear();
  if (value) quantityInput().type(value);
}

function totalPriceIs(amount: string): void {
  cy.get("body").should(($body) => {
    const shown = /Total Price\D*?([\d,]+\.\d{2})/i.exec(normalize($body[0].innerText))?.[1];
    expect(shown, "Total Price").to.eq(amount);
  });
}

// ---------------------------------------------------------------- opening the page

Given("the Client is on the Buy Plant page of {string}", (shortName: string) => {
  cy.visit(buyPath(shortName));
  pageDrawn();
  cy.contains(testPlant(shortName).name).should("be.visible");
});

When("the Client opens the Buy Plant page of {string} by its URL", (shortName: string) => {
  cy.visit(buyPath(shortName));
  pageDrawn();
});

When("the Guest clicks Buy on the card of {string}", (shortName: string) => {
  cy.get(`${CARD}[data-id="${testPlant(shortName).id}"] .btn-buy`).click();
  cy.location("pathname").should("not.eq", "/client/plants");
  pageDrawn();
  cy.location().then((location) => {
    m6.notes.afterBuy = { pathname: location.pathname, returnTo: new URLSearchParams(location.search).get("returnTo") };
  });
});

When("the Guest logs in with the saved Client account", () => {
  credentials("client").then(({ username, password }) => submitLoginForm(username, password));
  cy.location("pathname").should("not.eq", "/client/login");
});

// ---------------------------------------------------------------- using the page

When("the Client notes the Buy Plant page details", () => {
  cy.get("body").should(($body) => expect($body[0].innerText).to.match(/Total Price\D*?[\d,]+\.\d{2}/i));
  quantityInput().invoke("val").then((value) => {
    m6.notes.defaultQuantity = String(value);
  });
  pageText().then((text) => {
    m6.notes.buyPage = text;
  });
});

When("the Client changes the quantity to {string} and the Total Price becomes {string}", (quantity: string, total: string) => {
  enterQuantity(quantity);
  totalPriceIs(total);
});

When("the Client clicks Cancel on the Buy Plant page", () => {
  cy.contains("a:visible, button:visible", /^\s*Cancel\s*$/).click();
});

When("the Client submits an empty quantity, {string}, {string} and {string} and notes each message", (a: string, b: string, c: string) => {
  const messages: Record<string, { text: string; colour: string }> = {};
  m6.notes.messages = messages;
  let previous = "";
  // If the app wrongly accepts a quantity, remember the sale so that it is deleted again.
  cy.intercept("POST", ENDPOINTS.purchases, (req) => {
    req.continue((res) => {
      if (res.statusCode === 201) ctx.saleIds.push(res.body.data.id);
    });
  });
  ["", a, b, c].forEach((value) => {
    enterQuantity(value);
    confirmButton().click();
    cy.get(ERROR)
      .should(($error) => {
        expect(normalize($error.text()), "message below the field").not.to.be.empty;
        expect(normalize($error.text()), "a new message").not.to.eq(previous);
      })
      .then(($error) => {
        previous = normalize($error.text());
        messages[value || "empty"] = { text: previous, colour: $error.css("color") };
      });
  });
  cy.location("pathname").then((pathname) => {
    m6.notes.pathAfterMessages = pathname;
  });
});

When("the Client buys {int} of {string} on the Buy Plant page", (quantity: number, _shortName: string) => {
  cy.intercept("POST", ENDPOINTS.purchases).as("purchase");
  enterQuantity(String(quantity));
  confirmButton().click();
  cy.wait("@purchase").then(({ response }) => {
    expect(response?.statusCode, "purchase status").to.eq(201);
    ctx.saleIds.push(response!.body.data.id);
  });
  cy.location("pathname").should("not.match", /\/buy$/);
  pageDrawn();
  cy.contains(/Purchase completed/).should("be.visible").invoke("text").then((message) => {
    cy.location("pathname").then((pathname) => {
      m6.notes.afterPurchase = { pathname, message: normalize(String(message)) };
    });
  });
});

When("the catalog card of {string} is looked up again", (shortName: string) => {
  visitCatalog();
  searchCatalog(testPlant(shortName).name);
  readCards().then((cards) => {
    m6.notes.cardAgain = cards.find((card) => card.name === shortName);
  });
});

When("the Admin looks at the newest sale on the Sales page", () => {
  cy.loginAdminUI();
  cy.visit("/admin/sales");
  pageDrawn();
  cy.get("tbody tr").first().find("td").should("have.length.at.least", 5).then(($cells) => {
    m6.notes.newestSale = [...$cells].map((cell) => normalize(cell.textContent ?? ""));
  });
});

// ---------------------------------------------------------------- checks

Then("the Client login page was shown with the Buy Plant page of {string} as the return page", (shortName: string) => {
  const noted = note<{ pathname: string; returnTo: string | null }>("afterBuy");
  expect(noted.pathname, "page after clicking Buy").to.eq("/client/login");
  expect(noted.returnTo, "returnTo").to.eq(buyPath(shortName));
});

Then("the Buy Plant page of {string} is displayed", (shortName: string) => {
  cy.location("pathname").should("eq", buyPath(shortName));
  cy.contains(testPlant(shortName).name).should("be.visible");
});

Then(
  "the Buy Plant page showed {string}, the unit price {string}, the stock {int}, the quantity {string} and the total {string}",
  (shortName: string, price: string, stock: number, quantity: string, total: string) => {
    const text = note<string>("buyPage");
    expect(text, "plant name").to.contain(testPlant(shortName).name);
    expect(/Unit Price\D*?([\d,]+\.\d{2})/i.exec(text)?.[1], "unit price").to.eq(price);
    expect(/stock\D*?(\d+)/i.exec(text)?.[1], "available stock").to.eq(String(stock));
    expect(note<string>("defaultQuantity"), "default quantity").to.eq(quantity);
    expect(/Total Price\D*?([\d,]+\.\d{2})/i.exec(text)?.[1], "total price").to.eq(total);
  },
);

Then("the Plant Details page of {string} is displayed", (shortName: string) => {
  cy.location("pathname").should("eq", `/client/plants/${testPlant(shortName).id}`);
});

Then("the message for the quantity {string} was {string} in red", (quantity: string, message: string) => {
  const noted = note<Record<string, { text: string; colour: string }>>("messages")[quantity];
  expect(noted.text, `message for the quantity ${quantity}`).to.eq(message);
  expect(noted.colour, "message colour").to.eq(RED);
});

Then("the Client stayed on the Buy Plant page of {string}", (shortName: string) => {
  expect(note<string>("pathAfterMessages"), "page after the messages").to.eq(buyPath(shortName));
});

Then("the Buy Plant page shows {string}", (message: string) => {
  cy.contains(message).should("be.visible");
});

Then("the Confirm Purchase button is disabled", () => {
  confirmButton().should("be.disabled");
});

Then("the Client was taken to {string} with the message {string}", (path: string, message: string) => {
  const noted = note<{ pathname: string; message: string }>("afterPurchase");
  expect(noted.pathname, "page after the purchase").to.eq(path);
  expect(noted.message, "success message").to.eq(message);
});

Then(
  "the newest sale is {int} {string} with the total {string} and the saved Client as the customer",
  (quantity: number, shortName: string, total: string) => {
    const [plant, soldQuantity, soldTotal, , customer] = note<string[]>("newestSale");
    credentials("client").then(({ username }) => {
      expect(plant, "plant").to.eq(testPlant(shortName).name);
      expect(soldQuantity, "quantity").to.eq(String(quantity));
      expect(soldTotal, "total price").to.eq(total);
      expect(customer, "customer").to.eq(username);
    });
  },
);

Then("the catalog card looked up again has the {word} badge {string}", (colour: string, text: string) => {
  checkBadge(note<Card>("cardAgain").badge, colour, text);
});
