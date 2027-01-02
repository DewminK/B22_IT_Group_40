@m5 @ui
Feature: Admin Sales Management UI
  The Admin views, searches, filters, sorts, paginates, creates and deletes sales on /admin/sales and /admin/sales/new.
  Test cases TC-SALES-UI-01 to TC-SALES-UI-10 (Member 5 - 224044P).
  Every scenario has one Given, one When and one Then; extra steps use And.

  @TC-SALES-UI-01
  Scenario: The Sales list displays required columns, newest first, Sri Lanka time, two-decimal totals and Admin badge
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 20       |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    And the default Client has purchased sale "S5" of 1 "Aloe Vera SM"
    When the Admin opens the Sales page
    And the Admin reads the Sales page details
    Then the Sales table displays the columns:
      | Plant       |
      | Quantity    |
      | Total price |
      | Sold date   |
      | Customer    |
      | Actions     |
    And sale "S5" appears before sale "S2" and sale "S2" appears before sale "S1"
    And the Sold dates in the Sales table use Sri Lanka 24-hour format without a time zone label
    And sale "S1" shows a grey "Admin" badge and sale "S2" shows the default Client username
    And the Total price values in the Sales table have two decimals and no currency symbol
    And the Sales summary line, the "Sell Plant" button and a Delete button on each row are displayed

  @TC-SALES-UI-02
  Scenario: The Sales list can be searched by plant name or username, filtered by customer type and cleared with Reset
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 20       |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the default Client has purchased sale "S2" of 3 "Cactus Mini SM"
    And the default Client has purchased sale "S5" of 1 "Aloe Vera SM"
    And the Admin opens the Sales page
    When the Admin notes the Sales search placeholder
    And the Admin searches Sales for "Cactus Mini SM {uid}" using the Search button and notes the rows as "plant search"
    And the Admin searches Sales for "ADMIN" using Enter and notes the rows as "admin search"
    And the Admin searches Sales for "zzzxyz_{uid}" using the Search button and notes the empty state as "empty search"
    And the Admin clicks Reset on the Sales page and notes the state as "after first reset"
    And the Admin selects "Admin" in the "Customer type" filter and notes the rows as "admin filter"
    And the Admin selects "Client" in the "Customer type" filter and notes the rows as "client filter"
    And the Admin searches Sales for "cact" using the Search button and then clicks Reset and notes the state as "after final reset"
    Then the Sales search placeholder was "Plant name or username"
    And the "plant search" Sales rows contain only "Cactus Mini SM {uid}" sales including "S2" and "S1"
    And the "admin search" Sales rows contain only Admin sales including "S1"
    And the "empty search" Sales state showed "No sales found" with an empty summary line
    And the "after first reset" Sales filter was "All"
    And the "admin filter" Sales rows contain only Admin sales including "S1"
    And the "client filter" Sales rows contain only Client sales including "S2" and "S5"
    And the "after final reset" Sales search box is empty and the filter is "All"

  @TC-SALES-UI-03
  Scenario: The Sold date filter uses Sri Lanka calendar days and rejects a From date after the To date
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 50       |
    And the Admin has created sale "S1" of 2 "Cactus Mini SM"
    And the Admin opens the Sales page
    When the Admin filters Sales by today in Sri Lanka time as "today filter"
    And the Admin filters Sales by a future date "2099-01-01" to "2099-01-01" as "empty date filter"
    And the Admin filters Sales by today in Sri Lanka time as "before invalid range"
    And the Admin filters Sales by an invalid date range where From is after To as "invalid range"
    And the Admin filters Sales by leap day "2024-02-29" to "2024-02-29" as "leap day filter"
    Then the "today filter" Sales rows include sale "S1"
    And the "empty date filter" Sales state showed "No sales found"
    And the "invalid range" Sales validation message is "\"Sold to\" must be on or after \"Sold from\""
    And the "invalid range" Sales rows still match the "before invalid range" Sales rows
    And the "leap day filter" Sales state showed no server error

  @TC-SALES-UI-04
  Scenario: The Sales list can be sorted by Plant, Quantity, Total price and Sold date, not Customer, and is paginated 10 per page
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 30       |
      | Cactus Mini SM | 5.00  | 50       |
    And 12 test sales exist across "Aloe Vera SM" and "Cactus Mini SM"
    And the Admin opens the Sales page
    When the Admin notes the Sales pagination on page 1
    And the Admin sorts Sales ascending and descending by "Plant"
    And the Admin sorts Sales ascending and descending by "Quantity"
    And the Admin sorts Sales ascending and descending by "Total price"
    And the Admin sorts Sales ascending and descending by "Sold date"
    And the Admin clicks the non-sortable "Customer" Sales column header
    And the Admin navigates to Sales page 2, then Previous, then visits "/admin/sales?page=99"
    Then the Sales page 1 showed 10 rows and pagination buttons
    And Sales sorting worked ascending and descending for "Plant", "Quantity", "Total price" and "Sold date"
    And clicking the "Customer" header did not change the Sales order
    And Sales page 2 had page=2 in the URL with no rows repeated from page 1
    And clicking Previous returned to Sales page 1 with the same 10 rows
    And visiting "/admin/sales?page=99" displayed the last Sales page

  @TC-SALES-UI-05
  Scenario: The Sell Plant page lists only plants with stock above 0 and Cancel returns without creating a sale
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Aloe Vera SM   | 12.50 | 14       |
      | Cactus Mini SM | 5.00  | 84       |
      | Jade Plant SM  | 8.00  | 3        |
      | Fern Boston SM | 7.50  | 0        |
    And the Admin opens the Sales page
    When the Admin clicks the "Sell Plant" button
    And the Admin inspects the Sell Plant page and its Plant dropdown options
    And the Admin selects "Aloe Vera SM" and enters quantity "1" on the Sell Plant page
    And the Admin clicks Cancel on the Sell Plant page
    And the Admin checks the stock of "Aloe Vera SM" on "/admin/plants"
    Then the Sell Plant page had URL "/admin/sales/new", a Sales breadcrumb link and an empty Quantity field
    And the Plant dropdown started with "Select a plant" and listed in-stock test plants with their stock counts and omitted "Fern Boston SM"
    And clicking Cancel returned to "/admin/sales" with no new sale created
    And the stock of "Aloe Vera SM" on "/admin/plants" is still 14

  @TC-SALES-UI-06
  Scenario: Selling a plant with a valid quantity shows the summary line, completes the sale and reduces stock
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 84       |
    And the Admin opens the Sell Plant page
    When the Admin selects "Cactus Mini SM" and enters quantity "2" on the Sell Plant page
    And the Admin notes the Sell Plant summary line
    And the Admin submits the Sell Plant form
    And the Admin notes the success message and first row of the Sales list
    And the Admin checks the stock of "Cactus Mini SM" on "/admin/plants"
    Then the Sell Plant summary line was "Unit price 5.00 × 2 = Total 10.00"
    And the Sales list showed the success message "Sale completed successfully"
    And the newest Sales row showed "Cactus Mini SM {uid}", quantity 2, total "10.00" and a grey "Admin" badge
    And the stock of "Cactus Mini SM" on "/admin/plants" is 82

  @TC-SALES-UI-07
  Scenario: The Sell Plant page shows red validation messages for invalid input and creates no sale
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name          | Price | Quantity |
      | Jade Plant SM | 8.00  | 3        |
    And the Admin opens the Sell Plant page
    When the Admin submits the Sell Plant form with invalid inputs for "Jade Plant SM" and notes each error
    And the Admin checks the stock of "Jade Plant SM" on "/admin/plants"
    Then the empty Sell Plant submission showed "Plant is required" and "Quantity is required" in red
    And submitting quantity 0 showed "Quantity must be greater than 0" in red
    And submitting quantity 4 showed "Only 3 items available in stock" in red
    And submitting quantity 2.5 showed "Quantity must be a whole number" in red
    And the stock of "Jade Plant SM" on "/admin/plants" is still 3

  @TC-SALES-UI-08
  Scenario: A stale Sell Plant form rejects a sold-out or deleted plant and reloads the plant list
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name          | Price | Quantity |
      | Jade Plant SM | 8.00  | 3        |
      | Temp Plant SM | 6.00  | 5        |
    And the Admin opens the Sell Plant page
    When the Admin prepares to sell 1 "Jade Plant SM", sells all 3 via API, and submits the stale form
    And the Admin reloads the Sell Plant page, prepares to sell 1 "Temp Plant SM", deletes it via API, and submits the stale form
    Then the sold-out stale submission showed "This plant is out of stock", stayed on "/admin/sales/new" and removed "Jade Plant SM" from the dropdown
    And the deleted-plant stale submission showed "Plant not found", stayed on "/admin/sales/new" and removed "Temp Plant SM" from the dropdown

  @TC-SALES-UI-09
  Scenario: Deleting a sale shows confirmation details, restores stock and removes the purchase from My Purchases
    Given the Admin is logged in
    And these test plants exist in a sub-category:
      | Name           | Price | Quantity |
      | Cactus Mini SM | 5.00  | 82       |
    And the default Client has purchased sale "Sale D" of 1 "Cactus Mini SM"
    And the Admin opens the Sales page
    When the Admin clicks Delete on sale "Sale D", inspects the dialog and cancels
    And the Admin clicks Delete on sale "Sale D" again and confirms
    And the Admin checks the stock of "Cactus Mini SM" on "/admin/plants"
    And the default Client opens My Purchases to check whether sale "Sale D" is listed
    Then the delete confirmation dialog showed the sale details for "Cactus Mini SM {uid}" with Cancel and Delete buttons
    And cancelling Delete kept sale "Sale D" in the Sales list
    And confirming Delete showed "Sale deleted successfully" and removed sale "Sale D"
    And the stock of "Cactus Mini SM" on "/admin/plants" increased by 1 after deletion
    And sale "Sale D" is not listed on My Purchases

  @TC-SALES-UI-10
  Scenario: An unauthenticated visitor is redirected to the Admin login page when opening Sales pages
    Given no Admin is logged in
    When a visitor opens "/admin/sales" and then "/admin/sales/new"
    Then both Sales page visits were redirected to "/admin/login" with no sales shown
