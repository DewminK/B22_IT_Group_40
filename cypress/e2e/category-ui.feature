Feature: Category Management UI

  @TC-CAT-UI-01
  Scenario: Verify that categories are displayed in the default ID ascending order
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the category table displays the columns ID, Name, Parent and Actions
    And categories are displayed in ascending order of ID
    And main categories show a dash in the Parent column

  @TC-CAT-UI-02
  Scenario: Verify that category search supports partial and case-insensitive matching
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "ind"
    And the category results include "Indoor"
    And the Admin searches categories for "IND"
    And the category results include "Indoor"

  @TC-CAT-UI-03
  Scenario: Verify that the specified empty-result message is displayed when no category matches
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "xyz"
    And no category records are displayed
    And the empty-result message "No category found" is displayed
    And the category list summary is empty

  @TC-CAT-UI-04
  Scenario: Verify that the parent-category filter lists main categories and applies immediately
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Parent category filter lists All and main categories only
    And the Admin selects "Indoor" in the "Parent category" filter
    And the "Parent category" filter shows "Indoor"
    And all displayed categories have parent "Indoor"

  @TC-CAT-UI-05
  Scenario: Verify that categories can be sorted by ID, Name and Parent category
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed

    And categories are sorted by "ID" in "ascending" order with ID tie-breaking
    And an upward arrow is shown on the "ID" column header
    And the Admin clicks the "ID" column header
    And categories are sorted by "ID" in "descending" order with ID tie-breaking
    And a downward arrow is shown on the "ID" column header
    And the Admin clicks the "ID" column header
    And categories are sorted by "ID" in "ascending" order with ID tie-breaking

    And the Admin clicks the "Name" column header
    And categories are sorted by "Name" in "ascending" order with ID tie-breaking
    And an upward arrow is shown on the "Name" column header
    And the Admin clicks the "Name" column header
    And categories are sorted by "Name" in "descending" order with ID tie-breaking
    And a downward arrow is shown on the "Name" column header

    And the Admin clicks the "Parent" column header
    And categories are sorted by "Parent" in "ascending" order with ID tie-breaking
    And an upward arrow is shown on the "Parent" column header
    And the Admin clicks the "Parent" column header
    And categories are sorted by "Parent" in "descending" order with ID tie-breaking
    And a downward arrow is shown on the "Parent" column header

  @TC-CAT-UI-06
  Scenario: Verify category pagination, summary and unique records
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And category pagination controls display up to five page numbers
    And the category summary matches the current page
    And the Admin moves to the next category page
    And the next category page is active
    And the category summary matches the current page
    And the Admin moves to the previous category page
    And the first category page is active
    And the category summary matches the current page
    And category records across all pages contain no duplicates
    And the Admin searches categories for "Indoor"
    And the category pagination controls are hidden

  @state-persistence
  Scenario: Verify search and parent filter state persists after refresh
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "t"
    And the Admin selects "Indoor" in the "Parent category" filter
    And the category URL contains the search and parent filter parameters
    And the Admin refreshes the category list
    And the search and parent filter remain selected after refresh

  @sorting-persistence
  Scenario: Verify category sorting persists after refresh
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin clicks the "Name" column header
    And the Admin refreshes the category list
    And the Name column remains sorted ascending after refresh
    And categories are sorted by "Name" in "ascending" order with ID tie-breaking

  @browser-back
  Scenario: Verify browser Back restores the previous category list page
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin moves to the next category page
    And the Admin uses the browser Back button
    And the first category page is restored

  @reset-search-input
  Scenario: Verify Reset clears search, filters and sorting
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "t"
    And the Admin selects "Indoor" in the "Parent category" filter
    And the Admin clicks the "Name" column header
    And the Admin resets category filters
    And the "Parent category" filter shows "All"
    And the category URL has no query parameters
    And the first category page is active
    And categories are displayed in ascending order of ID
    And the category search field is empty

  @last-page-delete
  Scenario: Verify deleting the only category on the last page returns to the previous page
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin prepares a single-record last category page
    And only the temporary category is displayed on the last page
    And the Admin deletes the only category on the last page
    And the category list returns to the previous page after deletion

  @TC-CAT-UI-07
  Scenario: Verify the Add Category page displays the required form and navigation elements
    Given the Admin is logged in
    And the category list has its test data
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the current category count is recorded
    And the Add Category button is visible
    And the Admin opens the Add Category page
    And the Add Category page displays the required fields
    And the Category Name field is marked as mandatory
    And the Parent Category dropdown offers None and the main categories only
    And the Parent Category dropdown defaults to None
    And the Categories breadcrumb links to the category list
    And the Admin submits the Add Category form without a name
    And the required category name message is displayed
    And the Admin cancels category creation
    And the page "/admin/categories" is displayed
    And the category count remains unchanged

  @TC-CAT-UI-08
  Scenario: Verify the validation message for a category name shorter than three characters
    Given the Admin is logged in
    When the Admin opens "/admin/categories/add"
    Then the Parent Category dropdown defaults to None
    And the Admin enters the category name "AB"
    And the Admin clicks Save on the category form
    And the category name field shows the error "Category name must be between 3 and 10 characters"
    And the page "/admin/categories/add" is displayed
    And no category named "AB" exists

  @TC-CAT-UI-09
  Scenario: Verify that leading and trailing spaces are removed when creating a category
    Given the Admin is logged in
    When the Admin opens "/admin/categories/add"
    Then the Parent Category dropdown defaults to None
    And the Admin enters the category name "  G{uid}  "
    And the Admin clicks Save on the category form
    And the page "/admin/categories" is displayed
    And the success message "Category created successfully" is displayed
    And the category "G{uid}" is listed as a main category without extra spaces

  @TC-CAT-UI-10
  Scenario: Verify that a category can be edited and is not offered as its own parent
    Given the Admin is logged in
    And a disposable main category with a sub-category exists
    When the Admin clicks "Categories" in the left navigation panel
    Then the Admin opens the Edit page of the category "S{uid}"
    And the Edit Category form shows the name "S{uid}" and the parent "M{uid}"
    And the category "S{uid}" is not offered as a parent
    And the Admin enters the category name "H{uid}"
    And the Admin clicks Save on the category form
    And the page "/admin/categories" is displayed
    And the success message "Category updated successfully" is displayed
    And the category "H{uid}" is listed with parent "M{uid}"
    And the Admin opens the Edit page of the category "M{uid}"
    And the category "M{uid}" is not offered as a parent

  @TC-CAT-UI-11
  Scenario: Verify that the parent category dropdown displays only main categories
    Given the Admin is logged in
    And a disposable main category with a sub-category exists
    When the Admin opens "/admin/categories/add"
    Then the Parent Category dropdown offers None and the main categories only
    And the category "S{uid}" is not offered as a parent

  @TC-CAT-UI-12
  Scenario: Verify the delete confirmation dialog and its Cancel button
    Given the Admin is logged in
    And a disposable main category with a sub-category exists
    When the Admin clicks "Categories" in the left navigation panel
    Then the Admin opens the delete confirmation for "S{uid}"
    And the confirmation dialog asks to delete the category "S{uid}"
    And the Admin cancels the deletion
    And the category "S{uid}" is still listed and no delete request was sent

  @TC-CAT-UI-13
  Scenario: Verify that categories with sub-categories or plants cannot be deleted
    Given the Admin is logged in
    And a disposable main category with a sub-category exists
    When the Admin clicks "Categories" in the left navigation panel
    Then deleting the category "M{uid}" is refused with "Category cannot be deleted because it has 1 sub-category."
    And the category "M{uid}" gets another sub-category "T{uid}"
    And deleting the category "M{uid}" is refused with "Category cannot be deleted because it has 2 sub-categories."
    And the test sub-category gets the plant "P"
    And deleting the category "S{uid}" is refused with "Category cannot be deleted because it has 1 plant."
    And the test sub-category gets the plant "Q"
    And deleting the category "S{uid}" is refused with "Category cannot be deleted because it has 2 plants."
