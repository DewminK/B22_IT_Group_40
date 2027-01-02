import { DataTable, Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { createPlant, testPlant } from "../../api";
import { ctx, fillTokens, type PageVisit } from "../../context";
import { clientHeader } from "../../pages/common/ClientHeader";
import { clientLoginPage } from "../../pages/common/LoginPage";
import { authLinks } from "../../pages/client/AuthLinks";
import { buyPlantPage } from "../../pages/client/BuyPlantPage";
import { plantCatalogPage } from "../../pages/client/PlantCatalogPage";
import { registrationPage } from "../../pages/client/RegistrationPage";

const REGISTER_API = "**/api/client/public/auth/register";
const RED = "rgb(220, 53, 69)";

const BUY_PLANT = "Buy";

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

function expectLink(text: string): void {
  authLinks
    .link(text)
    .should("be.visible")
    .parent()
    .should(($parent) => expect(normalize($parent.text())).to.contain(text));
}

function expectFieldMessage(label: string, message: string): void {
  registrationPage.field(label).should("have.class", "is-invalid");
  registrationPage
    .fieldMessage(label)
    .should("be.visible")
    .and("have.css", "color", RED)
    .and("have.text", message);
}

const buyPage = () => buyPlantPage.pathOf(testPlant(BUY_PLANT).id);

function noteVisit(name: string): void {
  clientLoginPage.waitUntilReady();
  cy.location().then(({ pathname, search }) => {
    authLinks.addresses().then((links) => {
      clientLoginPage.readAlertText().then((message) => {
        ctx.visits[name] = { pathname, returnTo: new URLSearchParams(search).get("returnTo"), message, links };
      });
    });
  });
}

function visit(name: string): PageVisit {
  const noted = ctx.visits[name];
  if (!noted) throw new Error(`No page was noted as "${name}" in this scenario`);
  return noted;
}

function waitToLeave(pathname: string): void {
  cy.location("pathname").should("not.eq", pathname);
}

// ---------------------------------------------------------------- registration page

Given("a Guest opens the Registration page", () => {
  cy.intercept("POST", REGISTER_API).as("register");
  registrationPage.open();
});

Then("the logo, {string} and the title {string} are displayed", (brand: string, title: string) => {
  registrationPage.logo().should("be.visible");
  registrationPage.brandName().should("be.visible").and("have.text", brand);
  registrationPage.title().should("be.visible").and("have.text", title);
});

Then("these fields are displayed in this order, each marked with {string}:", (marker: string, table: DataTable) => {
  const labels = table.raw().flat();
  registrationPage
    .labels()
    .should("have.length", labels.length)
    .each(($label, index) => {
      const { text, mark, fieldId } = registrationPage.readLabel($label);
      expect(text, `label ${index + 1}`).to.eq(labels[index]);
      expect(mark, `mark on ${labels[index]}`).to.eq(marker);
      expect(fieldId, `field of ${labels[index]}`).to.eq(registrationPage.fieldId(labels[index]));
      registrationPage.field(labels[index]).should("be.visible");
    });
});

Then("the hint {string} is displayed below the {string} field", (hint: string, label: string) => {
  registrationPage.fieldHint(label).should("be.visible").and("have.text", hint);
});

When("the Guest enters {string} in the {string} field", (value: string, label: string) => {
  registrationPage.enter(label, fillTokens(value));
});

Then("the {string} field masks the characters", (label: string) => {
  registrationPage.field(label).should("have.attr", "type", "password").invoke("val").should("not.be.empty");
});

Then("the Register button and the {string} link are displayed", (link: string) => {
  registrationPage.submitButton().should("be.visible").and("have.text", "Register");
  expectLink(link);
});

When("the Guest leaves all the registration fields empty", () => {
  registrationPage.fieldLabels.forEach((label) => {
    registrationPage.enter(label, "");
    registrationPage.field(label).should("have.value", "");
  });
});

When("the Guest fills the registration form with:", (table: DataTable) => {
  Object.entries(table.rowsHash()).forEach(([label, raw]) => {
    registrationPage.enter(label, fillTokens(raw), { delay: 0 });
  });
});

When("the Guest clicks the Register button", () => {
  registrationPage.submitButton().click();
});

Then("the Guest stays on the Registration page", () => {
  cy.location("pathname").should("eq", registrationPage.path);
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
  cy.intercept("POST", REGISTER_API, (req) => {
    req.on("response", (res) => {
      res.setDelay(2000);
    });
  });
});

When("the Guest double-clicks the Register button", () => {
  registrationPage.submitButton().dblclick();
});

Then("the Register button is disabled until the response arrives", () => {
  registrationPage.submitButton().should("be.disabled");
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
    cy.location("pathname").should("eq", clientLoginPage.path);
    clientLoginPage.logo().should("be.visible");
    clientLoginPage.title().should("be.visible").and("have.text", title);
    expectLink(firstLink);
    expectLink(secondLink);
  },
);

Then("the message {string} is displayed at the top of the login card", (message: string) => {
  clientLoginPage.successText().should("be.visible").and("have.text", message);
  clientLoginPage.alert().closest(".card").should("exist");
  clientLoginPage.alert().next().should("have.attr", "data-testid", "login-form");
});

Then("the Client login page is displayed with {string}", (message: string) => {
  cy.location("pathname").should("eq", clientLoginPage.path);
  clientLoginPage.successText().should("be.visible").and("have.text", message);
});

Then("the message can be closed with its × button", () => {
  clientLoginPage.alertCloseButton().should("be.visible").click();
  clientLoginPage.alertBox().should("not.exist");
});

Then("the header shows the Login and Register links", () => {
  clientHeader.link("Login").should("be.visible").and("contain.text", "Login");
  clientHeader.link("Register").should("be.visible").and("contain.text", "Register");
  clientHeader.username().should("not.exist");
});

When("the Guest clicks the {string} link", (text: string) => {
  cy.location("pathname").then((from) => {
    authLinks.link(text).click();
    waitToLeave(from);
    noteVisit(`after clicking "${text}"`);
  });
});

When("the Client logs in with the username {string} and the password {string}", (username: string, password: string) => {
  clientLoginPage.form().should("be.visible");
  noteVisit("before logging in");
  clientLoginPage.logIn(fillTokens(username), fillTokens(password));
});

// ---------------------------------------------------------------- returnTo (TC-REG-UI-12)

Given("a plant with stock above 0 exists", () => {
  createPlant(BUY_PLANT, "12.00", 10);
});

Given("the Guest opens the Plant Catalog", () => {
  plantCatalogPage.open();
});

When("the Guest clicks Buy on that plant", () => {
  plantCatalogPage.buy(testPlant(BUY_PLANT));
  waitToLeave(plantCatalogPage.path);
  noteVisit("after clicking Buy");
});

Then("the Client login page opened after clicking Buy had returnTo set to the Buy Plant page of that plant", () => {
  const noted = visit("after clicking Buy");
  expect(noted.pathname, "page after clicking Buy").to.eq(clientLoginPage.path);
  expect(noted.returnTo, "returnTo").to.eq(buyPage());
});

Then("the Registration page opened from the {string} link had the same returnTo value", (text: string) => {
  const noted = visit(`after clicking "${text}"`);
  expect(noted.pathname, `page after clicking "${text}"`).to.eq(registrationPage.path);
  expect(noted.returnTo, "returnTo").to.eq(buyPage());
});

Then("the {string} link on that Registration page had the same returnTo value", (text: string) => {
  const noted = visit('after clicking "Don\'t have an account? Register"');
  const href = noted.links[text];
  expect(href, `"${text}" link on the Registration page`).to.be.a("string");
  const url = new URL(href);
  expect(url.pathname, "link target").to.eq(clientLoginPage.path);
  expect(url.searchParams.get("returnTo"), "returnTo in the link").to.eq(buyPage());
});

Then(
  "the Client login page shown after registering had the same returnTo value and the message {string}",
  (message: string) => {
    const noted = visit("before logging in");
    expect(noted.pathname, "page after registering").to.eq(clientLoginPage.path);
    expect(noted.returnTo, "returnTo").to.eq(buyPage());
    expect(noted.message, "message on the login page").to.eq(message);
  },
);

Then("the Buy Plant page of that plant is displayed", () => {
  cy.location("pathname").should("eq", buyPage());
  buyPlantPage.plantName().should("have.text", testPlant(BUY_PLANT).name);
});
