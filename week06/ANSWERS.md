# Week 6 – Explain It

## 1. `DELETE /events/2` returns 204 and the second call returns 404. Is `DELETE` still idempotent? Explain with what idempotent means.

Yes, `DELETE` is still idempotent. Idempotency means that repeating the same request multiple times leaves the **server state** identical to making the request once — it describes the effect on the resource, not whether the HTTP status code is the same. After the first `DELETE /events/2`, event 2 is removed; calling it a second time leaves the server in that exact same state (event 2 is still gone), even though the server replies `404 Not Found` because the resource no longer exists.

---

## 2. The Vue app on port 5173 calls the API on port 3000. Which program blocks the response when CORS is not configured, and why can `curl` read it anyway?

The **web browser** blocks the response, not the NestJS server. The API still handles the request and sends back a response, but the browser enforces the Same-Origin Policy and refuses to expose that response to JavaScript running on `http://localhost:5173` unless the `Access-Control-Allow-Origin` header allows it. `curl` is a command-line HTTP client rather than a browser, so it does not enforce CORS or the Same-Origin Policy and reads the response directly.

---

## 3. `EventsController` never writes `new EventsService()`. Who creates the service, when, and how many are created?

**NestJS's dependency injection (DI) container** creates `EventsService` when the application bootstraps (`NestFactory.create(AppModule)`) and initializes `EventsModule`, then injects it into `EventsController`'s constructor. Because NestJS providers are **singletons** by default, only **one** `EventsService` instance is created. That same single instance is also shared with `BookingsService` (since `EventsModule` exports `EventsService`), so bookings update the exact same in-memory event list that `EventsController` reads.

---

## 4. A client sends `{ "title": "Pitch Night", ..., "booked": 50 }`. Which line of code refuses it, and what would happen to `booked` without it?

It is refused with `400 Bad Request` by `forbidNonWhitelisted: true` in the global `ValidationPipe` inside `src/setup.ts`, because `booked` is not a decorated property on `CreateEventDto`. Without `forbidNonWhitelisted: true` (while `whitelist: true` remains active), NestJS would silently strip `booked` from the payload instead of rejecting the request. If `whitelist: true` were also removed, `booked: 50` would remain on the object and could be accepted or overwrite server-controlled state if copied directly.

---

## 5. Why is the "not enough seats" rule in `BookingsService` and not in `BookingsController` or only in the Vue form?

It cannot live only in the Vue form because any client can bypass the browser UI and send `POST /events/:id/bookings` directly with `curl` or a script, and two users could also read stale seat counts before submitting. It belongs in `BookingsService` rather than `BookingsController` because controllers only translate HTTP requests, parameters, and status codes into service calls, whereas services own business rules and data state. Keeping the check in `BookingsService` ensures every caller (HTTP routes and unit tests alike) enforces the same server-side invariant.
