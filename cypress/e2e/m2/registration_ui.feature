@m2 @ui
Feature: Client registration page
  A Guest creates a Client account on /client/register.
  Test cases TC-REG-UI-01 to TC-REG-UI-13 (Member 2).
  Every scenario has one Given, one When and one Then; extra steps use And.
  {uid} is replaced with a new unique text in every scenario, so the tests can run again and again.
  Where the manual test uses the DevTools Network tab, the test watches the registration request
  with cy.intercept instead.

  # Every scenario starts as a Guest on the Registration page.
  Background:
    Given a Guest opens the Registration page

  @TC-REG-UI-01
  Scenario: The page shows the logo, the title, the five mandatory fields with hints and the login link, and masks both passwords
    When the Guest enters "Plant1234" in the "Password" field
    And the Guest enters "Plant1234" in the "Confirm Password" field
    Then the browser tab title is "Register | QA Training App"
    And the logo, "QA Training App" and the title "Create an account" are displayed
    And these fields are displayed in this order, each marked with "*":
      | Full Name        |
      | Email            |
      | Username         |
      | Password         |
      | Confirm Password |
    And the hint "4 to 20 characters: letters, numbers and underscores." is displayed below the "Username" field
    And the hint "8 to 20 characters, with an uppercase letter, a lowercase letter and a number." is displayed below the "Password" field
    And the "Password" field masks the characters
    And the "Confirm Password" field masks the characters
    And the Register button and the "Already have an account? Log in" link are displayed

  @TC-REG-UI-02
  Scenario: Submitting the empty form shows the required-field message below each field
    When the Guest leaves all the registration fields empty
    And the Guest clicks the Register button
    Then the Guest stays on the Registration page
    And no registration request is sent
    And these messages are displayed in red below the fields:
      | Full Name        | Full name is required        |
      | Email            | Email is required            |
      | Username         | Username is required         |
      | Password         | Password is required         |
      | Confirm Password | Please confirm your password |

  # Same scenario, different input: one invalid field shows its exact message, and nothing is sent.
  Scenario Outline: An invalid <Field> value shows "<Message>" below the field
    When the Guest fills the registration form with:
      | Full Name        | <Full Name> |
      | Email            | <Email>     |
      | Username         | <Username>  |
      | Password         | Plant1234   |
      | Confirm Password | Plant1234   |
    And the Guest clicks the Register button
    Then the message "<Message>" is displayed in red below the "<Field>" field
    And the Guest stays on the Registration page
    And no registration request is sent
    And the "Password" field masks the characters
    And the "Confirm Password" field masks the characters

    @TC-REG-UI-03
    Examples: A Full Name with 1 character
      | Full Name | Email                 | Username    | Field     | Message                                       |
      | N         | nimal.{uid}@gmail.com | nimal_{uid} | Full Name | Full name must be between 2 and 50 characters |

    @TC-REG-UI-04
    Examples: An Email with a 1-letter top-level domain
      | Full Name    | Email               | Username    | Field | Message                            |
      | Nimal Perera | nimal.{uid}@gmail.c | nimal_{uid} | Email | Please enter a valid email address |

    # {email:101}: p + uid padded with a's to 40 characters @ 30 b's . 25 c's .com
    @TC-REG-UI-05
    Examples: An Email of 101 characters
      | Full Name    | Email       | Username    | Field | Message                              |
      | Nimal Perera | {email:101} | nimal_{uid} | Email | Email must not exceed 100 characters |

    @TC-REG-UI-06
    Examples: A Username with 3 characters
      | Full Name    | Email                 | Username | Field    | Message                                       |
      | Nimal Perera | nimal.{uid}@gmail.com | abc      | Username | Username must be between 4 and 20 characters |

    @TC-REG-UI-07
    Examples: A Username with a hyphen
      | Full Name    | Email                 | Username    | Field    | Message                                                    |
      | Nimal Perera | nimal.{uid}@gmail.com | nimal-{uid} | Username | Username can only contain letters, numbers and underscores |

  @TC-REG-UI-08
  Scenario: The Username of an existing account shows "Username is already taken"
    Given a Client account with the username "user" exists
    When the Guest fills the registration form with:
      | Full Name        | Kasun Silva           |
      | Email            | kasun.{uid}@gmail.com |
      | Username         | user                  |
      | Password         | Plant1234             |
      | Confirm Password | Plant1234             |
    And the Guest clicks the Register button
    Then the message "Username is already taken" is displayed in red below the "Username" field
    And the registration request is rejected with status 409
    And the Guest stays on the Registration page
    And no account with the email "kasun.{uid}@gmail.com" exists

  @TC-REG-UI-09
  Scenario: An existing email entered in a different letter case shows "Email is already registered"
    Given an account is registered with the username "nimal_{uid}" and the email "nimal.{uid}@gmail.com"
    When the Guest fills the registration form with:
      | Full Name        | Nimal Perera          |
      | Email            | NIMAL.{UID}@GMAIL.COM |
      | Username         | nimal2_{uid}          |
      | Password         | Plant1234             |
      | Confirm Password | Plant1234             |
    And the Guest clicks the Register button
    Then the message "Email is already registered" is displayed in red below the "Email" field
    And the registration request is rejected with status 409
    And the Guest stays on the Registration page
    And no account with the username "nimal2_{uid}" exists

  @TC-REG-UI-10
  Scenario: Valid details register the Guest, who goes to the Client login page with the success message and is not logged in
    When the Guest fills the registration form with:
      | Full Name        | Nimal Perera          |
      | Email            | nimal.{uid}@gmail.com |
      | Username         | nimal_{uid}           |
      | Password         | Plant1234             |
      | Confirm Password | Plant1234             |
    And the Guest clicks the Register button
    Then the Client login page is displayed with the logo, the title "Login", the "Continue as Guest" link and the "Don't have an account? Register" link
    And the message "Registration successful. Please log in." is displayed at the top of the login card
    And the message can be closed with its × button
    And the header shows the Login and Register links
    And the User list shows the account "nimal_{uid}" as an Active Client

  @TC-REG-UI-11
  Scenario: A Password and a Confirm Password made only of spaces are treated as empty
    # {spaces:8}: 8 space characters (Gherkin trims the spaces in a table cell)
    When the Guest fills the registration form with:
      | Full Name        | Nimal Perera          |
      | Email            | nimal.{uid}@gmail.com |
      | Username         | nimal_{uid}           |
      | Password         | {spaces:8}            |
      | Confirm Password | {spaces:8}            |
    And the Guest clicks the Register button
    Then these messages are displayed in red below the fields:
      | Password         | Password is required         |
      | Confirm Password | Please confirm your password |
    And no registration request is sent
    And no account with the username "nimal_{uid}" exists

  @TC-REG-UI-12
  Scenario: The return page is kept from Login to Register and back, and the new Client reaches the Buy Plant page
    Given a plant with stock above 0 exists
    And the Guest opens the Plant Catalog
    When the Guest clicks Buy on that plant
    And the Guest clicks the "Don't have an account? Register" link
    And the Guest fills the registration form with:
      | Full Name        | Nimal Perera          |
      | Email            | nimal.{uid}@gmail.com |
      | Username         | nimal_{uid}           |
      | Password         | Plant1234             |
      | Confirm Password | Plant1234             |
    And the Guest clicks the Register button
    And the Client logs in with the username "nimal_{uid}" and the password "Plant1234"
    Then the Client login page opened after clicking Buy had returnTo set to the Buy Plant page of that plant
    And the Registration page opened from the "Don't have an account? Register" link had the same returnTo value
    And the "Already have an account? Log in" link on that Registration page had the same returnTo value
    And the Client login page shown after registering had the same returnTo value and the message "Registration successful. Please log in."
    And the Buy Plant page of that plant is displayed

  @TC-REG-UI-13
  Scenario: The Register button is disabled while the request is sent, so a double click creates only one account
    # The manual test uses "Slow 3G" in DevTools; here the registration response is held back for 2 seconds.
    Given the registration API responds slowly
    When the Guest fills the registration form with:
      | Full Name        | Nimal Perera          |
      | Email            | nimal.{uid}@gmail.com |
      | Username         | nimal_{uid}           |
      | Password         | Plant1234             |
      | Confirm Password | Plant1234             |
    And the Guest double-clicks the Register button
    Then the Register button is disabled until the response arrives
    And the Client login page is displayed with "Registration successful. Please log in."
    And the text "Username is already taken" is not shown
    And only 1 request was sent to the registration API
    And the User list shows the account "nimal_{uid}" as an Active Client
