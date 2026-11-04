# Week 5 – Explain It

## 1. You refresh the browser on `/events/2` and the page loads. Which program answered that request in development, and what must the production server do so it still works after deployment?

In development, the Vite development server answered the request by intercepting `/events/2` and falling back to serve `index.html`. In production, because `/events/2` is not a physical file on the filesystem, the production web server (such as Nginx, Apache, or a static hosting platform) must be configured with a single-page app rewrite/fallback rule that redirects all unknown paths to `index.html` (HTTP 200). Once `index.html` loads, client-side Vue Router takes over the URL and renders the corresponding route component.

---

## 2. The guard stops students from opening `/events/new`. Can a student still create an event? How, and what must stop them?

Yes, a student can still create an event by sending an HTTP POST request directly to the API endpoint (e.g., using `curl`, Postman, or `fetch` from the browser console), bypassing the client-side router completely. Frontend navigation guards only control UI display and route accessibility in the browser, not network access to the API. The backend/API server must enforce authorization checks on every state-changing request (such as checking session tokens, JWTs, or roles) and reject unauthorized requests with a `401 Unauthorized` or `403 Forbidden` status.

---

## 3. `EventDetailPage` loads its event in a watch on the id with `immediate: true`, not in `onMounted`. What bug would `onMounted` alone cause?

When navigating between two routes that use the same component (such as going from `/events/1` directly to `/events/2`), Vue reuses the mounted component instance for performance rather than unmounting and remounting it. If `onMounted` were used alone, the lifecycle hook would not fire on route parameter changes, leaving the page displaying the stale data from the previous event. Using `watch(id, ..., { immediate: true })` ensures the fetch triggers both on the initial render (`immediate: true`) and whenever the route's `id` param changes.

---

## 4. Why does `EventsPage` use `storeToRefs(store)` instead of `const { events } = store`?

Pinia stores are reactive objects; destructuring properties directly with `const { events } = store` extracts the plain underlying reference without tracking, which breaks Vue's reactivity for properties and getters. By using `storeToRefs(store)`, Pinia wraps each state property and getter into a `ref` or `computed` reference while preserving methods. This allows `events`, `status`, and `error` to remain reactive inside the component even after destructuring.

---

## 5. Booking makes two requests: POST the booking, then PATCH the seat count. What happens to the data if the second one fails? How could the server avoid this?

If the POST succeeds but the PATCH fails, the database ends up in an inconsistent state where the booking record is created, but the event's `booked` count remains unchanged. The server could avoid this by providing a single transactional booking endpoint (e.g., `POST /api/events/:id/bookings`) that performs both actions atomically inside a database transaction. If any part of the operation fails, the transaction is rolled back completely so neither the booking nor the seat count modification persists.
