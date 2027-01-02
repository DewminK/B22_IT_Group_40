@m4 @ui
Feature: Admin Plants pages and the Client Plant Catalog
  The Admin lists, searches, adds, changes and deletes plants, and the Client catalog shows the prices.
  Test cases TC-PLANT-UI-01 to TC-PLANT-UI-15 (Member 4, 224092J).
  Every scenario has one Given, one When and one Then; extra steps use And.
  Each scenario creates its own main category "M{uid}", sub-category "S{uid}" and plants named
  "<name> {uid}" through the API, and searches for {uid} so that only its own plants are listed.
  The test data is deleted again after each scenario.

  # Every scenario starts with the Admin logged in.
  Background:
    Given the Admin is logged in

  @TC-PLANT-UI-01
  Scenario: The plant list shows the name, category, price with two decimals and quantity of each plant
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Kentia Palm | 60.00 | 19       |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    Then the plant list has these columns in this order:
      | Name | Category | Price | Quantity | Actions |
    And the row of "Kentia Palm" shows the test sub-category with its main category below it
    And the row of "Kentia Palm" shows the price "60.00" and the quantity "19"
    And the row of "Kentia Palm" has the Edit and Delete actions

  # Known bug BUG-PLANT-UI-001: the Low badge is also shown for a quantity of 5.
  @TC-PLANT-UI-02 @known-bug @BUG-PLANT-UI-001
  Scenario: The Low badge is shown for quantities below 5 and not for a quantity of 5
    Given these plants exist for the plant tests:
      | Name            | Price | Quantity |
      | Maidenhair Fern | 18.00 | 4        |
      | Areca Palm      | 45.00 | 0        |
      | Spider Plant    | 12.25 | 5        |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    Then the Low badge is shown for "Maidenhair Fern"
    And the Low badge is shown for "Areca Palm"
    And the Low badge is not shown for "Spider Plant"

  @TC-PLANT-UI-03
  Scenario: The plant list is sorted by name in ascending order when the page is opened
    Given these plants exist for the plant tests:
      | Name         | Price | Quantity |
      | Rubber Plant | 35.50 | 12       |
      | Areca Palm   | 45.00 | 6        |
      | Golden Bonsai | 99.00 | 7        |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    Then an upward arrow is shown on the "Name" column header
    And the plants are listed in this order:
      | Areca Palm    |
      | Golden Bonsai |
      | Rubber Plant  |

  @TC-PLANT-UI-04
  Scenario: Searching by part of a plant name in lower case lists the matching plants
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Areca Palm  | 45.00 | 6        |
      | Kentia Palm | 60.00 | 19       |
      | Boston Fern | 27.75 | 10       |
    And the Admin opens the Plants page
    When the Admin searches the plants for "palm {uid}"
    Then the plant list shows only these plants:
      | Areca Palm  |
      | Kentia Palm |

  @TC-PLANT-UI-05
  Scenario: "No plants found" is displayed when no plant matches the search
    Given the Admin opens the Plants page
    When the Admin searches the plants for "orchid {uid}"
    Then the plant list has no plant rows and shows "No plants found"

  @TC-PLANT-UI-06
  Scenario: A plant is not deleted when the Admin cancels the delete dialog
    Given these plants exist for the plant tests:
      | Name          | Price | Quantity |
      | Golden Bonsai | 99.00 | 7        |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    And the Admin clicks Delete on the plant "Golden Bonsai"
    And the Admin clicks "Cancel" in the delete dialog
    Then the delete dialog asked 'Are you sure you want to delete the plant "Golden Bonsai {uid}"?'
    And the delete dialog had the buttons "Cancel" and "Delete"
    And the delete dialog is closed and no page message is displayed
    And the plant "Golden Bonsai" is still listed
    And the plant "Golden Bonsai" still exists in the system

  @TC-PLANT-UI-07
  Scenario: The Admin can delete a plant that has no sales after confirming the dialog
    Given these plants exist for the plant tests:
      | Name            | Price | Quantity |
      | Fiddle Leaf Fig | 14.00 | 6        |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    And the Admin clicks Delete on the plant "Fiddle Leaf Fig"
    And the Admin clicks "Delete" in the delete dialog
    Then the page message "Plant deleted successfully" is displayed
    And the plant "Fiddle Leaf Fig" is no longer listed
    And the plant "Fiddle Leaf Fig" no longer exists in the system

  @TC-PLANT-UI-08
  Scenario: A plant that has sales cannot be deleted and an error is displayed
    Given these plants exist for the plant tests:
      | Name        | Price | Quantity |
      | Kentia Palm | 60.00 | 19       |
    And the plant "Kentia Palm" has a sale of 1
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    And the Admin clicks Delete on the plant "Kentia Palm"
    And the Admin clicks "Delete" in the delete dialog
    Then the page message "Plant cannot be deleted because it has sales records." is displayed
    And the plant "Kentia Palm" is still listed
    And the plant "Kentia Palm" still exists in the system

  # Known bug BUG-PLANT-UI-002: the fields turn red but no message is shown below them.
  @TC-PLANT-UI-09 @known-bug @BUG-PLANT-UI-002
  Scenario: The required-field messages are displayed below each field when the empty form is saved
    Given the plant test sub-category exists
    And the Admin opens the Add Plant page
    When the Admin clicks Save on the plant form
    Then the Admin stays on the Add Plant page
    And the Add Plant form shows these messages in red below the fields:
      | Plant Name | Plant name is required |
      | Category   | Category is required   |
      | Price      | Price is required      |
      | Quantity   | Quantity is required   |

  @TC-PLANT-UI-10
  Scenario: The Category dropdown lists only sub-categories, grouped under their main category
    Given the plant test sub-category exists
    And the Admin opens the Add Plant page
    When the Admin opens the Category dropdown
    Then the Category dropdown starts with "Select a category"
    And the test sub-category is listed under the test main category in the Category dropdown
    And the test main category cannot be selected in the Category dropdown

  @TC-PLANT-UI-11
  Scenario: The Admin can add a plant with valid details and returns to the plant list with a success message
    Given the plant test sub-category exists
    And the Admin opens the Add Plant page
    When the Admin fills the plant form with:
      | Plant Name | Snake Plant {uid} |
      | Category   | S{uid}            |
      | Price      | 42.5              |
      | Quantity   | 7                 |
    And the Admin saves the new plant "Snake Plant {uid}"
    And the Admin searches the plants for "{uid}"
    Then the page "/admin/plants" is displayed
    And the message "Plant created successfully" was displayed after saving
    And the row of "new plant" shows the test sub-category with its main category below it
    And the row of "new plant" shows the price "42.50" and the quantity "7"

  # Known bug BUG-PLANT-UI-002: the Quantity field turns red but no message is shown below it.
  @TC-PLANT-UI-12 @known-bug @BUG-PLANT-UI-002
  Scenario: "Quantity cannot be negative" is displayed when a negative quantity is entered
    Given the plant test sub-category exists
    And the Admin opens the Add Plant page
    When the Admin fills the plant form with:
      | Plant Name | Calathea {uid} |
      | Category   | S{uid}         |
      | Price      | 22.00          |
      | Quantity   | -3             |
    And the Admin clicks Save on the plant form
    Then the Admin stays on the Add Plant page
    And the Add Plant form shows these messages in red below the fields:
      | Quantity | Quantity cannot be negative |
    And no plant named "Calathea {uid}" exists

  @TC-PLANT-UI-13
  Scenario: The Admin can change the price of a plant and "Plant updated successfully" is displayed
    Given these plants exist for the plant tests:
      | Name         | Price | Quantity |
      | Spider Plant | 10.50 | 5        |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    And the Admin clicks Edit on the plant "Spider Plant"
    And the Admin changes the price to "12.25" and clicks Save
    And the Admin searches the plants for "{uid}"
    Then the Edit page had these values filled in:
      | Plant Name | Spider Plant {uid} |
      | Category   | S{uid}             |
      | Price      | 10.50              |
      | Quantity   | 5                  |
    And the message "Plant updated successfully" was displayed after saving
    And the row of "Spider Plant" shows the price "12.25" and the quantity "5"

  @TC-PLANT-UI-14
  Scenario Outline: "Plant not found" and a "Back to Plants" button are displayed for an unknown plant ID
    When the Admin opens the Edit page with the plant ID "<id>"
    Then "Plant not found" and a "Back to Plants" button are displayed instead of the plant form

    Examples:
      | id     |
      | 999999 |
      | abc    |

  @TC-PLANT-UI-15
  Scenario: A price changed by the Admin is shown in the Client Plant Catalog
    Given these plants exist for the plant tests:
      | Name         | Price | Quantity |
      | Rubber Plant | 35.50 | 12       |
    And the Admin opens the Plants page
    When the Admin searches the plants for "{uid}"
    And the Admin clicks Edit on the plant "Rubber Plant"
    And the Admin changes the price to "39.99" and clicks Save
    And a Guest looks up the plant "Rubber Plant" in the Plant Catalog
    Then the Plant Catalog shows the price "39.99" for "Rubber Plant"
