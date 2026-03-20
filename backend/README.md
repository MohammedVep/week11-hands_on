# Backend API Documentation

Base URL: `http://localhost:3000`

## Authentication

All endpoints except `POST /auth/register` and `POST /auth/login` require a valid JWT.

Authentication is token-based. On a successful login the server returns a signed JWT. Include it in all subsequent requests via the `Authorization` header:

```
Authorization: Bearer <token>
```

Tokens expire after **7 days**. Requests without a valid token receive a `401 Unauthorized` response.

**Rate limiting:** `POST /auth/login` and `POST /auth/register` are limited to **10 requests per 15 minutes** per IP.

**Password rules:** Passwords must be at least 8 characters and contain at least one uppercase letter, one lowercase letter, and one number.

---

## Models

### User

| Field              | Type     | Required | Notes                        |
|--------------------|----------|----------|------------------------------|
| id                 | Integer  | Auto     | Primary key                  |
| email              | String   | Yes      | Unique                       |
| username           | String   | Yes      | Max 30 characters            |
| firstName          | String   | Yes      |                              |
| lastName           | String   | Yes      |                              |
| phoneNumber        | String   | No       |                              |
| password           | String   | Yes      | Stored as bcrypt hash        |
| role               | Enum     | Auto     | `USER` or `ADMIN`; defaults to `USER` |
| mustChangePassword | Boolean  | Auto     | Defaults to `false`          |
| age                | Integer  | No       |                              |
| createdAt          | DateTime | Auto     | Set on creation              |
| updatedAt          | DateTime | Auto     | Updated on every write       |

> The `password` field is never included in API responses.

### Review

| Field      | Type     | Required | Notes                  |
|------------|----------|----------|------------------------|
| id         | Integer  | Auto     | Primary key            |
| reviewTime | DateTime | Auto     | Set on creation        |
| reviewText | String   | Yes      |                        |
| published  | Boolean  | Auto     | Defaults to `false`    |
| authorId   | Integer  | Yes      | Foreign key to User.id |

---

## Endpoints

### Auth

#### Register

```
POST /auth/register
Content-Type: application/json
```

**Body:**
```json
{
  "email": "jane@example.com",
  "username": "jane",
  "firstName": "Jane",
  "lastName": "Doe",
  "password": "Secret123",
  "phoneNumber": "555-0199",
  "age": 25
}
```

**Required fields:** `email`, `username`, `firstName`, `lastName`, `password`

**Response:** `201 Created` — Created user object (without `password`)

**Errors:**
- `400` — Missing required fields or password does not meet strength requirements
- `409` — A user with this email already exists
- `429` — Rate limit exceeded

---

#### Login

```
POST /auth/login
Content-Type: application/json
```

**Body:**
```json
{
  "email": "jane@example.com",
  "password": "Secret123"
}
```

**Response:** `200 OK`
```json
{
  "token": "<jwt>",
  "user": {
    "id": 1,
    "email": "jane@example.com",
    "username": "jane",
    "firstName": "Jane",
    "lastName": "Doe",
    "role": "USER",
    "mustChangePassword": false,
    "phoneNumber": null,
    "age": null,
    "createdAt": "2026-03-06T00:00:00.000Z",
    "updatedAt": "2026-03-06T00:00:00.000Z"
  }
}
```

**Errors:**
- `400` — Email and password are required
- `401` — Invalid email or password
- `429` — Rate limit exceeded

---

#### Logout

```
POST /auth/logout
Authorization: Bearer <token>
```

Acknowledges logout. Token invalidation is handled client-side — discard the token after calling this endpoint.

**Response:** `204 No Content`

**Errors:**
- `401` — Not authenticated

---

#### Get current user

```
GET /auth/me
Authorization: Bearer <token>
```

**Response:** `200 OK` — User object of the authenticated user (without `password`)

**Errors:**
- `401` — Not authenticated
- `404` — User not found

---

#### Change own password

```
PATCH /auth/change-password
Authorization: Bearer <token>
Content-Type: application/json
```

**Body:**
```json
{
  "currentPassword": "Secret123",
  "newPassword": "NewSecret1"
}
```

When the user has `mustChangePassword: true` (forced change after admin reset), `currentPassword` is not required.

**Response:** `204 No Content`

**Errors:**
- `400` — Missing fields, password does not meet strength requirements, or new password is the same as the current one
- `401` — Current password is incorrect
- `404` — User not found

---

### Users

#### List all users

```
GET /users
```

**Response:** `200 OK` — Array of user objects (without `password`)

**Errors:**
- `401` — Not authenticated

---

#### Get a user

```
GET /users/:id
```

**Response:** `200 OK` — User object (without `password`)

**Errors:**
- `401` — Not authenticated
- `404` — User not found

---

#### Create a user *(admin only)*

```
POST /users
Content-Type: application/json
```

**Body:**
```json
{
  "email": "jane@example.com",
  "username": "jane",
  "firstName": "Jane",
  "lastName": "Doe",
  "password": "Secret123",
  "phoneNumber": "555-0199",
  "age": 25
}
```

**Required fields:** `email`, `username`, `firstName`, `lastName`, `password`

Created users have `mustChangePassword: true`, requiring them to set a new password on first login.

**Response:** `201 Created` — Created user object (without `password`)

**Errors:**
- `400` — Missing required fields or password does not meet strength requirements
- `401` — Not authenticated
- `403` — Admin role required
- `409` — A user with this email already exists

---

#### Update a user *(admin or own profile)*

```
PATCH /users/:id
Content-Type: application/json
```

**Body:** Any subset of profile fields (`email`, `username`, `firstName`, `lastName`, `phoneNumber`, `age`).
```json
{
  "firstName": "Janet"
}
```

**Response:** `200 OK` — Updated user object (without `password`)

**Errors:**
- `401` — Not authenticated
- `403` — Not admin and not own profile
- `404` — User not found
- `409` — A user with this email already exists

---

#### Reset a user's password *(admin only)*

```
PATCH /users/:id/password
Content-Type: application/json
```

**Body:**
```json
{
  "newPassword": "TempPass1"
}
```

Sets `mustChangePassword: true` on the target user, forcing them to change their password on next login.

**Response:** `204 No Content`

**Errors:**
- `400` — Missing field or password does not meet strength requirements
- `401` — Not authenticated
- `403` — Admin role required
- `404` — User not found

---

#### Delete a user *(admin only)*

```
DELETE /users/:id
```

**Response:** `204 No Content`

**Errors:**
- `401` — Not authenticated
- `403` — Admin role required
- `404` — User not found
- `409` — User has associated reviews and cannot be deleted

---

#### Get all reviews by a user

```
GET /users/:id/reviews
```

Returns all reviews (published and drafts) authored by the specified user.

**Response:** `200 OK` — Array of review objects

**Errors:**
- `401` — Not authenticated

---

### Reviews

#### List reviews

```
GET /reviews
```

**Query parameters:**

| Parameter    | Type   | Default | Description                              |
|--------------|--------|---------|------------------------------------------|
| searchString | String | —       | Search in review text (case-insensitive) |
| skip         | Number | 0       | Pagination offset                        |
| take         | Number | 20      | Results to return (max 100)              |
| orderBy      | String | —       | Sort by `reviewTime`: `asc` or `desc`    |

**Response:** `200 OK` — Array of review objects (includes author)

**Errors:**
- `401` — Not authenticated

---

#### Get a review

```
GET /reviews/:id
```

**Response:** `200 OK` — Review object

**Errors:**
- `401` — Not authenticated

---

#### Delete a review *(admin or review owner)*

```
DELETE /reviews/:id
```

**Response:** `204 No Content`

**Errors:**
- `401` — Not authenticated
- `403` — Not admin and not the review author
- `404` — Review not found

---

### GraphQL

```
POST /graphql
Content-Type: application/json
```

All queries and mutations require a valid JWT passed in the `Authorization: Bearer <token>` header. Unauthenticated requests return an `UNAUTHORIZED` GraphQL error.

#### Queries

| Query | Arguments | Description |
|-------|-----------|-------------|
| `users` | — | All users with their reviews |
| `user(id)` | `id: Int!` | Single user with their reviews |
| `userDrafts(userId)` | `userId: Int!` | Unpublished reviews for a user |
| `reviews` | `searchString?`, `skip?`, `take?`, `orderBy?` | Published reviews |
| `review(id)` | `id: Int!` | Single review |

#### Mutations

| Mutation | Arguments | Description |
|----------|-----------|-------------|
| `createUser(...)` | `email`, `username`, `firstName`, `lastName`, `password`, `phoneNumber?`, `age?` | Create a user (admin only) |
| `deleteUser(id)` | `id: Int!` | Delete a user (admin only) |
