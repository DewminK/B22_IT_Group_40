Feature: Plant API validation

  # Known bug: the API accepts a price of 0 and creates the plant.
  @TC-PLANT-API-16 @known-bug
  Scenario: Reject plant creation with zero price
    Given an Admin token is obtained from the Admin login API
    And the plant test sub-category exists
    When the Admin attempts to create a plant with zero price
    Then the zero-price plant creation is rejected with a price validation error