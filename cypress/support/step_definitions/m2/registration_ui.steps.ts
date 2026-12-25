/**
 * Member 2: Client registration page (TC-REG-UI-01..13), plus the Client login page and the
 * Buy flow that TC-REG-UI-10 and TC-REG-UI-12 continue to.
 */
import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { createPlant, testPlant } from "../../api";
import { ctx, fillTokens, type PageVisit } from "../../context";

const REGISTER_API = "**/api/client/public/auth/register";
const SUBMIT = '[data-testid="register-submit"]';
/** Bootstrap's red for invalid fields (#dc3545). */
const RED = "rgb(220, 53, 69)";

const FIELD_ID: Record<string, string> = {
  "Full Name": "fullName",
  Email: "email",
  Username: "username",
  Password: "password",
  "Confirm Password": "confirmPassword",
};

/** Links on the registration and login pages, by the text around them. */
const LINKS: Record<string, string> = {
  "Already have an account? Log in": '[data-testid="login-link"]',
  "Don't have an account? Register": '[data-testid="register-link"]',
  "Continue as Guest": '[data-testid="continue-as-guest"]',
};

/** The plant used by TC-REG-UI-12. */
const BUY_PLANT = "Buy";

function field(label: string): Cypress.Chainable<JQuery<HTMLElement>> {
  const id = FIELD_ID[label];
  if (!id) throw new Error(`Unknown registration field "${label}"`);
  return cy.get(`#${id}`);
}

function linkSelector(text: string): string {
  const selector = LINKS[text];
  if (!selector) throw new Error(`Unknown link "${text}"`);
  return selector;
}

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** The link is visible and reads as the given text together with the words in front of it. */
function expectLink(text: string): void {
  cy.get(linkSelector(text))
    .should("be.visible")
    .parent()
    .should(($parent) => expect(normalize($parent.text())).to.contain(text));
}

function expectFieldMessage(label: string, message: string): void {
  field(label).should("have.class", "is-invalid");
  field(label)
    .parent()
    .find(".invalid-feedback")
    .should("be.visible")
    .and("have.css", "color", RED)
    .and("have.text", message);
}

/** The page script has drawn the page (it hides the body until then) and is ready for input. */
function pageReady(): void {
  cy.get("body").should("not.have.class", "d-none");
}

const buyPage = () => `/client/plants/${testPlant(BUY_PLANT).id}/buy`;

/**
 * Notes the page a When step ended on: its address, returnTo value, login message and the
 * links of LINKS that are on it. The Then steps of TC-REG-UI-12 check these notes.
 */
function noteVisit(name: string): void {
  pageReady();
  cy.location().then((location) => {
    cy.get("body").then(($body) => {
      const links: Record<string, string> = {};
      Object.entries(LINKS).forEach(([text, selector]) => {
        const link = $body.find(selector).get(0) as unknown as HTMLAnchorElement | undefined;
        if (link) links[text] = link.href;
      });
      const visit: PageVisit = {
        pathname: location.pathname,
        returnTo: new URLSearchParams(location.search).get("returnTo"),
        message: $body.find('[data-testid="login-alert"] .alert-text').text().trim(),
        links,
      };
      ctx.visits[name] = visit;
    });
  });
}

function visit(name: string): PageVisit {
  const noted = ctx.visits[name];
  if (!noted) throw new Error(`No page was noted as "${name}" in this scenario`);
  return noted;
}

/** Waits until the browser has left the given page (synchronisation after a click). */
function waitToLeave(pathname: string): void {
  cy.location("pathname").should("not.eq", pathname);
}

// ---------------------------------------------------------------- registration page

Given("a Guest opens the Registration page", () => {
  cy.intercept("POST", REGISTER_API).as("register");
  cy.visit("/client/register");
  pageReady();
});

Then("the logo, {string} and the title {string} are displayed", (brand: string, title: string) => {
  cy.get('[data-testid="register-logo"]').should("be.visible");
  cy.get('[data-testid="brand-name"]').should("be.visible").and("have.text", brand);
  cy.get('[data-testid="register-title"]').should("be.visible").and("have.text", title);
});

Then("these fields are displayed in this order, each marked with {string}:", (marker: string, table: DataTable) => {
  const labels = table.raw().flat();
  cy.get("#register-form label.form-label")
    .should("have.length", labels.length)
    .each(($label, index) => {
      const ownText = $label.clone().children().remove().end().text().trim();
      expect(ownText, `label ${index + 1}`).to.eq(labels[index]);
      expect($label.find("span.text-danger").text(), `mark on ${labels[index]}`).to.eq(marker);
      expect($label.attr("for"), `field of ${labels[index]}`).to.eq(FIELD_ID[labels[index]]);
      field(labels[index]).should("be.visible");
    });
});

Then("the hint {string} is displayed below the {string} field", (hint: string, label: string) => {
  field(label).parent().find(".form-text").should("be.visible").and("have.text", hint);
});

When("the Guest enters {string} in the {string} field", (value: string, label: string) => {
  field(label).clear();
  field(label).type(fillTokens(value));
});

Then("the {string} field masks the characters", (label: string) => {
  field(label).should("have.attr", "type", "password").invoke("val").should("not.be.empty");
});

Then("the Register button and the {string} link are displayed", (link: string) => {
  cy.get(SUBMIT).should("be.visible").and("have.text", "Register");
  expectLink(link);
});

When("the Guest leaves all the registration fields empty", () => {
  Object.keys(FIELD_ID).forEach((label) => {
    field(label).clear();
    field(label).should("have.value", "");
  });
});

When("the Guest fills the registration form with:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, raw]) => {
    const value = fillTokens(raw);
    field(label).clear();
    if (value) field(label).type(value, { delay: 0 });
  });
});

When("the Guest clicks the Register button", () => {
  cy.get(SUBMIT).click();
});

Then("the Guest stays on the Registration page", () => {
  cy.location("pathname").should("eq", "/client/register");
});

Then("no registration request is sent", () => {
  cy.get("@register.all").should("have.length", 0);
});

Then("the message {string} is displayed in red below the {string} field", (message: string, label: string) => {
  expectFieldMessage(label, message);
});

Then("these messages are displayed in red below the fields:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, message]) => expectFieldMessage(label, message));
});

Then("the registration request is rejected with status {int}", (status: number) => {
  cy.wait("@register").its("response.statusCode").should("eq", status);
});

// ---------------------------------------------------------------- double click (TC-REG-UI-13)

Given("the registration API responds slowly", () => {
  // No alias here: the request still passes the "register" intercept of the page step,
  // which counts it once.
  cy.intercept("POST", REGISTER_API, (req) => {
    req.on("response", (res) => {
      res.setDelay(2000);
    });
  });
});

When("the Guest double-clicks the Register button", () => {
  cy.get(SUBMIT).dblclick();
});

Then("the Register button is disabled until the response arrives", () => {
  cy.get(SUBMIT).should("be.disabled");
  cy.wait("@register");
});

Then("only {int} request was sent to the registration API", (count: number) => {
  cy.get("@register.all").should("have.length", count);
});

Then("the text {string} is not shown", (text: string) => {
  cy.contains(text).should("not.exist");
});

// ---------------------------------------------------------------- Client login page

Then(
  "the Client login page is displayed with the logo, the title {string}, the {string} link and the {string} link",
  (title: string, firstLink: string, secondLink: string) => {
    cy.location("pathname").should("eq", "/client/login");
    cy.get('[data-testid="login-logo"]').should("be.visible");
    cy.get('[data-testid="login-title"]').should("be.visible").and("have.text", title);
    expectLink(firstLink);
    expectLink(secondLink);
  },
);

Then("the message {string} is displayed at the top of the login card", (message: string) => {
  cy.get('[data-testid="login-alert"] .alert-success').should("be.visible").find(".alert-text").should("have.text", message);
  // The alert sits in the card, above the login form.
  cy.get('[data-testid="login-alert"]').closest(".card").should("exist");
  cy.get('[data-testid="login-alert"]').next().should("have.attr", "data-testid", "login-form");
});

Then("the Client login page is displayed with {string}", (message: string) => {
  cy.location("pathname").should("eq", "/client/login");
  cy.get('[data-testid="login-alert"] .alert-success .alert-text').should("be.visible").and("have.text", message);
});

Then("the message can be closed with its × button", () => {
  cy.get('[data-testid="login-alert"] .alert .btn-close').should("be.visible").click();
  cy.get('[data-testid="login-alert"] .alert').should("not.exist");
});

Then("the header shows the Login and Register links", () => {
  cy.get('[data-testid="header-login"]').should("be.visible").and("contain.text", "Login");
  cy.get('[data-testid="header-register"]').should("be.visible").and("contain.text", "Register");
  cy.get('[data-testid="header-username"]').should("not.exist");
});

When("the Guest clicks the {string} link", (text: string) => {
  cy.location("pathname").then((from) => {
    cy.get(linkSelector(text)).click();
    waitToLeave(from);
    noteVisit(`after clicking "${text}"`);
  });
});

When("the Client logs in with the username {string} and the password {string}", (username: string, password: string) => {
  // Note the login page as it was reached (TC-REG-UI-12 checks its returnTo value and message).
  cy.get('[data-testid="login-form"]').should("be.visible");
  noteVisit("before logging in");
  cy.get('[data-testid="login-username"]').type(fillTokens(username));
  cy.get('[data-testid="login-password"]').type(fillTokens(password), { log: false });
  cy.get('[data-testid="login-submit"]').click();
});

// ---------------------------------------------------------------- returnTo (TC-REG-UI-12)

Given("a plant with stock above 0 exists", () => {
  createPlant(BUY_PLANT, "12.00", 10);
});

Given("the Guest opens the Plant Catalog", () => {
  cy.visit("/client/plants");
  pageReady();
});

When("the Guest clicks Buy on that plant", () => {
  const plant = testPlant(BUY_PLANT);
  // Search for the plant so its card is on the first page.
  cy.get('[data-testid="catalog-search"]').type(plant.name);
  cy.get('[data-testid="catalog-search-button"]').click();
  cy.get(`.plant-card[data-id="${plant.id}"] .btn-buy`).should("be.enabled").click();
  waitToLeave("/client/plants");
  noteVisit("after clicking Buy");
});

Then("the Client login page opened after clicking Buy had returnTo set to the Buy Plant page of that plant", () => {
  const noted = visit("after clicking Buy");
  expect(noted.pathname, "page after clicking Buy").to.eq("/client/login");
  expect(noted.returnTo, "returnTo").to.eq(buyPage());
});

Then("the Registration page opened from the {string} link had the same returnTo value", (text: string) => {
  const noted = visit(`after clicking "${text}"`);
  expect(noted.pathname, `page after clicking "${text}"`).to.eq("/client/register");
  expect(noted.returnTo, "returnTo").to.eq(buyPage());
});

Then("the {string} link on that Registration page had the same returnTo value", (text: string) => {
  const noted = visit('after clicking "Don\'t have an account? Register"');
  const href = noted.links[text];
  expect(href, `"${text}" link on the Registration page`).to.be.a("string");
  const url = new URL(href);
  expect(url.pathname, "link target").to.eq("/client/login");
  expect(url.searchParams.get("returnTo"), "returnTo in the link").to.eq(buyPage());
});

Then(
  "the Client login page shown after registering had the same returnTo value and the message {string}",
  (message: string) => {
    const noted = visit("before logging in");
    expect(noted.pathname, "page after registering").to.eq("/client/login");
    expect(noted.returnTo, "returnTo").to.eq(buyPage());
    expect(noted.message, "message on the login page").to.eq(message);
  },
);

Then("the Buy Plant page of that plant is displayed", () => {
  cy.location("pathname").should("eq", buyPage());
  cy.get("#plant-name").should("have.text", testPlant(BUY_PLANT).name);
});
