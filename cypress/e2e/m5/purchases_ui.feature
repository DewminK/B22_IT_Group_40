@m5 @ui
Feature: Client My Purchases UI
  A logged-in Client views, sorts and paginates their own purchase history on /client/purchases.
  Test cases TC-PUR-UI-01 to TC-PUR-UI-05 (Member 5 - 224044P).
  Every scenario has one Given, one When and one Then; extra steps use And.

  @TC-PUR-UI-01
  Scenario: A Guest opening My Purchases is redirected to Client login with returnTo and returned after logging in
    Given no Client is logged in
    When a Guest opens "/client/purchases"
    And the default Client logs in on the Client login page
    Then the Guest was redirected to "/client/login" with returnTo "/client/purchases"
    And the page "/client/purchases" is displayed

  @TC-PUR-UI-02
  Scenario: My Purchases shows only the Client's own purchases in Sri Lanka time with plant links and an empty state when none exist
    Given these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 20       |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "P2" of 3 "Cactus Mini SM"
    And the default Client has purchased sale "P5" of 1 "Aloe Vera SM"
    When the Admin checks the Sold date of sale "P5" on the Admin Sales page
    And the default Client opens My Purchases, inspects the columns, Sri Lanka times and clicks the first plant name
    Then My Purchases displayed the columns Plant, Quantity, Unit Price, Total Price and Purchase Date with "My Purchases" highlighted
    And the default Client saw purchases "P5" and "P2" with two-decimal prices, no edit or cancel option and no Admin sale "S1"
    And My Purchases showed only the default Client's own purchases and no other Client's purchases
    And the Purchase Date of sale "P5" on My Purchases matches the Sri Lanka Sold date on Admin Sales
    And clicking the first plant name opened the Plant Details page of "Aloe Vera SM"

  @TC-PUR-UI-03
  Scenario: My Purchases defaults to newest first, sorts by Plant, Quantity, Total Price and Purchase Date, and not Unit Price
    Given these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 20       |
      | Cactus Mini SM | 5.00  | 50       |
    And the default Client has purchased sale "P2" of 3 "Cactus Mini SM"
    And the default Client has purchased sale "P5" of 1 "Aloe Vera SM"
    And the default Client logs in via UI and opens My Purchases
    When the Client checks the default purchase order and sorts by Plant, Quantity, Total Price, Purchase Date and Unit Price
    Then the default My Purchases order listed "Aloe Vera SM {uid}" above "Cactus Mini SM {uid}"
    And My Purchases sorting worked ascending and descending for "Plant", "Quantity", "Total Price" and "Purchase Date"
    And clicking the "Unit Price" header did not change the My Purchases order

  @TC-PUR-UI-04
  Scenario: My Purchases shows 10 purchases per page with accurate summary lines across pages
    Given these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the default Client has made 11 purchases of 1 "Cactus Mini SM"
    And the default Client logs in via UI and opens My Purchases
    When the Client navigates My Purchases page 1, page 2 and back via Previous
    Then My Purchases page 1 showed 10 rows and a valid page 1 summary line
    And My Purchases page 2 showed the remaining rows and a valid page 2 summary line
    And clicking Previous returned to My Purchases page 1 with the same 10 rows

  @TC-PUR-UI-05
  Scenario: A purchase keeps the unit price from the time of purchase after the plant price is changed
    Given these test plants exist in a sub-category:
      | Name         | Price | Quantity |
      | Aloe Vera SM | 12.50 | 20       |
    And the default Client has purchased sale "P2" of 3 "Aloe Vera SM"
    And the default Client logs in via UI and opens My Purchases
    When the Client notes the prices of "Aloe Vera SM" before and after the Admin changes the price to 20.00 and checks Admin Sales
    Then before the price change My Purchases showed unit price "12.50" and total price "37.50"
    And after the price change My Purchases still showed unit price "12.50" and total price "37.50"
    And the Admin Sales list still showed total price "37.50" for sale "P2"
