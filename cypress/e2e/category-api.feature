Feature: Category Management API

  @M3 @TC-CAT-API-01
  Scenario: TC-CAT-API-01 Categories are retrieved in the default ID ascending order
    Given the application is running
    And an Admin token is obtained from the Admin login API
    And at least two categories exist
    When the Admin sends a GET request to "/api/admin/categories"
    Then the response status is 200
    And the response field "success" is true
    And the categories are in ascending ID order, starting from the lowest ID
    And the response has the pagination information for the default first page
