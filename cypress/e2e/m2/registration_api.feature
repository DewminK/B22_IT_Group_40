@m2 @api
Feature: Client registration API
  POST /api/client/public/auth/register creates an Active Client account.
  Test cases TC-REG-API-01 to TC-REG-API-11 (Member 2).
  Every scenario has one Given, one When and one Then; extra steps use And.
  {uid} is replaced with a new unique text in every scenario, so the tests can run again and again.

  Background:
    Given the application is running

  @TC-REG-API-01
  Scenario: Registration with valid details returns 201 and creates an Active Client account
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "nimal{uid}@gmail.com",
        "username": "nimal_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the response status is 201
    And the response field "success" is true
    And the response message is "Registration successful. Please log in."
    And the response field "data.role" is "CLIENT"
    And the response field "data.status" is "ACTIVE"
    And the response field "data.registeredAt" is a UTC timestamp ending in Z
    And the User list shows the account "nimal_{uid}" as an Active Client

  @TC-REG-API-02
  Scenario: An empty JSON body returns 400 with every required-field message
    When a registration request is sent with:
      """
      {}
      """
    Then the response status is 400
    And the response message is "Validation failed"
    And the response errors are:
      | fullName        | Full name is required        |
      | email           | Email is required            |
      | username        | Username is required         |
      | password        | Password is required         |
      | confirmPassword | Please confirm your password |

  @TC-REG-API-03
  Scenario: An extra role field set to ADMIN is ignored and a Client is created
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "role{uid}@gmail.com",
        "username": "role_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234",
        "role": "ADMIN"
      }
      """
    Then the response status is 201
    And the response field "data.role" is "CLIENT"
    And the User list shows the account "role_{uid}" as an Active Client

  @TC-REG-API-04
  Scenario: An existing username in a different letter case returns 409 "Username is already taken"
    Given a Client account with the username "user" exists
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "dup{uid}@gmail.com",
        "username": "USER",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the response status is 409
    And the response error for "username" is "Username is already taken"
    And no account with the email "dup{uid}@gmail.com" exists

  @TC-REG-API-05
  Scenario: An existing email in upper case returns 409 "Email is already registered"
    Given an account is registered with the username "nimal_{uid}" and the email "nimal{uid}@gmail.com"
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "NIMAL{UID}@GMAIL.COM",
        "username": "dupe_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the response status is 409
    And the response error for "email" is "Email is already registered"
    And no account with the username "dupe_{uid}" exists

  @TC-REG-API-06
  Scenario: The Admin username stays reserved and returns 409 "Username is already taken"
    Given the Admin account "admin" exists
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "adm{uid}@gmail.com",
        "username": "admin",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the response status is 409
    And the response error for "username" is "Username is already taken"
    And no account with the email "adm{uid}@gmail.com" exists

  # Same scenario, different input: a password that breaks one rule returns 400 with that rule's message.
  Scenario Outline: A registration with an invalid <Field> returns 400 with the exact <Field> message
    When a registration request is sent with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "<Email prefix>{uid}@gmail.com",
        "username": "<Email prefix>_{uid}",
        "password": "<Password>",
        "confirmPassword": "<Confirm password>"
      }
      """
    Then the response status is 400
    And the response message is "Validation failed"
    And the response error for "<Field>" is "<Message>"
    And no account with the email "<Email prefix>{uid}@gmail.com" exists

    @TC-REG-API-07
    Examples: A password without an uppercase letter
      | Email prefix | Password  | Confirm password | Field    | Message                                                                                  |
      | pw           | plant1234 | plant1234        | password | Password must contain at least one uppercase letter, one lowercase letter and one number |

    @TC-REG-API-08
    Examples: A confirmPassword that differs from the password
      | Email prefix | Password  | Confirm password | Field           | Message                |
      | mm           | Plant1234 | Plant5678        | confirmPassword | Passwords do not match |

  @TC-REG-API-09
  Scenario: A 100-character email is accepted and a 101-character email returns 400
    # {email:100} and {email:101}: p + uid padded with a's to 40 characters @ 30 b's . 24 or 25 c's .com
    When a registration request is sent as "100 characters" with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "{email:100}",
        "username": "amal_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    And a registration request is sent as "101 characters" with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "{email:101}",
        "username": "amal2_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the "100 characters" response status is 201
    And the "101 characters" response status is 400
    And the "101 characters" response error for "email" is "Email must not exceed 100 characters"
    And no account with the username "amal2_{uid}" exists

  @TC-REG-API-10
  Scenario: Leading and trailing spaces are trimmed from fullName, email and username
    When a registration request is sent with:
      """
      {
        "fullName": "  Trim Test ",
        "email": " trim{uid}@gmail.com ",
        "username": " trim_{uid} ",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    Then the response status is 201
    And the response field "data.fullName" is "Trim Test"
    And the response field "data.email" is "trim{uid}@gmail.com"
    And the response field "data.username" is "trim_{uid}"
    And the User list shows the account "trim_{uid}" with the full name "Trim Test" and the email "trim{uid}@gmail.com"

  # Known bug BUG-REG-API-001: the login of an account registered through the API
  # returns 404 "User not found" instead of 200.
  @TC-REG-API-11 @known-bug @BUG-REG-API-001
  Scenario: A newly registered account can log in, and a wrong password is rejected with 401
    When a registration request is sent as "registration" with:
      """
      {
        "fullName": "Nimal Perera",
        "email": "login{uid}@gmail.com",
        "username": "login_{uid}",
        "password": "Plant1234",
        "confirmPassword": "Plant1234"
      }
      """
    And a login request is sent as "correct password" with:
      """
      { "username": "login_{uid}", "password": "Plant1234" }
      """
    And a login request is sent as "wrong password" with:
      """
      { "username": "login_{uid}", "password": "Wrong1234" }
      """
    Then the "registration" response status is 201
    And the "registration" response message is "Registration successful. Please log in."
    And the "correct password" response status is 200
    And the "correct password" response field "success" is true
    And the "correct password" response message is "Login successful"
    And the "correct password" response field "data.token" is present
    And the "correct password" response field "data.user.username" is "login_{uid}"
    And the "correct password" response field "data.user.role" is "CLIENT"
    And the "correct password" response field "data.user.status" is "ACTIVE"
    And the "wrong password" response status is 401
    And the "wrong password" response message is "Invalid username or password."
