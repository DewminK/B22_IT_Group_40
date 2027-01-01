/** Buy Plant API: buy-info and purchases (TC-BUY-API-01..06, 224024F). */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, clientApi, clientPurchase, ENDPOINTS, keepResponse, publicApi, testPlant } from "../../api";
import { credentials } from "../../auth";
import { salesOf } from "../../catalog";
import { cents, ctx } from "../../context";

const buyInfo = (shortName: string) => `/api/client/plants/${testPlant(shortName).id}/buy-info`;

// ---------------------------------------------------------------- requests

When("the Client requests the purchase details of {string} as {string}", (shortName: string, name: string) => {
  clientApi("GET", buyInfo(shortName)).then((res) => keepResponse(name, res));
});

When("the purchase details of {string} are requested without a token", (shortName: string) => {
  publicApi("GET", buyInfo(shortName)).then((res) => keepResponse("purchase details", res));
});

When("the Client sends a purchase of {int} {string} as {string}", (quantity: number, shortName: string, name: string) => {
  clientPurchase(shortName, quantity).then((res) => keepResponse(name, res));
});

When("a purchase of {int} {string} is sent with the Admin token as {string}", (quantity: number, shortName: string, name: string) => {
  adminApi("POST", ENDPOINTS.purchases, { plantId: testPlant(shortName).id, quantity }).then((res) => {
    // Only when the app wrongly accepts it: remember the sale so that it is deleted again.
    if (res.status === 201 && res.body.data) ctx.saleIds.push(res.body.data.id);
    keepResponse(name, res);
  });
});

// ---------------------------------------------------------------- checks

Then("the {string} response is for the plant {string}", (name: string, shortName: string) => {
  expect(ctx.responses[name].body.data.plantName, `"${name}" data.plantName`).to.eq(testPlant(shortName).name);
});

Then(
  "the Admin sales list shows one Client sale of {string} with quantity {int} and total price {float}",
  (shortName: string, quantity: number, total: number) => {
    credentials("client").then(({ username }) => {
      salesOf(shortName).then((sales) => {
        expect(sales.length, `sales of ${shortName}`).to.eq(1);
        expect(sales[0].quantity, "quantity").to.eq(quantity);
        expect(cents(sales[0].totalPrice), "totalPrice (in cents)").to.eq(cents(total));
        expect(sales[0].customer, "customer").to.eq(username);
        expect(sales[0].customerType, "customerType").to.eq("CLIENT");
      });
    });
  },
);
