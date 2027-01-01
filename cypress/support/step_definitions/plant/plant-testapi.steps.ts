import { When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { adminApi, ENDPOINTS } from "../../api";
import { ctx } from "../../context";
import type { Category, Plant } from "../../types";

When("the Admin attempts to create a plant with zero price", () => {
  return adminApi<Category[]>(
    "GET",
    `${ENDPOINTS.categories}/sub`,
  ).then((categoryRes) => {
    expect(categoryRes.status).to.eq(200);

    const category = (categoryRes.body.data ?? [])[0];

    if (!category) {
      throw new Error("No valid sub-category is available for the test");
    }

    const plantName = `Zero${ctx.uid.slice(-12)}`;

    return adminApi<Plant>("POST", ENDPOINTS.plants, {
      name: plantName,
      categoryId: category.id,
      price: 0,
      quantity: 5,
    }).then((res) => {
      ctx.res = res;

      // Track the plant if the application incorrectly creates it.
      if (res.status === 201 && res.body.data?.id) {
        ctx.plantIds.push(res.body.data.id);
      }
    });
  });
});

Then(
  "the zero-price plant creation is rejected with a price validation error",
  () => {
    if (!ctx.res) {
      throw new Error("No plant creation response was recorded");
    }

    expect(ctx.res.status, "Plant creation HTTP status").to.eq(400);
    expect(ctx.res.body.errors).to.have.property("price");
    expect(ctx.res.body.errors.price).to.match(/greater than 0/i);
  },
);