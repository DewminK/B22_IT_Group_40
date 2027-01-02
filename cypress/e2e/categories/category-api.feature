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
    And the category list has its test data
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
    And the category list has its test data
    When the Admin requests the categories under "Indoor"
    Then the response status is 200
    And the response field "success" is true
    And all returned categories belong to "Indoor"


  @M3 @TC-CAT-API-05
  Scenario Outline: TC-CAT-API-05 Categories are sorted by the selected field and direction
    Given the application is running
    And an Admin token is obtained from the Admin login API
    And the category list has its test data
    When the Admin sends a GET request to "/api/admin/categories?sortBy=<sortBy>&sortDir=<sortDir>&size=100"
    Then the response status is 200
    And the response field "success" is true
    And the categories are sorted by "<sortBy>" in "<sortDir>" order

    Examples:
      | sortBy | sortDir |
      | id     | asc     |
      | id     | desc    |
      | name   | asc     |
      | name   | desc    |
      | parent | asc     |
      | parent | desc    |

  @M3 @TC-CAT-API-06
  Scenario: TC-CAT-API-06 Pagination returns the next category without duplicates
    Given the application is running
    And an Admin token is obtained from the Admin login API
    And the category list has its test data
    When the Admin retrieves category page 1 and page 2 with page size 1
    Then both category pages are returned successfully without duplicate records
  
  @M3 @TC-CAT-API-07
  Scenario: TC-CAT-API-07 Requesting page zero returns a validation error
    Given the application is running
    And an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/admin/categories?page=0"
    Then the response status is 400
    And the response message is "Page must be 1 or greater"

  @M3 @TC-CAT-API-08
  Scenario: TC-CAT-API-08 Main category list excludes the specified category
    Given the application is running
    And an Admin token is obtained from the Admin login API
    And a disposable main category with a sub-category exists
    When the Admin requests main categories excluding the test sub-category and main category
    Then both main category responses contain the expected categories

@TC-CAT-API-09
Scenario: Verify that the API trims leading and trailing spaces when creating a main category
  Given an Admin token is obtained from the Admin login API
  When a main category is created with leading and trailing spaces
  Then the category should be created successfully with the trimmed name

@TC-CAT-API-10
Scenario: Verify that the API rejects a category name shorter than three characters
  Given an Admin token is obtained from the Admin login API
  When the Admin creates a category with a name shorter than three characters
  Then the category creation is rejected with a validation error

@TC-CAT-API-11
Scenario: Verify that the API prevents a duplicate category name under the same parent
  Given an Admin token is obtained from the Admin login API
  And the category list has its test data
  When the Admin creates a duplicate main category named "indoor"
  Then the category creation is rejected because the name already exists

@TC-CAT-API-12
Scenario: Verify that the API prevents creating a third-level category
  Given an Admin token is obtained from the Admin login API
  And a disposable main category with a sub-category exists
  When the Admin creates a third-level category
  Then the category creation is rejected because the parent is not a main category

@TC-CAT-API-13
Scenario: Verify that the API updates an existing category successfully
  Given an Admin token is obtained from the Admin login API
  And a disposable main category with a sub-category exists
  When the Admin updates the test sub-category with new details
  Then the category update succeeds with the new details

@TC-CAT-API-14
Scenario: Verify that the API prevents deleting a category that has subcategories
  Given an Admin token is obtained from the Admin login API
  And a disposable main category with a sub-category exists
  When the Admin attempts to delete a main category with two sub-categories
  Then the category deletion is rejected because it has subcategories
