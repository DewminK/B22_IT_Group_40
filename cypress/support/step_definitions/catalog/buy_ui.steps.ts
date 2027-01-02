/** Client Buy Plant page (TC-BUY-UI-01..05, 224024F). */
import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ENDPOINTS, testPlant } from "../../api";
import { credentials } from "../../auth";
import { note, m6 } from "../../catalog";
import { ctx } from "../../context";
import { clientLoginPage } from "../../pages/common/LoginPage";
import { salesList } from "../../pages/admin/AdminLists";
import { buyPlantPage } from "../../pages/client/BuyPlantPage";
import { plantCatalogPage, type Card } from "../../pages/client/PlantCatalogPage";
import { plantDetailsPage } from "../../pages/client/PlantDetailsPage";
import { checkBadge, normalize } from "../../pages/client/stockBadge";

const RED = "rgb(220, 53, 69)";

const buyPath = (shortName: string) => buyPlantPage.pathOf(testPlant(shortName).id);

function totalPriceIs(amount: string): void {
  buyPlantPage.body().should(($body) => {
    expect(buyPlantPage.totalPriceIn(normalize($body[0].innerText)), "Total Price").to.eq(amount);
  });
}

// ---------------------------------------------------------------- opening the page

Given("the Client is on the Buy Plant page of {string}", (shortName: string) => {
  buyPlantPage.openPlant(testPlant(shortName).id);
  buyPlantPage.content(testPlant(shortName).name).should("be.visible");
});

When("the Client opens the Buy Plant page of {string} by its URL", (shortName: string) => {
  buyPlantPage.openPlant(testPlant(shortName).id);
});

When("the Guest clicks Buy on the card of {string}", (shortName: string) => {
  plantCatalogPage.clickBuy(testPlant(shortName).id);
  cy.location("pathname").should("not.eq", plantCatalogPage.path);
  clientLoginPage.waitUntilReady();
  cy.location().then((location) => {
    m6.notes.afterBuy = { pathname: location.pathname, returnTo: new URLSearchParams(location.search).get("returnTo") };
  });
});

When("the Guest logs in with the saved Client account", () => {
  credentials("client").then(({ username, password }) => clientLoginPage.logIn(username, password));
  cy.location("pathname").should("not.eq", clientLoginPage.path);
});

// ---------------------------------------------------------------- using the page

When("the Client notes the Buy Plant page details", () => {
  buyPlantPage.body().should(($body) => expect(buyPlantPage.totalPriceIn($body[0].innerText), "Total Price").to.exist);
  buyPlantPage.quantityInput().invoke("val").then((value) => {
    m6.notes.defaultQuantity = String(value);
  });
  buyPlantPage.text().then((text) => {
    m6.notes.buyPage = text;
  });
});

When("the Client changes the quantity to {string} and the Total Price becomes {string}", (quantity: string, total: string) => {
  buyPlantPage.enterQuantity(quantity);
  totalPriceIs(total);
});

When("the Client clicks Cancel on the Buy Plant page", () => {
  buyPlantPage.cancel();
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
    buyPlantPage.enterQuantity(value);
    buyPlantPage.confirm();
    buyPlantPage
      .quantityError()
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
  buyPlantPage.enterQuantity(String(quantity));
  buyPlantPage.confirm();
  cy.wait("@purchase").then(({ response }) => {
    expect(response?.statusCode, "purchase status").to.eq(201);
    ctx.saleIds.push(response!.body.data.id);
  });
  cy.location("pathname").should("not.match", /\/buy$/);
  buyPlantPage.waitUntilReady();
  buyPlantPage.successMessage().should("be.visible").invoke("text").then((message) => {
    cy.location("pathname").then((pathname) => {
      m6.notes.afterPurchase = { pathname, message: normalize(String(message)) };
    });
  });
});

When("the catalog card of {string} is looked up again", (shortName: string) => {
  plantCatalogPage.open();
  plantCatalogPage.search(testPlant(shortName).name);
  plantCatalogPage.readCards().then((cards) => {
    m6.notes.cardAgain = cards.find((card) => card.name === shortName);
  });
});

When("the Admin looks at the newest sale on the Sales page", () => {
  cy.loginAdminUI();
  salesList.open();
  salesList.firstRowCells().should("have.length.at.least", 5).then(($cells) => {
    m6.notes.newestSale = [...$cells].map((cell) => normalize(cell.textContent ?? ""));
  });
});

// ---------------------------------------------------------------- checks

Then("the Client login page was shown with the Buy Plant page of {string} as the return page", (shortName: string) => {
  const noted = note<{ pathname: string; returnTo: string | null }>("afterBuy");
  expect(noted.pathname, "page after clicking Buy").to.eq(clientLoginPage.path);
  expect(noted.returnTo, "returnTo").to.eq(buyPath(shortName));
});

Then("the Buy Plant page of {string} is displayed", (shortName: string) => {
  cy.location("pathname").should("eq", buyPath(shortName));
  buyPlantPage.content(testPlant(shortName).name).should("be.visible");
});

Then(
  "the Buy Plant page showed {string}, the unit price {string}, the stock {int}, the quantity {string} and the total {string}",
  (shortName: string, price: string, stock: number, quantity: string, total: string) => {
    const text = note<string>("buyPage");
    expect(text, "plant name").to.contain(testPlant(shortName).name);
    expect(buyPlantPage.unitPriceIn(text), "unit price").to.eq(price);
    expect(buyPlantPage.stockIn(text), "available stock").to.eq(String(stock));
    expect(note<string>("defaultQuantity"), "default quantity").to.eq(quantity);
    expect(buyPlantPage.totalPriceIn(text), "total price").to.eq(total);
  },
);

Then("the Plant Details page of {string} is displayed", (shortName: string) => {
  cy.location("pathname").should("eq", plantDetailsPage.pathOf(testPlant(shortName).id));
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
  buyPlantPage.content(message).should("be.visible");
});

Then("the Confirm Purchase button is disabled", () => {
  buyPlantPage.confirmButton().should("be.disabled");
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
