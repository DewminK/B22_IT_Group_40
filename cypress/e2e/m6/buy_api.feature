@m6 @api @224024F
Feature: Buy Plant API
  GET /api/client/plants/{id}/buy-info and POST /api/client/purchases.
  Test cases TC-BUY-API-01 to TC-BUY-API-06 (224024F), SRS 7.5.
  Every scenario creates its own plants, so the stock is always the one in the test sheet.

  Background:
    Given the application is running

  @TC-BUY-API-01
  Scenario: The purchase details show the plant name, unit price and exact stock
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    When the Client requests the purchase details of "Sword Fern" as "purchase details"
    Then the "purchase details" response status is 200
    And the "purchase details" response field "success" is true
    And the "purchase details" response message is "Purchase details retrieved successfully"
    And the "purchase details" response is for the plant "Sword Fern"
    And the "purchase details" response field "data.unitPrice" is 12.50
    And the "purchase details" response field "data.availableStock" is 10
    And the "purchase details" response field "data.outOfStock" is false

  @TC-BUY-API-02
  Scenario: The purchase details need a token
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    When the purchase details of "Sword Fern" are requested without a token
    Then the response status is 401
    And the response field "success" is false
    And the response message is "Authentication required"
    And the response has no data

  # Fails on purpose: a Client purchase does not reduce the stock. The stock is checked last, so the report
  # shows that everything else is correct.
  @TC-BUY-API-03 @known-bug @BUG-BUY-API-001
  Scenario: A purchase returns 201, appears in the Admin sales and reduces the stock
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    When the Client sends a purchase of 2 "Sword Fern" as "purchase"
    And the Client requests the purchase details of "Sword Fern" as "stock after the purchase"
    Then the "purchase" response status is 201
    And the "purchase" response field "success" is true
    And the "purchase" response message is "Purchase completed successfully."
    And the "purchase" response is for the plant "Sword Fern"
    And the "purchase" response field "data.quantity" is 2
    And the "purchase" response field "data.unitPrice" is 12.50
    And the "purchase" response field "data.totalPrice" is 25.00
    And the "purchase" response field "data.purchaseDate" is a UTC timestamp ending in Z
    And the Admin sales list shows one Client sale of "Sword Fern" with quantity 2 and total price 25.00
    And the "stock after the purchase" response field "data.availableStock" is 8

  @TC-BUY-API-04
  Scenario: A quantity above the stock is rejected and the stock does not change
    Given these catalog plants exist:
      | Name            | Category            | Price | Quantity |
      | Zebra Haworthia | Indoor > Succulents | 8.00  | 3        |
    When the Client sends a purchase of 5 "Zebra Haworthia" as "purchase"
    And the Client requests the purchase details of "Zebra Haworthia" as "stock after the request"
    Then the "purchase" response status is 400
    And the "purchase" response field "success" is false
    And the "purchase" response message is "Validation failed"
    And the "purchase" response error for "quantity" is "Only 3 items available in stock"
    And the "stock after the request" response field "data.availableStock" is 3
    And no purchase of "Zebra Haworthia" was created

  @TC-BUY-API-05
  Scenario: A plant with no stock cannot be bought
    Given these catalog plants exist:
      | Name           | Category            | Price | Quantity |
      | Echeveria Rose | Indoor > Succulents | 20.00 | 0        |
    When the Client sends a purchase of 1 "Echeveria Rose" as "purchase"
    And the Client requests the purchase details of "Echeveria Rose" as "stock after the request"
    Then the "purchase" response status is 409
    And the "purchase" response field "success" is false
    And the "purchase" response message is "This plant is out of stock"
    And the "stock after the request" response field "data.availableStock" is 0
    And the "stock after the request" response field "data.outOfStock" is true
    And no purchase of "Echeveria Rose" was created

  @TC-BUY-API-06
  Scenario: An Admin token cannot buy a plant
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 8        |
    When a purchase of 1 "Sword Fern" is sent with the Admin token as "purchase"
    And the Client requests the purchase details of "Sword Fern" as "stock after the request"
    Then the "purchase" response status is 403
    And the "purchase" response field "success" is false
    And the "purchase" response message is "You do not have permission to access this resource"
    And the "stock after the request" response field "data.availableStock" is 8
    And no purchase of "Sword Fern" was created
