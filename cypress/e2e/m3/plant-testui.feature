Feature: Plant UI validation

  @TC-PLANT-UI-16
  Scenario: Reject adding a plant with zero price
    Given the Admin is logged in
    When the Admin submits the Add Plant form with zero price
    Then the zero-price plant creation is rejected with a price validation error