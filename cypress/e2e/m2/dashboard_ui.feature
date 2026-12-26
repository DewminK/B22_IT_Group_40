@m2 @ui
Feature: Admin Dashboard page
  The Dashboard cards show summary counts that match the Admin list pages.
  Test cases TC-DASH-UI-01 to TC-DASH-UI-08 (Member 2).
  Every scenario has one Given, one When and one Then; extra steps use And.
  When steps that open or change a page note what they see; Then steps check those notes and the
  page that is open at the end. The counting steps read every page of a list with the Next button.
  Test plants, sales and categories are created through the API and deleted again after each scenario.

  # Every scenario starts with the Admin logged in.
  Background:
    Given the Admin is logged in

  @TC-DASH-UI-01
  Scenario: The Categories card shows the same main and sub-category counts as the Category list
    Given at least one main category and one sub-category exist
    And the Admin opens the Dashboard
    When the Admin reads the "Categories" card values:
      | Main categories |
      | Sub-categories  |
    And the Admin clicks the "View categories" link in the "Categories" card
    And the Admin clicks the "Parent" column header
    And the Admin counts the main categories (Parent "—") and the sub-categories on all pages
    Then the "Categories" card showed a number for:
      | Main categories |
      | Sub-categories  |
    And the page "/admin/categories" is displayed
    And only "Categories" is highlighted in the left navigation panel
    And an upward arrow is shown on the "Parent" column header
    And the main categories are listed first
    And the list counts of "main categories" and "sub-categories" add up to the list count of "categories"
    And the Dashboard "Main categories" value equals the list count of "main categories"
    And the Dashboard "Sub-categories" value equals the list count of "sub-categories"

  # Known bug BUG-PLANT-API-002: page 2 of the plant list skips its first plant, so one plant is
  # never shown and the plants counted on all pages are one fewer than the total.
  @TC-DASH-UI-02 @known-bug @BUG-PLANT-API-002
  Scenario: The Plants card counts quantities below 5 (including 0) as Low stock, and not a quantity of 5
    Given these plants exist in a test sub-category:
      | Name   | Price | Quantity |
      | Fern A | 10.00 | 0        |
      | Fern B | 10.00 | 1        |
      | Fern C | 10.00 | 2        |
      | Fern D | 10.00 | 3        |
      | Fern E | 10.00 | 4        |
      | Fern F | 10.00 | 5        |
    And the Admin opens the Dashboard
    When the Admin reads the "Plants" card values:
      | Total plants |
      | Low stock    |
    And the Admin clicks the "View plants" link in the "Plants" card
    And the Admin clicks the "Quantity" column header
    And the Admin counts the plants with a quantity below 5 on all pages
    Then the "Plants" card showed a number for:
      | Total plants |
      | Low stock    |
    And the page "/admin/plants" is displayed
    And only "Plants" is highlighted in the left navigation panel
    And an upward arrow is shown on the "Quantity" column header
    And the plants were listed with the lowest quantity first
    And every plant in the summary line was read on the list pages
    And the test plants are counted like this:
      | Plant  | Quantity | Counted |
      | Fern A | 0        | yes     |
      | Fern B | 1        | yes     |
      | Fern C | 2        | yes     |
      | Fern D | 3        | yes     |
      | Fern E | 4        | yes     |
      | Fern F | 5        | no      |
    And the Dashboard "Total plants" value equals the list count of "plants"
    And the Dashboard "Low stock" value equals the list count of "plants below 5"

  @TC-DASH-UI-03
  Scenario: The Sales card shows the number of sales and the revenue with two decimals and thousands separators, matching the Sales list
    # The 1,250.00 sale (the optional second run) makes the revenue 1,000 or more, so the separator is checked too.
    Given these sales exist:
      | Plant   | Price   | Sold by |
      | Plant A | 25.00   | Admin   |
      | Plant B | 10.50   | Client  |
      | Plant C | 1250.00 | Admin   |
    And the Admin opens the Dashboard
    When the Admin reads the "Sales" card values:
      | Total sales   |
      | Total revenue |
    And the Admin clicks the "View sales" link in the "Sales" card
    And the Admin counts the sales and adds up their Total price values on all pages
    Then the "Sales" card showed a number for:
      | Total sales   |
      | Total revenue |
    And the "Total revenue" value had two decimal places and thousands separators
    And the page "/admin/sales" is displayed
    And only "Sales" is highlighted in the left navigation panel
    And the "Customer type" filter shows "All"
    And the list includes both Admin sales and Client purchases
    And the Dashboard "Total sales" value equals the list count of "sales"
    And the Dashboard "Total revenue" value equals the list count of "revenue"

  # Known bug BUG-DASH-UI-002: the "View users" link opens the Plants page (/admin/plants).
  @TC-DASH-UI-04 @known-bug @BUG-DASH-UI-002
  Scenario: The Client Users card shows Total, Active and Inactive counts that match the User list and leave out Admin accounts
    Given at least one Active and one Inactive Client account exist
    And the Admin opens the Dashboard
    When the Admin reads the "Client Users" card values:
      | Total    |
      | Active   |
      | Inactive |
    And the Admin clicks the "View users" link in the "Client Users" card
    And the Admin reads the usernames on all pages
    And the Admin notes the "Status" filter
    And the Admin reads the total from the summary line as "users"
    And the Admin selects "Active" in the "Status" filter
    And the Admin reads the total from the summary line as "active users"
    And the Admin selects "Inactive" in the "Status" filter
    And the Admin reads the total from the summary line as "inactive users"
    Then the "Client Users" card showed a number for:
      | Total    |
      | Active   |
      | Inactive |
    And the page "/admin/users" is displayed
    And only "Users" is highlighted in the left navigation panel
    And the "Status" filter showed "All" when the page opened
    And the account "admin" is not listed
    And the Dashboard "Total" value equals the list count of "users"
    And the Dashboard "Active" value equals the list count of "active users"
    And the Dashboard "Inactive" value equals the list count of "inactive users"
    And the list counts of "active users" and "inactive users" add up to the list count of "users"

  # Known bug BUG-DASH-UI-001: the top bar shows "QA Traning App · Admin" ("i" missing).
  # Same scenario for two pages: the layout is checked on the Dashboard and on the Category list.
  @TC-DASH-UI-05 @known-bug @BUG-DASH-UI-001
  Scenario Outline: The Admin layout shows the green top bar and the left panel, and highlights "<Menu item>"
    Given the Admin opens the Dashboard
    When the Admin clicks "<Menu item>" in the left navigation panel
    Then the page "<Path>" is displayed
    And the browser tab title is "<Tab title>"
    And the top bar is green and shows the logo, "QA Training App · Admin", the username "admin" and a Logout button
    And the left navigation panel lists these items, each with an icon:
      | Dashboard  |
      | Categories |
      | Plants     |
      | Sales      |
      | Users      |
    And only "<Menu item>" is highlighted in the left navigation panel

    Examples:
      | Menu item  | Path              | Tab title                          |
      | Dashboard  | /admin/dashboard  | Dashboard \| QA Training App Admin  |
      | Categories | /admin/categories | Categories \| QA Training App Admin |

  # Same scenario for each card: its "View ..." link opens its own list page.
  @TC-DASH-UI-06
  Scenario Outline: The "<Link>" link in the "<Card>" card opens <Path>
    Given the Admin opens the Dashboard
    When the Admin clicks the "<Link>" link in the "<Card>" card
    Then the page "<Path>" is displayed

    Examples: Links that work
      | Card       | Link            | Path              |
      | Categories | View categories | /admin/categories |
      | Plants     | View plants     | /admin/plants     |
      | Sales      | View sales      | /admin/sales      |

    # Known bug BUG-DASH-UI-002: the "View users" link opens the Plants page (/admin/plants).
    @known-bug @BUG-DASH-UI-002
    Examples: The link with a known bug
      | Card         | Link       | Path         |
      | Client Users | View users | /admin/users |

  @TC-DASH-UI-07
  Scenario: The values show "…" while the summary loads, and "–" with an error message when it can't be loaded
    # The manual test uses "Slow 3G" and "Block request URL" in DevTools;
    # here cy.intercept holds the summary response back for 2 seconds, then makes the request fail.
    Given the Dashboard summary responds slowly
    When the Admin opens the Dashboard
    And the Admin notes the Dashboard values while the summary is loading
    And the Admin notes the Dashboard values once the summary has loaded
    And the Dashboard summary request is blocked
    And the Admin reloads the Dashboard
    Then all the Dashboard values showed "…" while the summary was loading
    And all the Dashboard values showed the counts from the summary once it had loaded
    And all the Dashboard values show "–"
    And the error message "Cannot reach the server. Please try again." is displayed

  @TC-DASH-UI-08
  Scenario: The left panel becomes a ☰ menu below 992 px and the top bar shows icons only below 576 px
    Given the Admin opens the Dashboard
    When the Admin views the Dashboard at a width of 1200 px
    And the Admin views the Dashboard at a width of 800 px
    And the Admin opens the ☰ menu at a width of 800 px
    And the Admin views the Dashboard at a width of 500 px
    Then at 1200 px the left navigation panel is visible and no ☰ button is displayed
    And at 800 px the left navigation panel is hidden and a ☰ button is displayed on the left of the top bar
    And the ☰ menu opened at 800 px lists these items, each with an icon:
      | Dashboard  |
      | Categories |
      | Plants     |
      | Sales      |
      | Users      |
    And the ☰ menu opened at 800 px highlights only "Dashboard"
    And at 500 px the username and the word "Logout" are shown as icons only
