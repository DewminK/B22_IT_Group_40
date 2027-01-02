import { When } from "@badeball/cypress-cucumber-preprocessor";
import { ctx } from "../../context";
import { plantFormPage } from "../../pages/m3/PlantFormPage";

When(
  "the Admin submits the Add Plant form with zero price",
  () => {
    plantFormPage.openFromPlantList();
    plantFormPage.enterName(`Zero${ctx.uid.slice(-12)}`);
    plantFormPage.selectFirstCategory();
    plantFormPage.enterPrice("0");
    plantFormPage.enterQuantity("5");

    cy.intercept("POST", "**/api/admin/plants").as("createPlant");

    plantFormPage.save();

    cy.wait("@createPlant").then(({ response }) => {
      expect(response, "Plant creation response").to.exist;

      if (!response) {
        throw new Error("Plant creation returned no response");
      }

      // Track an incorrectly created plant for cleanup.
      if (response.statusCode === 201 && response.body.data?.id) {
        ctx.plantIds.push(response.body.data.id);
      }

      expect(response.statusCode, "Plant creation HTTP status").to.eq(400);
      expect(response.body.errors?.price).to.match(/greater than 0/i);
    });
  },
);