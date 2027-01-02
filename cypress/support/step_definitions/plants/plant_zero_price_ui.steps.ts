/** Zero price bug test for the Add Plant page (TC-PLANT-UI-16). Uses the Plant page object. */
import { When } from "@badeball/cypress-cucumber-preprocessor";
import { ctx } from "../../context";
import { plantFormPage } from "../../pages/admin/PlantFormPage";
import { deleteAfterScenario } from "../../plants";

When("the Admin submits the Add Plant form with zero price", () => {
  plantFormPage.fill("Plant Name", `Zero${ctx.uid}`);
  plantFormPage.fill("Category", `S${ctx.uid}`);
  plantFormPage.fill("Price", "0");
  plantFormPage.fill("Quantity", "5");

  cy.intercept("POST", "/api/admin/plants").as("zeroPricePlant");
  plantFormPage.clickSave();

  cy.wait("@zeroPricePlant").then(({ response }) => {
    if (!response) throw new Error("Plant creation returned no response");

    // The Then step checks this response.
    ctx.res = { status: response.statusCode, body: response.body } as Cypress.Response<any>;

    // If the plant is created by mistake, delete it after the test.
    if (response.statusCode === 201 && response.body.data) deleteAfterScenario(response.body.data.id);
  });
});
