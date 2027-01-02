import { After, Before } from "@badeball/cypress-cucumber-preprocessor";
import { resetM1State, restoreExistingAccounts } from "../../users";

// Runs before every scenario (all step files are loaded for every feature file).
Before(() => {
  resetM1State();
});

// A scenario that deactivates the saved Client account (TC-USR-API-12, TC-USR-UI-12) must not leave it
// Inactive, even when the scenario fails half way, because every other test logs in with that account.
After(() => {
  restoreExistingAccounts();
});
