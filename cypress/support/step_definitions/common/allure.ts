import { Before } from "@badeball/cypress-cucumber-preprocessor";
import * as allure from "allure-js-commons/sync";

Before(({ pickle, gherkinDocument }) => {
  const folder = /cypress\/e2e\/([^/]+)\//.exec(Cypress.spec.relative.replace(/\\/g, "/"))?.[1];
  if (folder) allure.epic(folder);
  if (gherkinDocument.feature) allure.feature(gherkinDocument.feature.name);
  allure.tags(...pickle.tags.map((tag) => tag.name.replace(/^@/, "")));
});
