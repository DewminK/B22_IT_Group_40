@m1 @ui @224242V
Feature: Client login return address and Admin session end
  Test cases TC-LOGIN-UI-04 and TC-SESS-UI-03 (Member 6, 224242V), written from the reproduction steps of
  BUG-LOGIN-UI-001 and BUG-SESS-UI-001 in the bug report. Both scenarios currently FAIL because of those open defects.
  Every scenario has one Given, one When and one Then; extra steps use And.
  The Client and Admin usernames and passwords come from cypress.env.json.

  @TC-LOGIN-UI-04 @known-bug @BUG-LOGIN-UI-001
  Scenario: A returnTo value that leaves the Client App through ".." is ignored after the Client logs in
    Given a Guest opens the Client login page with the returnTo value "/client/../admin/login"
    When the Client logs in with the saved Client account
    Then the Client is taken to "/client/plants" inside the Client App

  # Cypress has one browser tab, so "tab B" is simulated: see the comment in login_session_ui.steps.ts.
  @TC-SESS-UI-03 @known-bug @BUG-SESS-UI-001
  Scenario: A request after the Admin logged out in another tab shows the login page with a session expired message
    Given the Admin is logged in
    And the Users page is open in tab A
    When the Admin logs out in tab B
    And the Admin clicks Search in tab A
    Then the Admin Login page "/admin/login" is displayed
    And the login page shows the message "Your session has expired. Please log in again."
