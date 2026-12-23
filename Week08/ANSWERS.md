# Week 8 – Explain It

## 1. Give one request on the Campus Events API that returns 401 and one that returns 403. What is the difference?

Calling `POST /events` (or `GET /auth/me`) without an `Authorization: Bearer <token>` header—or with an invalid/expired token—returns **`401 Unauthorized`**. Calling `POST /events` with a valid **student** token (e.g. `dara@example.edu`), or `PATCH /events/2` with a different organiser's token (e.g. `club@example.edu`), returns **`403 Forbidden`**. The difference is authentication vs authorisation: `401` means the server does not know who you are (missing or invalid credentials), while `403` means the server knows who you are, but your role or ownership does not allow the action.

---

## 2. The database leaks. Why can the attacker not log in as Dara, even though they have her `passwordHash`? What would change if we had used SHA-256 without a salt?

Logging in requires submitting the plaintext password so `argon2.verify()` can hash it with the stored salt and compare, and `argon2id` is a slow, memory-hard one-way hash—so the attacker cannot reverse `passwordHash` or use the hash itself as the password. Even worse for the attacker, each user has a unique random salt embedded in the hash, so they cannot reuse a precomputed rainbow table and must crack each password slowly one by one. With unsalted SHA-256, hashing is billions of times faster on GPUs and produces the exact same digest for identical passwords, letting attackers rapidly look up common passwords in rainbow tables and crack leaked databases in bulk.

---

## 3. The JWT payload says `"role": "STUDENT"`. A student edits it to `ORGANISER` and sends it. Which line of code refuses it, and why?

It is refused by line 26 of `Week08/campus-events-week08/api/src/auth/jwt-auth.guard.ts`:

```ts
const payload = await this.jwt.verifyAsync<JwtPayload>(token);
```

Although the JWT header and payload are only Base64URL-encoded (anyone can read and edit them), the signature at the end of the token was computed over the original header and payload using the server's secret `JWT_SECRET`. When `verifyAsync` recomputes the signature with `JWT_SECRET`, it no longer matches the modified payload and throws, so the `catch` block (line 34) rejects the request with `401 Unauthorized`.

---

## 4. The Vue router guard already hides `/events/new` from students. Why must the API check the role again?

Frontend code and route guards run inside the user's browser, where anyone can bypass them—by opening DevTools, modifying the JavaScript, or skipping the browser completely and calling `POST /events` directly with `curl`, Postman, or `requests.http`. The Vue router guard is only for user experience (avoiding showing pages a user shouldn't use), not security. Because the API is the boundary that actually owns and writes the data, `JwtAuthGuard`, `RolesGuard`, and the service ownership checks must enforce authentication and authorisation on every protected request.

---

## 5. We keep the token in `localStorage`. What can an XSS attack do with it, and what would an `httpOnly` cookie change?

Any JavaScript running on the page can read `localStorage`, so if an attacker exploits an XSS vulnerability to inject a script, they can steal the token with `localStorage.getItem("campus-events-token")`, send it to their own server, and impersonate the user until the token expires. Storing the JWT in an **`httpOnly` cookie** prevents JavaScript (`document.cookie`) from reading the token at all, stopping simple token exfiltration via XSS (while still letting the browser attach it automatically on requests). However, an attacker with XSS could still make authenticated requests on the user's behalf while the script runs, and using cookies requires considering CSRF protection (e.g. `SameSite=Lax`/`Strict`).
