import { defineConfig } from "cypress";
import createBundler from "@bahmutov/cypress-esbuild-preprocessor";
import { addCucumberPreprocessorPlugin } from "@badeball/cypress-cucumber-preprocessor";
import { createEsbuildPlugin } from "@badeball/cypress-cucumber-preprocessor/esbuild";
import { allureCypress } from "allure-cypress/reporter";
import cypressOnFix from "cypress-on-fix";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:8080",
    specPattern: "cypress/e2e/**/*.feature",
    // Wide enough for the Admin left navigation panel (it turns into a ☰ menu below 992 px).
    viewportWidth: 1280,
    viewportHeight: 800,

    screenshotOnRunFailure: true,

    async setupNodeEvents(cypressOn, config) {
      const on = cypressOnFix(cypressOn);
      await addCucumberPreprocessorPlugin(on, config);
      on("file:preprocessor", createBundler({ plugins: [createEsbuildPlugin(config)] }));
      allureCypress(on, config, { resultsDir: "allure-results" });
      return config;
    },
  },
});
