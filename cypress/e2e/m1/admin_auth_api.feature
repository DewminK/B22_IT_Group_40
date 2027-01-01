@m1 @api @224242V
Feature: Admin login API
  POST /api/admin/auth/login signs the Admin in and returns a token.
  Test cases TC-AUTH-API-01 to TC-AUTH-API-03 (Member 6, 224242V).
  Every scenario has one Given, one When and one Then; extra steps use And.
  The Admin username and password come from cypress.env.json, so they are not written here.

  Background:
    Given the application is running

  @TC-AUTH-API-01
  Scenario: Admin login with valid credentials returns 200 and a token for an active Admin
    When the saved Admin account logs in through the Admin login API
    Then the response status is 200
    And the response field "success" is true
    And the response message is "Login successful"
    And the response field "data.token" is present
    And the response field "data.tokenType" is "Bearer"
    And the response field "data.expiresAt" is a UTC timestamp ending in Z
    And the response field "data.user.role" is "ADMIN"
    And the response field "data.user.status" is "ACTIVE"

  @TC-AUTH-API-02
  Scenario: Admin login with both fields empty returns 400 with a message for each field and no token
    When an Admin login request is sent with:
      """
      {
        "username": "",
        "password": ""
      }
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response errors are:
      | username | Username is required |
      | password | Password is required |
    And the response contains no token

  @TC-AUTH-API-03
  Scenario: Admin login with a wrong password returns 401 and no token
    When an Admin login request is sent with the saved Admin username and the password "Wrong@123"
    Then the response status is 401
    And the response field "success" is false
    And the response message is "Invalid username or password."
    And the response contains no token
