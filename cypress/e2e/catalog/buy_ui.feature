@m6 @ui @224024F
Feature: Client Buy Plant page
  A logged-in Client buys a plant on /client/plants/{id}/buy.
  Test cases TC-BUY-UI-01 to TC-BUY-UI-05 (224024F), SRS 7.5.
  The Client and Admin logins come from cypress.env.json. Every scenario creates its own plants.

  @TC-BUY-UI-01
  Scenario: A Guest who clicks Buy logs in and returns to the Buy Plant page
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    And the Guest clicks Buy on the card of "Sword Fern"
    And the Guest logs in with the saved Client account
    Then the Client login page was shown with the Buy Plant page of "Sword Fern" as the return page
    And the Buy Plant page of "Sword Fern" is displayed

  @TC-BUY-UI-02
  Scenario: The page shows the plant, recalculates the total, and Cancel returns to Plant Details
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    And the Client is logged in
    And the Client is on the Buy Plant page of "Sword Fern"
    When the Client notes the Buy Plant page details
    And the Client changes the quantity to "3" and the Total Price becomes "37.50"
    And the Client clicks Cancel on the Buy Plant page
    Then the Buy Plant page showed "Sword Fern", the unit price "12.50", the stock 10, the quantity "1" and the total "12.50"
    And the Plant Details page of "Sword Fern" is displayed
    And no purchase of "Sword Fern" was created

  # Fails on purpose: quantity 0 shows "Quantity must be at least 1". It is checked last, so the report
  # shows that everything else is correct.
  @TC-BUY-UI-03 @known-bug @BUG-BUY-UI-001
  Scenario: Invalid quantities show a message and create no purchase
    Given these catalog plants exist:
      | Name            | Category            | Price | Quantity |
      | Zebra Haworthia | Indoor > Succulents | 8.00  | 3        |
    And the Client is logged in
    And the Client is on the Buy Plant page of "Zebra Haworthia"
    When the Client submits an empty quantity, "0", "1.5" and "5" and notes each message
    And the catalog card of "Zebra Haworthia" is looked up again
    Then the message for the quantity "empty" was "Quantity is required" in red
    And the message for the quantity "1.5" was "Quantity must be a whole number" in red
    And the message for the quantity "5" was "Only 3 items available in stock" in red
    And the Client stayed on the Buy Plant page of "Zebra Haworthia"
    And no purchase of "Zebra Haworthia" was created
    And the catalog card looked up again has the orange badge "Only 3 left"
    And the message for the quantity "0" was "Quantity must be greater than 0" in red

  @TC-BUY-UI-04
  Scenario: The Buy Plant page of a plant with no stock cannot be submitted
    Given these catalog plants exist:
      | Name           | Category            | Price | Quantity |
      | Echeveria Rose | Indoor > Succulents | 20.00 | 0        |
    And the Client is logged in
    When the Client opens the Buy Plant page of "Echeveria Rose" by its URL
    Then the Buy Plant page shows "This plant is out of stock"
    And the Confirm Purchase button is disabled

  # Fails on purpose: a Client purchase does not reduce the stock, so the badge stays "Only 4 left".
  @TC-BUY-UI-05 @known-bug @BUG-BUY-API-001
  Scenario: A purchase opens My Purchases, appears in the Admin Sales and reduces the stock
    Given these catalog plants exist:
      | Name      | Category       | Price | Quantity |
      | Lady Fern | Indoor > Ferns | 15.00 | 4        |
    And the Client is logged in
    And the Client is on the Buy Plant page of "Lady Fern"
    When the Client changes the quantity to "2" and the Total Price becomes "30.00"
    And the Client buys 2 of "Lady Fern" on the Buy Plant page
    And the catalog card of "Lady Fern" is looked up again
    And the Admin looks at the newest sale on the Sales page
    Then the Client was taken to "/client/purchases" with the message "Purchase completed successfully."
    And the newest sale is 2 "Lady Fern" with the total "30.00" and the saved Client as the customer
    And the catalog card looked up again has the orange badge "Only 2 left"
