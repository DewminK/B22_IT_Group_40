import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { ENDPOINTS, keepResponse, publicApi } from "../../api";
import { ctx } from "../../context";
import type { ApiResponse } from "../../types";

type HealthData = {
  status: string;
  database: string;
};

When("the health endpoint is requested without authentication", () => {
  publicApi<HealthData>("GET", ENDPOINTS.health).then((res) => {
    keepResponse("health", res);
  });
});

Then(
  "the health endpoint should return HTTP 200 with application and database status UP",
  () => {
    const response = ctx.responses["health"];
    const body = response.body as ApiResponse<HealthData>;

    expect(response.status).to.eq(200);
    expect(body.success).to.eq(true);
    expect(body.message).to.eq("Application is running");
    expect(body.data?.status).to.eq("UP");
    expect(body.data?.database).to.eq("UP");
  },
);