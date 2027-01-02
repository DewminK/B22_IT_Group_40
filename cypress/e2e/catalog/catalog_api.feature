@m6 @api @224024F
Feature: Public Plant Catalog and Plant Details API
  GET /api/client/public/plants and GET /api/client/public/plants/{id} need no token.
  Test cases TC-CTLG-API-01 to TC-CTLG-API-09 (224024F), SRS 7.3 and 7.4.
  In the first version of the test sheet these IDs were TC-CAT-API-01 to 09.
  {uid} is a new unique text in every scenario. It is added to the plant names, so a search for it
  returns only the plants of that scenario.

  Background:
    Given the application is running

  @TC-CTLG-API-01
  Scenario: The catalog returns the first 12 plants in name order
    Given the 13 catalog plants of the test sheet exist
    When a GET request is sent to "/api/client/public/plants" without an Authorization header
    And a GET request is sent to "/api/client/public/plants?search={uid}" without an Authorization header
    Then the "GET /api/client/public/plants" response status is 200
    And the "GET /api/client/public/plants" response field "data.page" is 1
    And the "GET /api/client/public/plants" response field "data.size" is 12
    And the "GET /api/client/public/plants" catalog response lists at most 12 plants in name order
    And the response status is 200
    And the response field "success" is true
    And the response message is "Plants retrieved successfully"
    And the response field "data.totalElements" is 13
    And the response field "data.totalPages" is 2
    And the catalog response lists exactly these plants in this order:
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
    And every plant in the catalog response has an id, name, category, category path, price and stock status

  @TC-CTLG-API-02
  Scenario: The search matches part of the name in any letter case
    Given the 13 catalog plants of the test sheet exist
    When a GET request is sent to "/api/client/public/plants?search=FERN%20{UID}" without an Authorization header
    Then the response status is 200
    And the catalog response lists exactly these plants in this order:
      | Lady Fern  |
      | Sword Fern |

  @TC-CTLG-API-03
  Scenario: Filtering by a main category returns the plants of all its sub-categories
    Given the 13 catalog plants of the test sheet exist
    When a Guest requests the catalog plants of the main category "Indoor"
    Then the response status is 200
    And the response message is "Plants retrieved successfully"
    And the catalog response lists exactly these plants in this order:
      | Echeveria Rose  |
      | Lady Fern       |
      | Sword Fern      |
      | Zebra Haworthia |
    And the catalog response shows these category paths:
      | Name            | Category path       |
      | Echeveria Rose  | Indoor > Succulents |
      | Lady Fern       | Indoor > Ferns      |
      | Sword Fern      | Indoor > Ferns      |
      | Zebra Haworthia | Indoor > Succulents |

  @TC-CTLG-API-04
  Scenario: The catalog is sorted from the highest to the lowest price
    Given the 13 catalog plants of the test sheet exist
    When a GET request is sent to "/api/client/public/plants?search={uid}&sortBy=price&sortDir=desc&size=100" without an Authorization header
    Then the response status is 200
    And the prices in the catalog response go from highest to lowest
    And the catalog response lists exactly these plants in this order:
      | Royal Palm      |
      | Kentia Palm     |
      | Sentry Palm     |
      | Sago Palm       |
      | Fan Palm        |
      | Date Palm       |
      | Bottle Palm     |
      | Bamboo Palm     |
      | Parlor Palm     |
      | Echeveria Rose  |
      | Lady Fern       |
      | Sword Fern      |
      | Zebra Haworthia |

  @TC-CTLG-API-05
  Scenario: Sorting by quantity is rejected
    When a GET request is sent to "/api/client/public/plants?sortBy=quantity" without an Authorization header
    Then the response status is 400
    And the response field "success" is false
    And the response message is "Invalid sortBy value. Allowed: name, price"
    And the response has no data

  @TC-CTLG-API-06
  Scenario: Plants with quantity 1 to 4 are LOW_STOCK and show the exact quantity
    Given these catalog plants exist:
      | Name            | Category            | Price | Quantity |
      | Lady Fern       | Indoor > Ferns      | 15.00 | 4        |
      | Zebra Haworthia | Indoor > Succulents | 8.00  | 3        |
    When a GET request is sent to "/api/client/public/plants?search={uid}&size=100" without an Authorization header
    Then the response status is 200
    And the catalog response shows this stock information:
      | Name            | Status    | Label       | Can buy | Available quantity |
      | Lady Fern       | LOW_STOCK | Only 4 left | true    | 4                  |
      | Zebra Haworthia | LOW_STOCK | Only 3 left | true    | 3                  |

  @TC-CTLG-API-07
  Scenario: The quantity is hidden for plants with quantity 0 or with 5 and more
    Given these catalog plants exist:
      | Name           | Category            | Price | Quantity |
      | Echeveria Rose | Indoor > Succulents | 20.00 | 0        |
      | Fan Palm       | Outdoor > Palms     | 45.99 | 5        |
      | Sword Fern     | Indoor > Ferns      | 12.50 | 8        |
    When a GET request is sent to "/api/client/public/plants?search={uid}&size=100" without an Authorization header
    Then the response status is 200
    And the catalog response shows this stock information:
      | Name           | Status       | Label        | Can buy | Available quantity |
      | Echeveria Rose | OUT_OF_STOCK | Out of Stock | false   | hidden             |
      | Fan Palm       | IN_STOCK     | In Stock     | true    | hidden             |
      | Sword Fern     | IN_STOCK     | In Stock     | true    | hidden             |

  @TC-CTLG-API-08
  Scenario: The plant details return the category as "Parent Category > Sub-category"
    Given these catalog plants exist:
      | Name       | Category       | Price | Quantity |
      | Sword Fern | Indoor > Ferns | 12.50 | 10       |
    When a Guest requests the plant details of "Sword Fern"
    Then the response status is 200
    And the response field "success" is true
    And the response message is "Plant retrieved successfully"
    And the plant details response is for "Sword Fern" with the category path "Indoor > Ferns"
    And the response field "data.price" is 12.50
    And the response field "data.stockStatus" is "IN_STOCK"
    And the plant details response does not reveal the stock quantity

  @TC-CTLG-API-09
  Scenario: The details of a plant ID that does not exist return 404
    When a GET request is sent to "/api/client/public/plants/99999999" without an Authorization header
    Then the response status is 404
    And the response field "success" is false
    And the response message is "Plant not found"
    And the response has no data
