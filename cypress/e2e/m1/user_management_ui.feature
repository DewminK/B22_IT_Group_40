@m1 @ui @224242V
Feature: Admin Users page
  The Admin lists, searches, filters and sorts the Client accounts on /admin/users and activates or deactivates them.
  Test cases TC-USR-UI-01 to TC-USR-UI-12 (Member 6, 224242V).
  Every scenario has one Given, one When and one Then; extra steps use And.
  {uid} is replaced with a new unique text in every scenario. Each scenario creates the Client accounts it needs
  (john_{uid} instead of john_01), so the tests can run again and again, and a row is found by searching for it.
  The one exception is TC-USR-UI-12.

  Background:
    Given the Admin is logged in

  @TC-USR-UI-01
  Scenario: The Users page shows the menu item, the six columns and at most 10 Client accounts
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin opens the Users page
    Then only "Users" is highlighted in the left navigation panel
    And the user list shows these columns in this order:
      | Username        |
      | Full Name       |
      | Email           |
      | Registered Date |
      | Status          |
      | Action          |
    And at most 10 users are shown on the page
    And only Client accounts are listed

  @TC-USR-UI-02
  Scenario: The Admin account is not listed on any page and searching for "admin" does not find it
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin opens the Users page
    And the Admin reads the usernames on every page as "before the search"
    And the Admin enters "admin" in the Search field
    And the Admin clicks the Search button
    Then the usernames noted as "before the search" do not include the Admin account "{adminUsername}"
    And the list shows "No users found" unless a Client account contains "admin"

  @TC-USR-UI-03
  Scenario: An Active user has a green badge and an Inactive user has a grey badge
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin opens the Users page
    And the Admin searches the list for "{uid}"
    Then the user "john_{uid}" shows a green "Active" badge
    And the user "bob_{uid}" shows a grey "Inactive" badge

  @TC-USR-UI-04
  Scenario: Searching for part of a username shows only the users that contain it
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin opens the Users page
    And the Admin enters "john" in the Search field
    And the Admin clicks the Search button
    Then only users whose username or email contains "john" are displayed

  @TC-USR-UI-05
  Scenario: A search with no match shows "No users found"
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin opens the Users page
    And the Admin enters "zzzzNoSuch" in the Search field
    And the Admin clicks the Search button
    Then the message "No users found" is displayed in the user list

  @TC-USR-UI-06
  Scenario: Filtering by Active shows only Active users on every page
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin opens the Users page
    And the Admin selects "Active" in the "Status" filter
    Then the "Status" filter shows "Active"
    And every user on every page shows the "Active" badge

  @TC-USR-UI-07
  Scenario: Clicking the Username header sorts A to Z and clicking it again sorts Z to A
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin opens the Users page
    And the Admin clicks the "Username" column header
    And the Admin notes the usernames on the page as "after one click"
    And the Admin clicks the "Username" column header
    And the Admin notes the usernames on the page as "after two clicks"
    Then the usernames noted as "after one click" are in ascending alphabetical order
    And the usernames noted as "after two clicks" are in descending alphabetical order

  @TC-USR-UI-08
  Scenario: Deactivate asks "Are you sure you want to deactivate {username}?"
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin opens the Users page
    And the Admin searches the list for "john_{uid}"
    And the Admin clicks Deactivate on the row of the user "john_{uid}"
    Then a confirmation prompt is displayed
    And the confirmation prompt shows "Are you sure you want to deactivate john_{uid}?"

  @TC-USR-UI-09
  Scenario: Confirming Deactivate shows the success message, a grey Inactive badge and the Activate action
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin opens the Users page
    And the Admin searches the list for "john_{uid}"
    And the Admin clicks Deactivate on the row of the user "john_{uid}"
    And the Admin confirms the prompt
    Then the Users page shows the message "User deactivated successfully."
    And the user "john_{uid}" shows a grey "Inactive" badge
    And the action of the user "john_{uid}" is "Activate"

  @TC-USR-UI-10 @known-bug
  Scenario: Cancelling Deactivate keeps the user Active, sends nothing and shows no message
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin opens the Users page
    And the Admin searches the list for "john_{uid}"
    And the Admin clicks Deactivate on the row of the user "john_{uid}"
    And the Admin cancels the prompt
    Then the confirmation prompt is closed
    And the user "john_{uid}" shows a green "Active" badge
    And the action of the user "john_{uid}" is "Deactivate"
    And no message is displayed on the Users page
    And no deactivate request was sent to the server

  @TC-USR-UI-11
  Scenario: Activate needs no confirmation and shows the success message, a green Active badge and the Deactivate action
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Inactive |
    When the Admin opens the Users page
    And the Admin searches the list for "john_{uid}"
    And the Admin clicks Activate on the row of the user "john_{uid}"
    Then the Users page shows the message "User activated successfully."
    And no confirmation prompt is displayed
    And the user "john_{uid}" shows a green "Active" badge
    And the action of the user "john_{uid}" is "Deactivate"

  # The Client App and the Admin App keep separate sessions in the same browser, so one test can use both.
  # The Client who is logged in is the saved Client account from cypress.env.json, as in the test sheet. An account
  # registered through the API cannot log in (BUG-REG-API-001), so a new account cannot be used here. The After hook
  # puts the saved Client account back to Active.
  @TC-USR-UI-12
  Scenario: A Client who is logged in is logged out after the Admin deactivates the account
    Given the Client "{clientUsername}" is logged in on the Client App
    And the Admin deactivates the Client "{clientUsername}" on the Users page
    When the Client opens My Purchases in the Client App
    Then the Client is redirected to "/client/login"
    And the login page shows the message "Your account is inactive. Please contact support."
    And the Client is logged out of the Client App
