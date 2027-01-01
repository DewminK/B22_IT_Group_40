@m2 @api @DewminK
Feature: Admin Dashboard summary API
  GET /api/admin/dashboard/summary returns the counts shown on the Admin Dashboard.
  Test cases TC-DASH-API-01 to TC-DASH-API-06.
  The database already holds data, so the tests compare the summary with the list APIs, or check how
  much it changes, instead of expecting fixed numbers. Test plants, sales and categories are created
  through the API and deleted again after each scenario.

  Background:
    Given the application is running

  @TC-DASH-API-01
  Scenario: The summary returns 200 with category and Client user counts that match the list APIs
    Given an Admin token is obtained from the Admin login API
    And at least one main category and one sub-category exist
    And at least one Active and one Inactive Client account exist
    When the Admin requests the Dashboard summary
    Then the response status is 200 
    And the response message is "Dashboard summary retrieved successfully"
    And the summary categories match the list from GET /api/admin/categories
    And the summary users match the lists from GET /api/admin/users with the status All, Active and Inactive
    And the admin account is not counted in the summary users

  @TC-DASH-API-02
  Scenario: Low stock counts plants with quantity 0 to 4 and not a plant with quantity 5
    Given an Admin token is obtained from the Admin login API
    And the Dashboard summary values are noted
    And these plants exist in a test sub-category:
      | Name   | Price | Quantity |
      | Fern A | 10.00 | 0        |
      | Fern B | 10.00 | 4        |
      | Fern C | 10.00 | 4        |
      | Fern E | 10.00 | 5        |
      | Palm D | 10.00 | 11       |
    When the Admin requests the Dashboard summary
    Then the response status is 200
    And the summary value "plants.total" equals the noted value plus 5
    And the summary value "plants.lowStock" equals the noted value plus 3
    And the summary plant counts match the list from GET /api/admin/plants

  @TC-DASH-API-03
  Scenario: The sales count and revenue include both an Admin sale and a Client purchase
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these plants exist in a test sub-category:
      | Name    | Price | Quantity |
      | Plant A | 25.00 | 10       |
      | Plant B | 10.50 | 10       |
    And the Dashboard summary values are noted
    When the Admin sells 1 of "Plant A"
    And the Client buys 1 of "Plant B"
    And the Admin requests the Dashboard summary
    Then the "sale of Plant A" response status is 201
    And the "sale of Plant A" response field "data.customer" is "Admin"
    And the "sale of Plant A" response field "data.totalPrice" is 25.00
    And the "purchase of Plant B" response status is 201
    And the "purchase of Plant B" response field "data.totalPrice" is 10.50
    And the "Dashboard summary" response status is 200
    And the summary value "sales.total" equals the noted value plus 2
    And the summary value "sales.revenue" equals the noted value plus 35.50
    And the summary sales match the list from GET /api/admin/sales on all pages

  @TC-DASH-API-04
  Scenario: The summary returns 401 "Authentication required" when no token is sent
    When a GET request is sent to "/api/admin/dashboard/summary" without an Authorization header
    Then the response status is 401
    And the response field "success" is false
    And the response message is "Authentication required"

  @TC-DASH-API-05
  Scenario: The summary returns 403 when a Client token is used
    Given a Client token is obtained from the Client login API
    When the Client sends a GET request to "/api/admin/dashboard/summary"
    Then the response status is 403
    And the response message is "You do not have permission to access this resource"

  @TC-DASH-API-06
  Scenario: Deleting a sale lowers the sales count and revenue and restores the stock, so Low stock goes down
    Given an Admin token is obtained from the Admin login API
    And these plants exist in a test sub-category:
      | Name    | Price | Quantity |
      | Plant S | 8.00  | 5        |
    When the Admin sells 1 of "Plant S"
    And the Dashboard summary values are noted
    And the Admin deletes the sale of "Plant S"
    And the Admin requests the Dashboard summary
    And the Admin gets the plant "Plant S"
    Then the "sale of Plant S" response status is 201
    And the "sale of Plant S" response field "data.totalPrice" is 8.00
    And the "deletion of the sale of Plant S" response status is 200
    And the "deletion of the sale of Plant S" response message is "Sale deleted successfully"
    And the "Dashboard summary" response status is 200
    And the summary value "sales.total" equals the noted value minus 1
    And the summary value "sales.revenue" equals the noted value minus 8.00
    And the summary value "plants.lowStock" equals the noted value minus 1
    And the "plant Plant S" response status is 200
    And the "plant Plant S" response field "data.quantity" is 5
