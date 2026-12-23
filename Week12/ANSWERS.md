# Week 12 — Explain it

## 1. Polling vs. Server-Sent Events vs. WebSockets for live seat counts

- **Polling** repeatedly sends HTTP requests on a timer (e.g., every few seconds), which is simple to build and works everywhere, but wastes bandwidth/requests when nothing changes and adds delay between updates.
- **Server-Sent Events (SSE)** keeps one HTTP response open so the server can push text updates to the browser as they happen, with built-in automatic reconnection; it is one-way (server → client), which is all live seat counts need.
- **WebSockets** provide a persistent two-way connection with low latency and low overhead, which is great when clients also send frequent messages, though it needs extra library/infrastructure support.

If I could not install `socket.io`, I would pick **Server-Sent Events** because the live seat count only flows from server to browser, SSE uses the browser's built-in `EventSource` API over standard HTTP with automatic reconnection, and NestJS supports it out of the box with `@Sse()`.

## 2. Why data is changed only via HTTP and the socket only announces changes

First, **security, validation, and reliability already live on HTTP routes**: guards (`JwtAuthGuard`, `RolesGuard`), DTO validation (`ValidationPipe`), rate limiting, status codes (`400`/`401`/`403`/`409`), logging, and error handling are enforced once in one place rather than duplicated across WebSocket handlers. Second, **keeping mutations on HTTP simplifies state and consistency**: requests work naturally even if the socket is temporarily disconnected, and clients can cleanly fall back to normal REST calls while the socket acts purely as a lightweight invalidation/notification channel.

## 3. What a forged token receives and can never receive

In `RealtimeGateway.handleConnection`, verifying a forged token throws, so the gateway logs a warning and leaves the socket connected **without** calling ``client.join(`user:${payload.sub}`)``. Therefore, it still receives public broadcast messages sent with `this.server.emit('seats', message)` (live seat counts for events), which are already public over HTTP. It can **never** receive private `notification` messages because those are sent only to `user:<id>` rooms via ``this.server.to(`user:${userId}`).emit(...)``, and the socket never joined any user room.

## 4. Two API servers behind a load balancer

Each API server keeps its own in-memory socket.io connections and rooms, so `this.server.emit(...)` and ``this.server.to(`user:${userId}`).emit(...)`` on **server 1** only reach sockets connected to server 1. When Dara's booking runs on server 1, the organiser connected to **server 2** misses both the live `seats` update and the `notification`. The usual fix is a shared pub/sub **adapter** (such as the Redis adapter for socket.io) so server 1 publishes events to Redis and every server forwards them to its own connected clients (plus sticky sessions or WebSocket-only transport if HTTP long-polling is used).

## 5. Server restarts at 10:59 and misses the 11:00 reminder job

Because `RemindersService` runs an in-memory `@Cron(CronExpression.EVERY_HOUR)` and queries a fixed one-hour window `(now + 23h, now + 24h]`, the missed 11:00 run is never retried. At 12:00, events that started between 10:00 and 11:00 the next day have already fallen out of that window, so their reminders are **permanently lost**. A persistent **job queue** (e.g., BullMQ backed by Redis, or a database-tracked `reminderSentAt` column) stores scheduled jobs outside the process memory so that when the server comes back up, a worker picks up and runs any missed/overdue jobs reliably—and can retry failures or avoid sending duplicates.
