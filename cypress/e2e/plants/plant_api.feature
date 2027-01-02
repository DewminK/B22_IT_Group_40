@m4 @api
Feature: Plant Management API
  The Admin adds, changes, lists and deletes plants through /api/admin/plants.
  Test cases TC-PLANT-API-01 to TC-PLANT-API-15 (Member 4, 224092J).
  Every scenario has one Given, one When and one Then; extra steps use And.
  Each scenario creates its own main category "M{uid}", sub-category "S{uid}" and plants, so it does
  not depend on the IDs of one database. {testSub}, {testMain} and {plant:Name} are replaced with
  their IDs, and {uid} with a new unique text in every scenario.

  Background:
    Given the application is running

  @TC-PLANT-API-01
  Scenario: The Admin can add a plant with a valid name, sub-category, price and quantity
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Jade Plant {uid}", "categoryId": {testSub}, "price": 35.50, "quantity": 12}
      """
    Then the response status is 201
    And the response field "success" is true
    And the response message is "Plant created successfully"
    And the response field "data.id" is present
    And the response field "data.name" is "Jade Plant {uid}"
    And the response field "data.categoryName" is "S{uid}"
    And the response field "data.price" is 35.50
    And the response field "data.quantity" is 12
    And the response field "data.lowStock" is false

  @TC-PLANT-API-02
  Scenario: A plant is created when the price is exactly the maximum of 10000.00
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Money Tree {uid}", "categoryId": {testSub}, "price": 10000.00, "quantity": 1}
      """
    Then the response status is 201
    And the response field "success" is true
    And the response message is "Plant created successfully"
    And the response field "data.price" is 10000.00
    And the response field "data.lowStock" is true

  @TC-PLANT-API-03
  Scenario: A price of 10000.01 returns 400 with "Price cannot exceed 10000.00"
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Silver Bonsai {uid}", "categoryId": {testSub}, "price": 10000.01, "quantity": 1}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response error for "price" is "Price cannot exceed 10000.00"
    And no plant named "Silver Bonsai {uid}" exists

  @TC-PLANT-API-04
  Scenario: A price with three decimal places returns 400 with "Price can have at most 2 decimal places"
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Peace Lily {uid}", "categoryId": {testSub}, "price": 10.555, "quantity": 5}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response error for "price" is "Price can have at most 2 decimal places"

  # Known bug BUG-PLANT-API-001: the price is returned as 10.5 instead of 10.50.
  @TC-PLANT-API-05 @known-bug @BUG-PLANT-API-001
  Scenario: A price of 10.500 is accepted and returned with two decimal places as 10.50
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Pothos Plant {uid}", "categoryId": {testSub}, "price": 10.500, "quantity": 5}
      """
    Then the response status is 201
    And the response field "success" is true
    And the response message is "Plant created successfully"
    And the response JSON writes "price" as 10.50

  @TC-PLANT-API-06
  Scenario: The Admin can change the price of an existing plant with PUT
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Boston Fern | 27.75 | 10       |
    When the Admin sends PUT "/api/admin/plants/{plant:Boston Fern}" with the plant body:
      """
      {"name": "Boston Fern {uid}", "categoryId": {testSub}, "price": 28.50, "quantity": 10}
      """
    Then the response status is 200
    And the response field "success" is true
    And the response message is "Plant updated successfully"
    And the response field "data.price" is 28.50
    And the response field "data.quantity" is 10

  @TC-PLANT-API-07
  Scenario: A decimal quantity returns only the error "Quantity must be a whole number"
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Aloe Vera {uid}", "categoryId": {testSub}, "price": 12.00, "quantity": 2.5}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response errors are:
      | quantity | Quantity must be a whole number |

  @TC-PLANT-API-08
  Scenario: A main category ID returns 400 with "Category must be a sub-category"
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Money Plant {uid}", "categoryId": {testMain}, "price": 20.00, "quantity": 5}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response error for "categoryId" is "Category must be a sub-category"

  @TC-PLANT-API-09
  Scenario: An existing plant name sent in upper case returns 409 with "Plant name already exists"
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Boston Fern | 27.75 | 10       |
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "BOSTON FERN {UID}", "categoryId": {testSub}, "price": 20.00, "quantity": 3}
      """
    Then the response status is 409
    And the response field "success" is false
    And the response error for "name" is "Plant name already exists"

  @TC-PLANT-API-10
  Scenario: Spaces around the plant name are trimmed before the 3 to 25 character rule is checked
    Given the plant test sub-category exists
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "   Ro   ", "categoryId": {testSub}, "price": 10.00, "quantity": 5}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response error for "name" is "Plant name must be between 3 and 25 characters"

  @TC-PLANT-API-11
  Scenario: An empty JSON body returns 400 with every required-field message
    When the Admin sends POST "/api/admin/plants" with the plant body:
      """
      {}
      """
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Validation failed"
    And the response errors are:
      | name       | Plant name is required |
      | categoryId | Category is required   |
      | price      | Price is required      |
      | quantity   | Quantity is required   |

  @TC-PLANT-API-12
  Scenario: A plant with sales records cannot be deleted and 409 is returned
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Kentia Palm | 60.00 | 19       |
    And the plant "Kentia Palm" has a sale of 1
    When the Admin sends a DELETE request for the plant "Kentia Palm"
    Then the response status is 409
    And the response field "success" is false
    And the response message is "Plant cannot be deleted because it has sales records."
    And the plant "Kentia Palm" still exists in the system

  @TC-PLANT-API-13
  Scenario: A plant ID that does not exist returns 404 with "Plant not found"
    When the Admin sends a GET request to "/api/admin/plants/999999"
    Then the response status is 404
    And the response field "success" is false
    And the response message is "Plant not found"
    And the response has no data field

  @TC-PLANT-API-14
  Scenario: Filtering the plant list by a main category returns the plants of all its sub-categories
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Boston Fern | 27.75 | 10       |
      | Spider Fern | 12.25 | 8        |
    And a second sub-category under the test main category has these plants:
      | Name        | Price | Quantity |
      | Areca Palm  | 45.00 | 6        |
      | Kentia Palm | 60.00 | 19       |
    When the Admin lists the plants of the test main category
    Then the response status is 200
    And the response field "success" is true
    And the response message is "Plants retrieved successfully"
    And the returned plants are exactly these test plants, sorted by name:
      | Areca Palm  |
      | Boston Fern |
      | Kentia Palm |
      | Spider Fern |

  @TC-PLANT-API-15
  Scenario: A Client token cannot add a plant and 403 is returned
    Given the plant test sub-category exists
    When the Client sends POST "/api/admin/plants" with the plant body:
      """
      {"name": "Cactus Plant {uid}", "categoryId": {testSub}, "price": 9.00, "quantity": 5}
      """
    Then the response status is 403
    And the response field "success" is false
    And the response message is "You do not have permission to access this resource"
    And no plant named "Cactus Plant {uid}" exists
