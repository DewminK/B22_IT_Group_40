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
  @M3 @TC-CAT-API-02
  Scenario Outline: TC-CAT-API-02 Category search is partial and case-insensitive
    Given the application is running
    And an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/admin/categories?search=<searchTerm>"
    Then the response status is 200
    And the response field "success" is true
    And all returned categories match the search term "<searchTerm>"

    Examples:
      | searchTerm |
      | ind        |
      | IND        |

  @M3 @TC-CAT-API-03
  Scenario: TC-CAT-API-03 Searching for a non-existing category returns empty results
    Given the application is running
    And an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/admin/categories?search=xyz"
    Then the response status is 200
    And the response field "success" is true
    And the category search results are empty


  @M3 @TC-CAT-API-04
  Scenario: TC-CAT-API-04 Categories are filtered by parent ID
    Given the application is running
    And an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/admin/categories?parentId=1"
    Then the response status is 200
    And the response field "success" is true
    And all returned categories belong to parent ID 1