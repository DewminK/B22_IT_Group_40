/** Client App header navigation (TC-NAV-UI-01 and TC-NAV-UI-02). */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { clientHeader } from "../../pages/common/ClientHeader";
import { clientLoginPage } from "../../pages/common/LoginPage";

// "the Admin opens {string}" is the Admin wording; Guests and Clients use this one.
When("the user opens {string}", (path: string) => {
  cy.visit(path);
});

When("the Client logs in through the Client login page", () => {
  cy.env(["clientUsername", "clientPassword"], { log: false }).then((values) => {
    const { clientUsername, clientPassword } = values as { clientUsername?: string; clientPassword?: string };
    if (!clientUsername || !clientPassword) {
      throw new Error("Add clientUsername and clientPassword to cypress.env.json");
    }
    cy.wrap(clientUsername, { log: false }).as("clientUsername");
    clientLoginPage.open();
    clientLoginPage.logIn(clientUsername, clientPassword);
  });
});

Then("the Client header shows the Login and Register links", () => {
  clientHeader.root().should("be.visible");
  clientHeader.link("Login").should("be.visible").and("contain.text", "Login");
  clientHeader.link("Register").should("be.visible").and("contain.text", "Register");
  clientHeader.link("Logout").should("not.exist");
});

Then("the Client header shows the username, My Purchases and Logout", () => {
  cy.get<string>("@clientUsername").then((username) => {
    clientHeader.username().should("have.text", username);
  });
  clientHeader.link("My Purchases").should("be.visible");
  clientHeader.link("Logout").should("be.visible");
  clientHeader.link("Login").should("not.exist");
});

Then("the user clicks {string} in the Client header", (name: string) => {
  clientHeader.click(name);
});

Then("the {string} link is highlighted in the Client header", (name: string) => {
  clientHeader.activeLinks().should("have.length", 1);
  clientHeader.link(name).should("have.class", "active").and("have.attr", "aria-current", "page");
});
