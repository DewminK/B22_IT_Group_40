@m5 @api
Feature: Client My Purchases API
  GET /api/client/purchases returns the logged-in Client's own purchase history.
  Test cases TC-PUR-API-01 to TC-PUR-API-04 (Member 5 - 224044P).
  Every scenario has one Given, one When and one Then; extra steps use And.

  Background:
    Given the application is running

  @TC-PUR-API-01
  Scenario: A Client receives only their own purchases, newest first, with required fields
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 20       |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "P2" of 3 "Cactus Mini SM"
    And the default Client has purchased sale "P5" of 1 "Aloe Vera SM"
    When the default Client requests their default purchases as "client purchases"
    Then the "client purchases" response status is 200
    And the "client purchases" response message is "Purchases retrieved successfully"
    And the "client purchases" list contains sale "P5" before sale "P2" and excludes Admin sale "S1"
    And the "client purchases" records have all required purchase fields and UTC timestamps
    And every purchase in the "client purchases" list belongs only to the default Client

  @TC-PUR-API-02
  Scenario: The purchases list returns 401 "Authentication required" when no token is sent
    When a GET request is sent to "/api/client/purchases" without an Authorization header
    Then the response status is 401
    And the response field "success" is false
    And the response message is "Authentication required"
    And the response has no data

  @TC-PUR-API-03
  Scenario: The purchases list returns 403 when an Admin token is used
    Given an Admin token is obtained from the Admin login API
    When the Admin sends a GET request to "/api/client/purchases"
    Then the response status is 403
    And the response field "success" is false
    And the response message is "You do not have permission to access this resource"
    And the response has no data

  @TC-PUR-API-04
  Scenario: A purchase keeps the unit price from the time of purchase when the plant price is changed later
    Given an Admin token is obtained from the Admin login API
    And a Client token is obtained from the Client login API
    And these test plants exist in a sub-category:
      | Name         | Price | Quantity |
      | Aloe Vera SM | 12.50 | 15       |
    And the default Client has purchased sale "P5" of 1 "Aloe Vera SM"
    When the Admin updates plant "Aloe Vera SM" price to 20.00 as "price raise"
    And the default Client requests their purchases as "purchases after raise"
    And the Admin searches the sales API as "admin sales after raise" with query "search=Aloe&page=1&size=100"
    And the Admin updates plant "Aloe Vera SM" price to 12.50 as "price restore"
    Then the "price raise" response status is 200
    And the "price raise" response field "data.price" is 20.00
    And the "purchases after raise" response status is 200
    And sale "P5" in the "purchases after raise" list has unitPrice 12.50 and totalPrice 12.50
    And the "admin sales after raise" response status is 200
    And sale "P5" in the "admin sales after raise" list has unitPrice 12.50 and totalPrice 12.50
    And the "price restore" response status is 200
    And the "price restore" response field "data.price" is 12.50
