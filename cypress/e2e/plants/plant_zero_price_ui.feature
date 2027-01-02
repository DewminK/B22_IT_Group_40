Feature: Plant UI validation

  # Known bug: a plant with a price of 0 is saved.
  @TC-PLANT-UI-16 @known-bug
  Scenario: Reject adding a plant with zero price
    Given the Admin is logged in
    And the plant test sub-category exists
    And the Admin opens the Add Plant page
    When the Admin submits the Add Plant form with zero price
    Then the zero-price plant creation is rejected with a price validation error