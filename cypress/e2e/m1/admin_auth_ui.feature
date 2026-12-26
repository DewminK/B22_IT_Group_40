@m1 @ui @224242V
Feature: Admin login page
  The Admin signs in on /admin/login and is taken to the Dashboard.
  Test cases TC-AUTH-UI-01 to TC-AUTH-UI-03 (Member 6, 224242V).
  Every scenario has one Given, one When and one Then; extra steps use And.
  The Admin username and password come from cypress.env.json: {adminUsername} and {adminPassword} are replaced
  with them, so the real password is never written in a feature file or shown in the Cypress command log.

  # Every scenario starts on the Admin login page with nobody logged in.
  Background:
    Given the Admin opens the Admin login page

  @TC-AUTH-UI-01
  Scenario: Valid credentials take the Admin to the Dashboard
    When the Admin enters "{adminUsername}" in the login "Username" field
    And the Admin enters "{adminPassword}" in the login "Password" field
    # The page is left when Login is clicked, so the masking is checked before that.
    And the login "Password" field masks the characters
    And the Admin clicks the Login button
    Then the page "/admin/dashboard" is displayed
    And the Dashboard is loaded

  @TC-AUTH-UI-02
  Scenario: Both fields empty keeps the Admin on the login page with a message below each field
    When the Admin leaves both login fields empty
    And the Admin clicks the Login button
    Then the Admin stays on the Admin login page
    And these messages are displayed in red below the login fields:
      | Username | Username is required |
      | Password | Password is required |

  @TC-AUTH-UI-03
  Scenario: A wrong password shows "Invalid username or password." and keeps the Admin on the login page
    When the Admin enters "{adminUsername}" in the login "Username" field
    And the Admin enters "Wrong@123" in the login "Password" field
    And the Admin clicks the Login button
    Then the login page shows the message "Invalid username or password."
    And the Admin stays on the Admin login page
    And the login "Password" field masks the characters
