import { defineConfig } from "allure";

export default defineConfig({
  name: "B22 IT Group 40 - Cypress Test Report",
  resultsDir: "./allure-results",
  output: "./allure-report",
  host: "127.0.0.1",
  plugins: {
    awesome: {
      options: {
        singleFile: true,
        groupBy: ["epic", "feature"],
      },
    },
  },
});
