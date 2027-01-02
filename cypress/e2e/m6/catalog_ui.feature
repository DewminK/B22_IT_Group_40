@m6 @ui @224024F
Feature: Client Plant Catalog and Plant Details pages
  A Guest or Client browses, searches, filters and sorts plants on /client/plants and opens their details.
  Test cases TC-CTLG-UI-01 to TC-CTLG-UI-10 (224024F), SRS 7.3 and 7.4.
  In the first version of the test sheet these IDs were TC-CAT-UI-01 to 10.
  {uid} is a new unique text in every scenario. It is added to the plant names, so a search for it
  shows only the plants of that scenario.

  @TC-CTLG-UI-01
  Scenario: The catalog shows 12 plants per page in name order with all the details
    Given the 13 catalog plants of the test sheet exist
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    And the plants shown are noted as "page 1"
    And the catalog summary line is noted as "summary of page 1"
    And the next page of the catalog is opened
    And the plants shown are noted as "page 2"
    Then the plants noted as "page 1" are in this order:
      | Bamboo Palm    |
      | Bottle Palm    |
      | Date Palm      |
      | Echeveria Rose |
      | Fan Palm       |
      | Kentia Palm    |
      | Lady Fern      |
      | Parlor Palm    |
      | Royal Palm     |
      | Sago Palm      |
      | Sentry Palm    |
      | Sword Fern     |
    And the catalog summary line noted as "summary of page 1" is "Showing 1–12 of 13 plants"
    And every card noted as "page 1" shows a category, a price with 2 decimals, a stock badge and a Buy button
    And the cards noted as "page 1" show these details:
      | Name       | Category        | Price |
      | Sword Fern | Indoor > Ferns  | 12.50 |
      | Fan Palm   | Outdoor > Palms | 45.99 |
    And the plants noted as "page 2" are in this order:
      | Zebra Haworthia |

  @TC-CTLG-UI-02
  Scenario: The search matches part of the name in any letter case
    Given the 13 catalog plants of the test sheet exist
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "fErN {uid}"
    Then only these plants are shown in the catalog, in this order:
      | Lady Fern  |
      | Sword Fern |

  @TC-CTLG-UI-03
  Scenario: A search with no match shows "No plants found"
    Given a Guest is on the Plant Catalog page
    When the catalog is searched for "cactus {uid}"
    Then the catalog shows the message "No plants found" and no plants

  @TC-CTLG-UI-04
  Scenario: The category filter lists main categories with their sub-categories and filters by both
    Given the 13 catalog plants of the test sheet exist
    And a Guest is on the Plant Catalog page
    When the options of the catalog category filter are noted
    And the main category "Indoor" is chosen in the catalog filter
    And the plants shown are noted as "Indoor plants"
    And the sub-category "Succulents" is chosen in the catalog filter
    And the plants shown are noted as "Succulents"
    Then the category filter lists the test categories in this order:
      | All Indoor  |
      | Ferns       |
      | Succulents  |
      | All Outdoor |
      | Palms       |
    And the plants noted as "Indoor plants" are in this order:
      | Echeveria Rose  |
      | Lady Fern       |
      | Sword Fern      |
      | Zebra Haworthia |
    And the plants noted as "Succulents" are in this order:
      | Echeveria Rose  |
      | Zebra Haworthia |

  @TC-CTLG-UI-05
  Scenario: The catalog can be sorted by price in both directions
    Given the 13 catalog plants of the test sheet exist
    And the Client is logged in
    And the Client is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    And the catalog is sorted by "Price (high to low)"
    And the plants shown are noted as "high to low"
    And the catalog is sorted by "Price (low to high)"
    And the plants shown are noted as "low to high"
    Then the first plant noted as "high to low" is "Royal Palm" with the price "70.00"
    And the prices noted as "high to low" go from highest to lowest
    And the first plant noted as "low to high" is "Zebra Haworthia" with the price "8.00"
    And the prices noted as "low to high" go from lowest to highest

  # Fails on purpose: the card shows a green "In Stock" badge and an enabled Buy button.
  @TC-CTLG-UI-06 @known-bug @BUG-CTLG-UI-001
  Scenario: A plant with quantity 0 has a red "Out of Stock" badge and a disabled Buy button
    Given these catalog plants exist:
      | Name           | Category            | Price | Quantity |
      | Echeveria Rose | Indoor > Succulents | 20.00 | 0        |
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    And the Guest clicks the disabled Buy button of "Echeveria Rose"
    Then the card of "Echeveria Rose" has the red badge "Out of Stock"
    And the Buy button of "Echeveria Rose" is disabled
    And the page "/client/plants" is displayed

  @TC-CTLG-UI-07
  Scenario: Plants with quantity 1 to 4 have an orange "Only X left" badge
    Given these catalog plants exist:
      | Name            | Category            | Price | Quantity |
      | Lady Fern       | Indoor > Ferns      | 15.00 | 4        |
      | Zebra Haworthia | Indoor > Succulents | 8.00  | 3        |
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    Then the card of "Lady Fern" has the orange badge "Only 4 left"
    And the Buy button of "Lady Fern" is enabled
    And the card of "Zebra Haworthia" has the orange badge "Only 3 left"
    And the Buy button of "Zebra Haworthia" is enabled

  @TC-CTLG-UI-08
  Scenario: Plants with quantity 5 and more have a green "In Stock" badge without the quantity
    Given these catalog plants exist:
      | Name       | Category        | Price | Quantity |
      | Fan Palm   | Outdoor > Palms | 45.99 | 5        |
      | Sword Fern | Indoor > Ferns  | 12.50 | 10       |
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    Then the card of "Fan Palm" has the green badge "In Stock"
    And the Buy button of "Fan Palm" is enabled
    And the card of "Sword Fern" has the green badge "In Stock"

  @TC-CTLG-UI-09
  Scenario: A plant name opens the Plant Details page and Back to Catalog returns to the catalog
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    And a Guest is on the Plant Catalog page
    When the catalog is searched for "{uid}"
    And the Guest clicks the plant name "Sword Fern"
    And the Guest clicks Back to Catalog
    Then the Plant Details page showed "Sword Fern", "Indoor > Ferns", the price "12.50", a green "In Stock" badge and a Buy button
    And the page "/client/plants" is displayed

  @TC-CTLG-UI-10
  Scenario: A plant ID that does not exist shows "Plant not found"
    When the Guest opens the Plant Details page of the plant ID 99999999
    Then the Plant Details page shows "Plant not found" without plant details or a Buy button
