@m5 @api
Feature: Admin Sales Management API
  GET /api/admin/sales, POST /api/admin/sales and DELETE /api/admin/sales/{id} manage sales records.
  Test cases TC-SALES-API-01 to TC-SALES-API-12 (Member 5 - 224044P).
  Every scenario has one Given, one When and one Then; extra steps use And.
  Test plants, sales and categories are created through the API with a unique {uid} suffix and
  deleted again after each scenario so the tests can run repeatedly against any database state.

  Background:
    Given the application is running

  @TC-SALES-API-01
  Scenario: The Admin retrieves the sales list with default paging and sorting, including both Admin and Client sales
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    When the Admin sends a GET request to "/api/admin/sales"
    Then the response status is 200
    And the response message is "Sales retrieved successfully"
    And the sales list response has page 1 and size 10
    And the sales list response contains sale "S2" before sale "S1"
    And the sales list response records have all required sales fields and valid totals
    And sale "S1" in the sales list has customer "Admin", customerType "ADMIN" and null customerId
    And sale "S2" in the sales list has the default Client username, customerType "CLIENT" and a numeric customerId

  @TC-SALES-API-02
  Scenario: The sales list returns 401 "Authentication required" when no token is sent
    When a GET request is sent to "/api/admin/sales?customerType=ALL&soldFrom=2026-11-01&soldTo=2026-11-30&page=1&size=10&sortBy=soldDate&sortDir=desc" without an Authorization header
    Then the response status is 401
    And the response field "success" is false
    And the response message is "Authentication required"
    And the response has no data

  @TC-SALES-API-03
  Scenario: The sales list returns 403 when a Client token is used
    Given a Client token is obtained from the Client login API
    When the Client sends a GET request to "/api/admin/sales?customerType=ALL&soldFrom=2026-11-01&soldTo=2026-11-30&page=1&size=10&sortBy=soldDate&sortDir=desc"
    Then the response status is 403
    And the response field "success" is false
    And the response message is "You do not have permission to access this resource"
    And the response has no data

  @TC-SALES-API-04
  Scenario: The sales list can be searched with a partial, case-insensitive match including ADMIN
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    When the Admin searches the sales API as "search ADMIN" with query "search=ADMIN&customerType=ALL&page=1&size=100&sortBy=soldDate&sortDir=desc"
    And the Admin searches the sales API as "search admin" with query "search=admin&customerType=ALL&page=1&size=100&sortBy=soldDate&sortDir=desc"
    And the Admin searches the sales API as "search cact" with query "search=cact&customerType=ALL&page=1&size=100&sortBy=soldDate&sortDir=desc"
    Then the "search ADMIN" response status is 200
    And the "search ADMIN" sales list contains sale "S1" and does not contain sale "S2"
    And the "search admin" response status is 200
    And the "search admin" sales list matches the "search ADMIN" sales list
    And the "search cact" response status is 200
    And the "search cact" sales list contains sale "S2" and sale "S1"

  @TC-SALES-API-05
  Scenario: The sales list can be filtered by customer type ADMIN, CLIENT and ALL
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    When the Admin searches the sales API as "type ADMIN" with query "customerType=ADMIN&page=1&size=100&sortBy=soldDate&sortDir=desc"
    And the Admin searches the sales API as "type CLIENT" with query "customerType=CLIENT&page=1&size=100&sortBy=soldDate&sortDir=desc"
    And the Admin searches the sales API as "type ALL" with query "customerType=ALL&page=1&size=100&sortBy=soldDate&sortDir=desc"
    Then the "type ADMIN" response status is 200
    And every record in the "type ADMIN" sales list has customerType "ADMIN" and contains sale "S1"
    And the "type CLIENT" response status is 200
    And every record in the "type CLIENT" sales list has customerType "CLIENT" and contains sale "S2"
    And the "type ALL" response status is 200
    And the "type ALL" sales list contains sale "S2" and sale "S1"

  @TC-SALES-API-06
  Scenario: The sales list rejects a soldFrom date that is after soldTo
    Given an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/admin/sales?soldFrom=2026-11-20&soldTo=2026-11-19"
    Then the response status is 400
    And the response field "success" is false
    And the response message is "soldFrom must be on or before soldTo"
    And the response has no data

  @TC-SALES-API-07
  Scenario: The Admin can create a sale, recorded with customer Admin, and the plant stock is reduced
    Given an Admin token is obtained from the Admin login API
    And these test plants exist in a sub-category:
      | Name         | Price | Quantity |
      | Aloe Vera SM | 12.50 | 20       |
    When the Admin records a sale of 4 "Aloe Vera SM"
    And the Admin retrieves the plant "Aloe Vera SM"
    Then the "sale of Aloe Vera SM" response status is 201
    And the "sale of Aloe Vera SM" response message is "Sale completed successfully"
    And the "sale of Aloe Vera SM" response field "data.plantName" is "Aloe Vera SM {uid}"
    And the "sale of Aloe Vera SM" response field "data.quantity" is 4
    And the "sale of Aloe Vera SM" response field "data.unitPrice" is 12.50
    And the "sale of Aloe Vera SM" response field "data.totalPrice" is 50.00
    And the "sale of Aloe Vera SM" response field "data.customer" is "Admin"
    And the "sale of Aloe Vera SM" response field "data.customerType" is "ADMIN"
    And the "sale of Aloe Vera SM" response field "data.soldDate" is a UTC timestamp ending in Z
    And the "plant Aloe Vera SM" response status is 200
    And the "plant Aloe Vera SM" response field "data.quantity" is 16

  @TC-SALES-API-08
  Scenario: The Admin cannot sell more items than available stock and the stock does not change
    Given an Admin token is obtained from the Admin login API
    And these test plants exist in a sub-category:
      | Name          | Price | Quantity |
      | Jade Plant SM | 8.00  | 3        |
    When the Admin records a sale of 4 "Jade Plant SM"
    And the Admin retrieves the plant "Jade Plant SM"
    Then the "sale of Jade Plant SM" response status is 400
    And the "sale of Jade Plant SM" response message is "Validation failed"
    And the "sale of Jade Plant SM" response error for "quantity" is "Only 3 items available in stock"
    And the "plant Jade Plant SM" response status is 200
    And the "plant Jade Plant SM" response field "data.quantity" is 3

  @TC-SALES-API-09
  Scenario: The Admin cannot sell a plant with zero stock
    Given an Admin token is obtained from the Admin login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Fern Boston SM | 7.50  | 0        |
    When the Admin records a sale of 1 "Fern Boston SM"
    And the Admin retrieves the plant "Fern Boston SM"
    Then the "sale of Fern Boston SM" response status is 409
    And the "sale of Fern Boston SM" response field "success" is false
    And the "sale of Fern Boston SM" response message is "This plant is out of stock"
    And the "plant Fern Boston SM" response status is 200
    And the "plant Fern Boston SM" response field "data.quantity" is 0

  @TC-SALES-API-10
  Scenario: The sales API enforces quantity greater than 0 when quantity is 0
    Given an Admin token is obtained from the Admin login API
    And these test plants exist in a sub-category:
      | Name         | Price | Quantity |
      | Aloe Vera SM | 12.50 | 20       |
    When the Admin records a sale of 0 "Aloe Vera SM"
    Then the "sale of Aloe Vera SM" response status is 400
    And the "sale of Aloe Vera SM" response message is "Validation failed"
    And the "sale of Aloe Vera SM" response error for "quantity" is "Quantity must be greater than 0"

  @TC-SALES-API-11
  Scenario: Deleting a sale returns 200, restores stock, and deleting it again returns 404
    Given an Admin token is obtained from the Admin login API
    And these test plants exist in a sub-category:
      | Name         | Price | Quantity |
      | Aloe Vera SM | 12.50 | 20       |
    And the Admin has created sale "S3" of 4 "Aloe Vera SM"
    When the Admin deletes named sale "S3" as "first delete"
    And the Admin retrieves the plant "Aloe Vera SM"
    And the Admin searches the sales API as "after delete" with query "page=1&size=100&sortBy=soldDate&sortDir=desc"
    And the Admin deletes named sale "S3" as "second delete"
    Then the "first delete" response status is 200
    And the "first delete" response field "success" is true
    And the "first delete" response message is "Sale deleted successfully"
    And the "first delete" response has no data
    And the "plant Aloe Vera SM" response status is 200
    And the "plant Aloe Vera SM" response field "data.quantity" is 20
    And the "after delete" response status is 200
    And the "after delete" sales list does not contain sale "S3"
    And the "second delete" response status is 404
    And the "second delete" response field "success" is false
    And the "second delete" response message is "Sale not found"

  @TC-SALES-API-12
  Scenario: The sales list filters by Sri Lanka calendar days with both dates included, including leap days
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    When the Admin filters the sales API for today in Sri Lanka time as "today SL"
    And the Admin filters the sales API for yesterday in Sri Lanka time as "yesterday SL"
    And the Admin searches the sales API as "leap day SL" with query "soldFrom=2024-02-29&soldTo=2024-02-29"
    Then the "today SL" response status is 200
    And the "today SL" sales list contains sale "S2" and sale "S1" with UTC soldDate timestamps
    And the "yesterday SL" response status is 200
    And the "yesterday SL" sales list does not contain sale "S1" or sale "S2"
    And the "leap day SL" response status is 200
