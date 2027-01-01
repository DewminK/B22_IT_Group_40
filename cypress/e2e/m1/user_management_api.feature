@m1 @api @224242V
Feature: Admin User Management API
  GET /api/admin/users lists the Client accounts, and PATCH /api/admin/users/{id}/activate or /deactivate changes a status.
  Test cases TC-USR-API-01 to TC-USR-API-12 (Member 6, 224242V). The sheet has no TC-USR-API-05.
  Every scenario has one Given, one When and one Then; extra steps use And.
  {uid} is replaced with a new unique text in every scenario. Each scenario creates the Client accounts it
  changes (john_{uid} instead of john_01), so the tests can run again and again. The one exception is TC-USR-API-12.

  Background:
    Given the application is running
    And an Admin token is obtained from the Admin login API

  @TC-USR-API-01
  Scenario: The default list returns 200 with at most 10 Client users, newest first, without a password field
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | Mary_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin sends a GET request to "/api/admin/users"
    Then the response status is 200
    And the response field "success" is true
    And the response message is "Users retrieved successfully"
    And every listed user has an id, a username, a full name, an email, the role CLIENT, a status, a registeredAt in UTC and no password field
    And at most 10 users are listed
    And the users are listed with the newest registeredAt first

  @TC-USR-API-02
  Scenario: The Admin account is never listed and is not counted in the total
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin sends a GET request to "/api/admin/users?size=100"
    And the Admin sends a GET request to "/api/admin/users?search=admin"
    Then the "GET /api/admin/users?size=100" response status is 200
    And no user in the "GET /api/admin/users?size=100" response has the username "admin" or the role "ADMIN"
    And the "GET /api/admin/users?search=admin" response status is 200
    And no user in the "GET /api/admin/users?search=admin" response has the username "admin" or the role "ADMIN"
    And the total count in the "GET /api/admin/users?search=admin" response equals the number of Client accounts whose username or email contains "admin"

  @TC-USR-API-03
  Scenario: Searching by part of a username returns only the users that contain it
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin sends a GET request to "/api/admin/users?search=john"
    Then the response status is 200
    And only users whose username or email contains "john" are listed
    And the user "john_{uid}" is listed
    And the user "bob_{uid}" is not listed

  @TC-USR-API-04
  Scenario: Filtering by the status ACTIVE returns only Active users
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Active   |
      | bob_{uid}  | Inactive |
    When the Admin sends a GET request to "/api/admin/users?status=ACTIVE"
    Then the response status is 200
    And every listed user has the status "ACTIVE"
    And the user "john_{uid}" is listed
    And the user "bob_{uid}" is not listed

  @TC-USR-API-06
  Scenario: Page 2 of size 3 holds different users from page 1
    Given more than 3 Client accounts exist
    When the Admin sends a GET request to "/api/admin/users?page=1&size=3"
    And the Admin sends a GET request to "/api/admin/users?page=2&size=3"
    Then the "GET /api/admin/users?page=1&size=3" response status is 200
    And the "GET /api/admin/users?page=1&size=3" response field "data.page" is 1
    And the "GET /api/admin/users?page=1&size=3" response lists at most 3 users
    And the "GET /api/admin/users?page=2&size=3" response status is 200
    And the "GET /api/admin/users?page=2&size=3" response field "data.page" is 2
    And the "GET /api/admin/users?page=2&size=3" response lists at most 3 users
    And the users in the "GET /api/admin/users?page=2&size=3" response are all different from the users in the "GET /api/admin/users?page=1&size=3" response

  @TC-USR-API-07
  Scenario: Deactivating an Active user returns 200 and the list shows the user as INACTIVE
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    When the Admin deactivates the Client account "john_{uid}"
    Then the response status is 200
    And the response message is "User deactivated successfully."
    And the response field "data.status" is "INACTIVE"
    And the User list shows the Client account "john_{uid}" with the status "INACTIVE"

  @TC-USR-API-08
  Scenario: Deactivating an already Inactive user returns 409 and leaves the status unchanged
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Inactive |
    When the Admin deactivates the Client account "john_{uid}"
    Then the response status is 409
    And the response field "success" is false
    And the response message is "User is already inactive"
    And the User list shows the Client account "john_{uid}" with the status "INACTIVE"

  @TC-USR-API-09
  Scenario: Activating an Inactive user returns 200 and the user is ACTIVE
    Given these Client accounts exist:
      | Username   | Status   |
      | john_{uid} | Inactive |
    When the Admin activates the Client account "john_{uid}"
    Then the response status is 200
    And the response message is "User activated successfully."
    And the response field "data.status" is "ACTIVE"
    And the User list shows the Client account "john_{uid}" with the status "ACTIVE"

  @TC-USR-API-10
  Scenario: Deactivating the Admin account returns 404 "User not found" and the Admin can still log in
    When the Admin deactivates the Admin account as "deactivation of the Admin account"
    And the saved Admin account logs in through the Admin login API as "login after the deactivation request"
    Then the "deactivation of the Admin account" response status is 404
    And the "deactivation of the Admin account" response message is "User not found"
    And the "login after the deactivation request" response status is 200
    And the "login after the deactivation request" response field "data.user.role" is "ADMIN"

  @TC-USR-API-11
  Scenario: A Client token cannot deactivate a user and the user stays Active
    Given these Client accounts exist:
      | Username   | Status |
      | john_{uid} | Active |
    And a Client token is obtained from the Client login API
    When the Client sends a deactivate request for the Client account "john_{uid}"
    Then the response status is 403
    And the response message is "You do not have permission to access this resource"
    And the User list shows the Client account "john_{uid}" with the status "ACTIVE"

  # The Client who is logged in is the saved Client account from cypress.env.json, as in the test sheet. An account
  # registered through the API cannot log in (BUG-REG-API-001), so a new account cannot be used here. The After hook
  # puts the saved Client account back to Active.
  @TC-USR-API-12
  Scenario: Deactivating a Client invalidates the token the Client already holds
    Given the Client account "{clientUsername}" logs in and its token is accepted by the Client profile API
    When the Admin deactivates the Client account "{clientUsername}"
    And the Client account "{clientUsername}" sends a GET request to "/api/client/me" with its token
    Then the response status is 401
    And the response message is "Your account is inactive. Please contact support."
