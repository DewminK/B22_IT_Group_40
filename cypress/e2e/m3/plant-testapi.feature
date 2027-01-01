Feature: Plant API validation

  @TC-PLANT-API-16
  Scenario: Reject plant creation with zero price
    Given an Admin token is obtained from the Admin login API
    When the Admin attempts to create a plant with zero price
    Then the zero-price plant creation is rejected with a price validation error