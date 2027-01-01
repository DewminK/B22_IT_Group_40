Feature: Category Management UI

  @TC-CAT-UI-01
  Scenario: Verify that categories are displayed in the default ID ascending order
    Given the Admin is logged in
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the category table displays the columns ID, Name, Parent and Actions
    And categories are displayed in ascending order of ID
    And main categories show a dash in the Parent column

  @TC-CAT-UI-02
  Scenario: Verify that category search supports partial and case-insensitive matching
    Given the Admin is logged in
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "ind"
    And the category results include "Indoor"
    And the Admin searches categories for "IND"
    And the category results include "Indoor"

  @TC-CAT-UI-03
  Scenario: Verify that the specified empty-result message is displayed when no category matches
    Given the Admin is logged in
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Admin searches categories for "xyz"
    And no category records are displayed
    And the empty-result message "No category found" is displayed
    And the category list summary is empty

  @TC-CAT-UI-04
  Scenario: Verify that the parent-category filter lists main categories and applies immediately
    Given the Admin is logged in
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the Parent category filter lists All and main categories only
    And the Admin selects "Indoor" in the "Parent category" filter
    And the "Parent category" filter shows "Indoor"
    And all displayed categories have parent "Indoor"

    @TC-CAT-UI-05
  Scenario: Verify that categories can be sorted by ID, Name and Parent category
    Given the Admin is logged in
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