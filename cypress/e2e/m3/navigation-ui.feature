Feature: Client App Common Navigation

  @TC-NAV-UI-01
  Scenario: Verify Guest navigation links and the Plant Catalog redirect
    Given the application is running
    When the user opens "/client/plants"
    Then the Client header shows the Login and Register links
    And the "Plants" link is highlighted in the Client header
    And the user clicks "Login" in the Client header
    And the page "/client/login" is displayed
    And the Client header shows the Login and Register links
    And the user clicks "QA Training App" in the Client header
    And the page "/client/plants" is displayed
    And the user clicks "Register" in the Client header
    And the page "/client/register" is displayed
    And the Client header shows the Login and Register links
    And the user clicks "Plants" in the Client header
    And the page "/client/plants" is displayed
    And the user opens "/client"
    And the page "/client/plants" is displayed

  @TC-NAV-UI-02
  Scenario: Verify logged-in Client navigation, My Purchases and Logout
    Given the application is running
    When the Client logs in through the Client login page
    Then the page "/client/plants" is displayed
    And the Client header shows the username, My Purchases and Logout
    And the user clicks "My Purchases" in the Client header
    And the page "/client/purchases" is displayed
    And the "My Purchases" link is highlighted in the Client header
    And the user clicks "Logout" in the Client header
    And the page "/client/plants" is displayed
    And the success message "You have been logged out successfully" is displayed
    And the Client header shows the Login and Register links
