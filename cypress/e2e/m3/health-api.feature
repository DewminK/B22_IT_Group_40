Feature: Health Endpoint API

  @TC-HLT-API-01
  Scenario: Verify that the health endpoint returns application and database status without authentication
    Given the application is running
    When the health endpoint is requested without authentication
    Then the health endpoint should return HTTP 200 with application and database status UP