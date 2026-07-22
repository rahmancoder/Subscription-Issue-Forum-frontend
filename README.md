# 🛡️ Next.js Proxy Authentication & Authorization

> A complete guide to understanding authentication and authorization using **Next.js Proxy (Middleware)** in the PrismaPress frontend.

---

# 📑 Table of Contents

- Introduction
- What is Next.js Proxy?
- Why use Proxy?
- Request Lifecycle
- Project Imports
- Route Configuration
- The `proxy()` Function
- Reading Cookies
- Verifying JWT Tokens
- Refresh Token Authentication
- Updating Access Tokens
- Summary

---

# 📖 Introduction

In modern web applications, protecting routes is one of the most important security requirements.

Imagine a user manually typing:

```

/admin-dashboard

```

into the browser.

Without authentication middleware, Next.js would simply render the page.

That means anyone could attempt to access private pages.

To solve this problem, Next.js provides **Proxy (Middleware)**.

The middleware runs **before every request reaches a page**.

It decides whether the request should

- Continue
- Redirect
- Reject

---

# What is Next.js Proxy?

The Proxy (formerly Middleware) is a function that intercepts every incoming request before it reaches your application.

```
Browser
    │
    ▼
Proxy (Middleware)
    │
    ▼
Requested Page
```

Instead of allowing every request, the proxy first checks

- Is the user authenticated?
- Is the JWT token valid?
- Has the token expired?
- Can the token be refreshed?
- Is the user authorized?

Only after these checks does the request continue.

---

# Why use Proxy?

Without Proxy

```
User

↓

GET /admin-dashboard

↓

Admin Dashboard Opens
```

Anyone could try accessing private routes.

With Proxy

```
User

↓

GET /admin-dashboard

↓

Proxy

↓

Verify JWT

↓

Check Role

↓

Allow / Redirect
```

The page is protected before rendering.

---

# Request Lifecycle

Every request follows this path.

```mermaid
flowchart TD

A[Browser Request]

-->

B[Next.js Proxy]

-->

C{Authenticated?}

C -->|No| D[Redirect Login]

C -->|Yes| E{Authorized?}

E -->|No| F[Redirect Not Found]

E -->|Yes| G[Requested Page]
```

The proxy acts as the application's security guard.

---

# Project Imports

```ts
import { JwtPayload } from "jsonwebtoken";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getNewAccessToken } from "./service/refreshToken";
import { jwtUtils } from "./utils/jwt";
```

Each import has a specific responsibility.

| Import | Purpose |
|---------|----------|
| cookies() | Read and modify cookies |
| JwtPayload | TypeScript type for decoded JWT |
| NextRequest | Represents incoming HTTP request |
| NextResponse | Redirect or continue request |
| jwtUtils | Verify JWT tokens |
| getNewAccessToken | Refresh expired access tokens |

---

# Authentication Routes

```ts
const AUTH_ROUTES = [
    "/login",
    "/register"
]
```

These routes should only be visited by guests.

If an authenticated user visits

```
/login
```

the middleware redirects them to their dashboard.

---

# Public Routes

```ts
const PUBLIC_ROUTES = [
    "/",
    "/news"
]
```

These pages require no authentication.

Examples

```
/
```

```
/news
```

```
/news/technology
```

---

# The proxy() Function

```ts
export async function proxy(request: NextRequest)
```

This function executes **before every page request**.

Example

```
Browser

↓

GET /dashboard

↓

proxy()

↓

Authentication

↓

Authorization

↓

Dashboard
```

---

# Reading Cookies

```ts
const cookieStore = await cookies();

let accessToken =
request.cookies.get("accessToken")?.value;

const refreshToken =
request.cookies.get("refreshToken")?.value;
```

The browser stores

```
accessToken

refreshToken
```

inside cookies.

The middleware reads these values before performing authentication.

Example

```
Cookie

accessToken = eyJhbGc...

refreshToken = eyJhbGc...
```

---

# Why Cookies?

Cookies provide a secure storage mechanism for authentication.

Advantages

- HTTP Only
- Automatically sent with every request
- More secure than localStorage
- Cannot be accessed by JavaScript (when httpOnly)

---

# Verifying Access Token

```ts
let decodedAccessToken =
accessToken
? jwtUtils.verifyToken(
accessToken,
process.env.JWT_ACCESS_SECRET
)
: null;
```

This verifies

- JWT signature
- Expiration
- Secret key

Possible result

```
success = true
```

or

```
success = false
```

---

# Verifying Refresh Token

```ts
const decodedRefreshToken =
refreshToken
? jwtUtils.verifyToken(
refreshToken,
process.env.JWT_REFRESH_SECRET
)
: null;
```

Unlike the access token,

the refresh token lives much longer.

Its only job is generating a new access token.

---

# Refresh Token Flow

Suppose

```
Access Token

Expired ❌
```

but

```
Refresh Token

Valid ✅
```

Instead of forcing the user to login again,

the middleware silently requests a new token.

```mermaid
flowchart LR

A[Expired Access Token]

-->

B[Valid Refresh Token]

-->

C[Backend]

-->

D[Generate New Access Token]

-->

E[Browser]
```

The user never notices.

---

# Requesting a New Access Token

```ts
const result =
await getNewAccessToken();
```

The frontend contacts the backend.

Backend verifies the refresh token.

If valid,

it returns

```json
{
    "success": true,
    "data": {
        "accessToken": "NEW_ACCESS_TOKEN"
    }
}
```

---

# Updating Cookies

The middleware stores the new token.

```ts
cookieStore.set(
"accessToken",
newAccessToken,
{
httpOnly:true,
sameSite:"lax",
maxAge:60*60*24
}
)
```

Benefits

- User stays logged in
- No page refresh
- Better user experience

---

# Verify Again

After receiving the new token,

the middleware verifies it once more.

```ts
decodedAccessToken =
jwtUtils.verifyToken(
accessToken,
process.env.JWT_ACCESS_SECRET
)
```

Now the application has a fresh authenticated session.

---

# What Happens Next?

At this point the middleware knows

- Is the user authenticated?
- Is the token valid?
- Has a new token been generated?

The next step is determining

- Who is the user?
- What role do they have?
- Which pages can they access?

These topics are covered in **Part 2**, where we'll explain:

- Extracting user roles
- Redirecting authenticated users
- Protecting private routes
- Role-Based Access Control (RBAC)
- Dashboard authorization
- Unauthorized access handling

---

# Summary

In this part, we learned how the Next.js Proxy acts as the first security layer of the application. It intercepts every request, reads authentication cookies, validates JWT access and refresh tokens, and automatically refreshes expired access tokens without interrupting the user experience. This ensures that only authenticated users can continue while maintaining seamless and secure session management.





---



# 👤 Authentication & Role-Based Authorization (RBAC)

> In Part 1, we learned how the Proxy authenticates users using Access Tokens and Refresh Tokens.  
> In this part, we'll understand how the application identifies the logged-in user, redirects users appropriately, protects private pages, and enforces Role-Based Access Control (RBAC).

---

# 📑 Table of Contents

- Invalid Token Handling
- Extracting User Role
- Redirect Logged-in Users
- Understanding Route Types
- Public Route Detection
- Authentication Route Detection
- Protecting Private Pages
- Role-Based Authorization (RBAC)
- Dashboard Protection
- Unauthorized Access
- Complete Authorization Flow
- Real-World Examples
- Summary

---

# Invalid Token Handling

After attempting to verify and refresh the access token, the middleware checks whether authentication was successful.

```ts
if (!decodedAccessToken?.success) {
    cookieStore.delete("accessToken");
}
```

---

## What does this mean?

There are two possibilities:

### ✅ Valid Token

```
Access Token

↓

Verified Successfully

↓

Continue
```

### ❌ Invalid Token

```
Access Token

↓

Expired

OR

Modified

OR

Wrong Secret

↓

Delete Cookie
```

Deleting the cookie ensures the browser no longer sends an invalid authentication token.

---

# Why Delete the Cookie?

Imagine this situation:

```
Browser

↓

accessToken = INVALID_TOKEN
```

Every request would repeatedly fail.

Instead of keeping a useless cookie,

the middleware removes it immediately.

```ts
cookieStore.delete("accessToken");
```

Now the browser is effectively logged out.

---

# Extracting User Role

If the access token is valid,

the middleware extracts the user's role.

```ts
let userRole = null;

if(decodedAccessToken?.success && decodedAccessToken.data){
    userRole =
        (decodedAccessToken.data as JwtPayload).role;
}
```

---

## Example JWT Payload

A decoded JWT may look like this:

```json
{
    "id": 15,
    "email": "john@example.com",
    "role": "AUTHOR"
}
```

The middleware extracts

```text
AUTHOR
```

and stores it inside

```ts
userRole
```

---

# Why Store the Role?

The application has multiple dashboards.

```
USER

↓

/dashboard
```

```
AUTHOR

↓

/author-dashboard
```

```
ADMIN

↓

/admin-dashboard
```

Without knowing the user's role,

the application wouldn't know which dashboard they should access.

---

# Redirect Logged-in Users

Suppose a logged-in user manually visits

```
/login
```

or

```
/register
```

Should they see the login page again?

No.

Instead,

they should be redirected to their dashboard.

---

## Code

```ts
if(accessToken && AUTH_ROUTES.includes(pathname)){
```

If the user already has a valid access token,

they shouldn't access authentication pages.

---

## USER

```ts
if(userRole === "USER"){
    return NextResponse.redirect(
        new URL("/dashboard", request.url)
    );
}
```

Flow

```
Logged In USER

↓

/login

↓

Redirect

↓

/dashboard
```

---

## ADMIN

```ts
if(userRole === "ADMIN"){
    return NextResponse.redirect(
        new URL("/admin-dashboard", request.url)
    );
}
```

Flow

```
ADMIN

↓

/login

↓

Redirect

↓

/admin-dashboard
```

---

## AUTHOR

```ts
if(userRole === "AUTHOR"){
    return NextResponse.redirect(
        new URL("/author-dashboard", request.url)
    );
}
```

Flow

```
AUTHOR

↓

/register

↓

Redirect

↓

/author-dashboard
```

---

# Why is this useful?

Imagine logging into Facebook.

Now manually visit

```
/login
```

You won't see the login page.

Facebook redirects you to your feed.

The same idea is implemented here.

---

# Understanding Route Types

The middleware categorizes routes into three groups.

| Route Type | Authentication Required |
|------------|-------------------------|
| Public | ❌ No |
| Authentication | ❌ No |
| Protected | ✅ Yes |

---

# Public Routes

```ts
const isPublicRoute =
PUBLIC_ROUTES.some(
(route)=>
pathname===route ||
pathname.startsWith(route+"/")
)
```

Example

```
/
```

↓

```
true
```

```
/news
```

↓

```
true
```

```
/dashboard
```

↓

```
false
```

---

# Authentication Routes

```ts
const isAuthRoute =
AUTH_ROUTES.some(
(route)=>
pathname===route ||
pathname.startsWith(route+"/")
)
```

Examples

```
/login

↓

true
```

```
/register

↓

true
```

```
/dashboard

↓

false
```

---

# Protecting Private Pages

Now comes the most important authentication check.

```ts
if(
!accessToken &&
!isPublicRoute &&
!isAuthRoute
){
    return NextResponse.redirect(
        new URL("/login",request.url)
    );
}
```

---

# What Does This Mean?

Suppose someone visits

```
/dashboard
```

without logging in.

The middleware checks

```
Access Token?

↓

No
```

Is it a public page?

```
No
```

Is it a login/register page?

```
No
```

↓

Redirect

```
/login
```

---

# Authentication Flow

```mermaid
flowchart TD

A[Request]

-->

B{Access Token?}

B -->|No|

C{Public Route?}

C -->|Yes|

D[Allow]

C -->|No|

E{Auth Route?}

E -->|Yes|

F[Allow]

E -->|No|

G[Redirect Login]

B -->|Yes|

H[Continue]
```

---

# Role-Based Authorization (RBAC)

Authentication answers

> "Who are you?"

Authorization answers

> "What are you allowed to do?"

---

# USER Dashboard

```ts
if(
pathname.startsWith("/dashboard")
&&
userRole!=="USER"
){
return NextResponse.redirect(
new URL("/not-found",request.url)
)
}
```

Allowed

```
USER

↓

/dashboard
```

Blocked

```
AUTHOR

↓

/dashboard

↓

/not-found
```

---

# ADMIN Dashboard

```ts
if(
pathname.startsWith("/admin-dashboard")
&&
userRole!=="ADMIN"
){
...
}
```

Only admins can enter.

Everyone else is redirected.

---

# AUTHOR Dashboard

```ts
if(
pathname.startsWith("/author-dashboard")
&&
userRole!=="AUTHOR"
){
...
}
```

Only authors can access.

---

# Why Redirect to /not-found?

Instead of showing

```
403 Forbidden
```

many applications intentionally return

```
404 Not Found
```

Why?

Because attackers cannot determine

whether the page exists.

This improves security.

---

# Authorization Matrix

| Route | USER | AUTHOR | ADMIN |
|--------|------|---------|--------|
| / | ✅ | ✅ | ✅ |
| /news | ✅ | ✅ | ✅ |
| /login | Guest Only | Guest Only | Guest Only |
| /dashboard | ✅ | ❌ | ❌ |
| /author-dashboard | ❌ | ✅ | ❌ |
| /admin-dashboard | ❌ | ❌ | ✅ |

---

# Complete Authorization Flow

```mermaid
flowchart TD

A[User Requests Page]

-->

B[Proxy]

-->

C{Authenticated?}

C -->|No|

D[Login]

C -->|Yes|

E[Extract Role]

-->

F{Role}

F -->|USER|

G[/dashboard]

F -->|AUTHOR|

H[/author-dashboard]

F -->|ADMIN|

I[/admin-dashboard]

G --> J[Allow]

H --> J

I --> J
```

---

# Real-World Example

Imagine a university building.

```
Student

↓

Student Card

↓

Student Floor
```

```
Professor

↓

Faculty Card

↓

Faculty Office
```

```
Administrator

↓

Admin Card

↓

Administration Office
```

Everyone has an ID card,

but each card grants access to different areas.

JWT roles work the same way.

---

# Authentication vs Authorization

| Authentication | Authorization |
|---------------|---------------|
| Verifies identity | Verifies permissions |
| Login | Access Control |
| JWT Token | User Role |
| "Who are you?" | "What can you access?" |

---

# Best Practices

✅ Never trust the client.

✅ Always verify JWT signatures.

✅ Keep access tokens short-lived.

✅ Store refresh tokens securely.

✅ Perform authorization checks on both the frontend and backend.

✅ Never expose admin pages based only on UI logic.

---

# Summary

In this part, we learned how the Next.js Proxy extracts the user's role from the JWT, redirects authenticated users away from login and registration pages, protects private routes, and enforces Role-Based Access Control (RBAC). By distinguishing between authentication ("Who are you?") and authorization ("What are you allowed to access?"), the middleware ensures that each user can only reach the pages intended for their role while preventing unauthorized access to sensitive areas of the application.


---


# ⚙️ Next.js Proxy Configuration & Complete Authentication Flow

> In Part 3, we'll explore how the `matcher` works, why it is necessary, how every request travels through the application, and why this authentication architecture is considered production-ready.

---

# 📑 Table of Contents

- Matcher Configuration
- Why Exclude Static Files?
- Complete Request Lifecycle
- Authentication Sequence Diagram
- Cookie Lifecycle
- JWT Lifecycle
- Access Token vs Refresh Token
- Why This Architecture?
- Advantages
- Best Practices
- Common Mistakes
- Interview Questions
- Complete Architecture
- Summary

---

# Matcher Configuration

At the bottom of the middleware file you'll find

```ts
export const config = {
    matcher: [
        '/((?!api|_next/static|favicon.ico|_next/image|.*\\.png$).*)'
    ]
}
```

This tells Next.js

> Which requests should execute the Proxy?

---

# Understanding the Matcher

Without a matcher

```
Every request

↓

Proxy
```

Including

```
logo.png

↓

Proxy
```

```
favicon.ico

↓

Proxy
```

```
_next/static/main.js

↓

Proxy
```

This would slow down the application.

---

# What Does This Regex Mean?

```
/((?!api|_next/static|favicon.ico|_next/image|.*\.png$).*)
```

The matcher says

> Execute Proxy for everything except

- API routes
- Static JavaScript
- Static CSS
- Images
- favicon
- PNG files

---

# Requests That Run Proxy

```
/

```

```
/login
```

```
/register
```

```
/dashboard
```

```
/author-dashboard
```

```
/admin-dashboard
```

```
/news
```

---

# Requests That Skip Proxy

```
/api/*
```

```
/_next/static/*
```

```
/_next/image/*
```

```
favicon.ico
```

```
image.png
```

---

# Why Skip Static Files?

Imagine opening your homepage.

The browser requests

```
/

↓

main.js

↓

styles.css

↓

favicon.ico

↓

logo.png

↓

font.woff

↓

background.jpg
```

If Proxy executed for all of them...

```
Proxy

↓

JWT Verification

↓

Cookie Read

↓

Authorization
```

...for every image,

performance would become terrible.

---

# Complete Request Lifecycle

```mermaid
flowchart TD

A[Browser]

-->

B[Next.js Proxy]

-->

C[Read Cookies]

-->

D[Verify Access Token]

D -->|Expired|

E[Verify Refresh Token]

E -->|Valid|

F[Generate New Access Token]

-->

G[Update Cookie]

-->

H[Verify Again]

D -->|Valid|

H

H -->

I[Extract User Role]

-->

J[Check Requested Route]

-->

K{Authorized?}

K -->|Yes|

L[Render Page]

K -->|No|

M[Redirect]
```

---

# Authentication Sequence Diagram

```mermaid
sequenceDiagram

participant Browser

participant Proxy

participant Backend

Browser->>Proxy: Request /dashboard

Proxy->>Proxy: Read Cookies

Proxy->>Proxy: Verify Access Token

alt Access Token Expired

Proxy->>Backend: Send Refresh Token

Backend-->>Proxy: New Access Token

Proxy->>Proxy: Store Cookie

end

Proxy->>Proxy: Extract Role

Proxy-->>Browser: Dashboard
```

---

# Cookie Lifecycle

## First Login

```
User Login

↓

Backend

↓

Set Cookies

↓

Browser
```

Browser now stores

```
accessToken

refreshToken
```

---

## Every Request

```
Browser

↓

Cookies

↓

Proxy

↓

Authentication
```

Cookies are automatically sent with every request.

---

## Expired Token

```
Access Token

↓

Expired
```

Proxy

↓

Refresh Token

↓

Backend

↓

New Access Token

↓

Update Cookie

↓

Continue
```

User never notices.

---

# JWT Lifecycle

```mermaid
flowchart LR

Login

-->

AccessToken

-->

Protected Route

-->

Expired

-->

RefreshToken

-->

NewAccessToken

-->

Continue
```

---

# Access Token vs Refresh Token

| Feature | Access Token | Refresh Token |
|----------|--------------|---------------|
| Lifetime | Short | Long |
| Used For | Authentication | Generate New Access Token |
| Sent Every Request | ✅ | Usually only when refreshing |
| Stored In Cookie | ✅ | ✅ |
| Contains User Data | ✅ | Usually Minimal |
| Expires Quickly | ✅ | ❌ |

---

# Why Two Tokens?

Imagine logging into YouTube.

Without Refresh Tokens

```
Access Token Expires

↓

Logout

↓

Login Again
```

Very annoying.

With Refresh Tokens

```
Access Token Expires

↓

Generate New One

↓

Continue Watching
```

Much better user experience.

---

# Authentication vs Authorization

Authentication

```
Who are you?
```

Authorization

```
What are you allowed to do?
```

Example

```
JWT

↓

Verified

↓

Role = ADMIN

↓

Admin Dashboard
```

---

# Production Architecture

```mermaid
flowchart TD

Client

-->

Proxy

-->

JWT Verification

-->

Refresh Logic

-->

Role Extraction

-->

Authorization

-->

Page

Proxy -->

Backend

Backend -->

JWT

Backend -->

Database
```

---

# Why This Architecture?

Instead of placing authentication logic

inside every page

```
Dashboard

↓

Verify JWT
```

```
Admin

↓

Verify JWT
```

```
Author

↓

Verify JWT
```

we centralize everything

inside the Proxy.

Benefits

- Less code duplication
- Easier maintenance
- Consistent security
- Better scalability

---

# Advantages

## Centralized Authentication

One file controls authentication.

---

## Automatic Session Renewal

Users remain logged in.

---

## Better Security

Invalid tokens never reach protected pages.

---

## Cleaner Pages

Pages don't contain authentication logic.

---

## Easier Maintenance

Authentication updates happen in one place.

---

## Better Performance

Static assets skip middleware.

---

# Security Best Practices

✅ Use HTTP Only Cookies

---

✅ Always verify JWT signature

---

✅ Store secrets in environment variables

---

✅ Keep Access Tokens short-lived

---

✅ Use long-lived Refresh Tokens

---

✅ Verify user role on the backend

---

✅ Protect APIs separately

---

# Common Mistakes

❌ Storing JWT inside localStorage

---

❌ Trusting frontend role checks only

---

❌ Never refreshing expired tokens

---

❌ Long-lived Access Tokens

---

❌ Skipping JWT verification

---

❌ Hardcoding secrets

---

# Interview Questions

## Why use Next.js Proxy?

Because it intercepts requests before pages render, making it the ideal place for authentication, authorization, redirects, and security checks.

---

## Why use Refresh Tokens?

To generate new Access Tokens without forcing users to log in again.

---

## Why use HTTP Only Cookies?

They cannot be accessed by JavaScript, reducing the risk of XSS attacks.

---

## Difference between Authentication and Authorization?

Authentication verifies identity.

Authorization verifies permissions.

---

## Why check roles inside Proxy?

To prevent unauthorized users from accessing restricted pages before rendering occurs.

---

## Why skip images and static files?

Running authentication logic on every image or asset would unnecessarily increase latency and waste server resources.

---

# Complete Authentication Architecture

```text
                 Browser
                     │
                     ▼
         ┌──────────────────────┐
         │   Next.js Proxy      │
         └──────────────────────┘
                     │
          Read HTTP-Only Cookies
                     │
                     ▼
        Verify Access Token (JWT)
                     │
          ┌──────────┴──────────┐
          │                     │
      Valid Token          Expired Token
          │                     │
          ▼                     ▼
 Extract User Role      Verify Refresh Token
          │                     │
          │               ┌─────┴─────┐
          │               │           │
          │          Valid Refresh   Invalid Refresh
          │               │           │
          │               ▼           ▼
          │     Generate New Token   Redirect Login
          │               │
          │               ▼
          └──────────────►Verify Again
                          │
                          ▼
                 Role-Based Authorization
                          │
             ┌────────────┼────────────┐
             │            │            │
             ▼            ▼            ▼
        USER Dashboard AUTHOR Dashboard ADMIN Dashboard
             │            │            │
             └────────────┼────────────┘
                          ▼
                     Render Page
```

---

# Real-World Analogy

Think of an airport.

1. **Passport Check (Authentication)**  
   Security verifies who you are.

2. **Boarding Pass Check (Authorization)**  
   Determines which gate and flight you can access.

3. **Security Gate (Proxy)**  
   Every passenger must pass through before reaching the terminal.

Your `proxy.ts` works exactly like airport security—it verifies identity, checks permissions, and only then allows access to the correct destination.

---

# Final Summary

The `proxy.ts` file is the **central security layer** of the PrismaPress frontend. Every page request passes through it before rendering. The middleware reads HTTP-only cookies, validates the access token, silently refreshes it using a valid refresh token when necessary, extracts the authenticated user's role, protects private routes, redirects users away from authentication pages when they're already logged in, and enforces Role-Based Access Control (RBAC) for `USER`, `AUTHOR`, and `ADMIN` dashboards.

By centralizing authentication and authorization into a single file, the application becomes easier to maintain, more secure, and scalable for production environments. This approach minimizes duplicated code, improves user experience through seamless token refresh, and ensures that protected pages remain inaccessible to unauthorized users.
