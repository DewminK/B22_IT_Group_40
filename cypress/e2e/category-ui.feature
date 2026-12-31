Feature: Category Management UI

  @TC-CAT-UI-01
  Scenario: Verify that categories are displayed in the default ID ascending order
    Given the Admin is logged in
    When the Admin clicks "Categories" in the left navigation panel
    Then the page "/admin/categories" is displayed
    And the category table displays the columns ID, Name, Parent and Actions
    And categories are displayed in ascending order of ID
    And main categories show a dash in the Parent column