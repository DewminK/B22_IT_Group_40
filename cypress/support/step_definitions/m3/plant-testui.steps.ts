import { When } from "@badeball/cypress-cucumber-preprocessor";
import { ctx } from "../../context";

When(
  "the Admin submits the Add Plant form with zero price",
  () => {
    cy.visit("/admin/plants");

    cy.contains("a, button", "Add Plant")
      .should("be.visible")
      .click();

    cy.get('[data-testid="plant-name"]')
      .should("be.visible")
      .type(`Zero${ctx.uid.slice(-12)}`);

    cy.get('[data-testid="plant-category"]')
      .find("option")
      .not('[value=""]')
      .first()
      .then(($option) => {
        const categoryId = String($option.val());

        cy.get('[data-testid="plant-category"]')
          .select(categoryId);
      });

    cy.get('[data-testid="plant-price"]').type("0");
    cy.get('[data-testid="plant-quantity"]').type("5");

    cy.intercept("POST", "**/api/admin/plants").as("createPlant");

    cy.get('[data-testid="plant-save"]').click();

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