/** Zero price bug test for the Plant API (TC-PLANT-API-16). */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, ENDPOINTS, testSubCategory } from "../../api";
import { ctx } from "../../context";
import { deleteAfterScenario } from "../../plants";
import type { Plant } from "../../types";

When("the Admin attempts to create a plant with zero price", () => {
  testSubCategory().then((categoryId) => {
    const plant = { name: `Zero${ctx.uid}`, categoryId, price: 0, quantity: 5 };

    adminApi<Plant>("POST", ENDPOINTS.plants, plant).then((res) => {
      ctx.res = res;
      // If the plant is created by mistake, delete it after the test.
      if (res.status === 201 && res.body.data) deleteAfterScenario(res.body.data.id);
    });
  });
});

// Used by both the API test and the UI test.
Then("the zero-price plant creation is rejected with a price validation error", () => {
  expect(ctx.res, "plant creation response").to.exist;
  expect(ctx.res!.status, "Plant creation HTTP status").to.eq(400);
  expect(ctx.res!.body.errors).to.have.property("price");
  expect(ctx.res!.body.errors.price).to.match(/greater than 0/i);
});
