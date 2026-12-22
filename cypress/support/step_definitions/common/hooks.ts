import { Before } from "@badeball/cypress-cucumber-preprocessor";
import { resetCtx } from "../../context";
import { cleanupTestData } from "../../api";

Before(() => {
  resetCtx();
});

afterEach(() => {
  cleanupTestData();
});
