# Week 7 – Explain It

## 1. Why does `Booking` have an `eventId` column but `Event` has no `bookingIds` column? Where is the “many” side of a 1-N relation stored?

In a relational database like PostgreSQL, each column holds a single scalar value per row rather than an array of references, so a foreign key cannot practically live on the "one" side (`Event`). Instead, the **foreign key (`eventId`) is always stored on the "many" side (`Booking`)**, referencing `Event.id` so each booking row points to its single parent event. In `schema.prisma`, `bookings Booking[]` on `Event` is only a Prisma relation field (not a real database column) that lets Prisma query the related rows via `Booking.eventId`.

---

## 2. `booked` repeats information we could compute with `COUNT` and `SUM` over `bookings`. Why keep it, and what must the code do so it never becomes wrong?

Keeping `booked` as a denormalized counter avoids running an expensive `SUM(seats)` aggregation across `Booking` rows on every `GET /events` request and gives the database a single column on `Event` to lock and check atomically during concurrent bookings. To prevent `booked` from ever drifting out of sync with the `Booking` table, **every write that creates or deletes a booking must update `Event.booked` inside the same database transaction (`$transaction`)** as the `Booking` insert or delete. That way both changes succeed together or roll back together if anything fails.

---

## 3. What is the difference between `prisma migrate dev` and `prisma generate`? Which one changes the database?

**`prisma migrate dev`** compares `prisma/schema.prisma` to your migration history, writes a new SQL migration file (`prisma/migrations/.../migration.sql`), and executes it against PostgreSQL—so **`prisma migrate dev` is the one that changes the database** (and also triggers `generate`). **`prisma generate`** only reads `prisma/schema.prisma` and regenerates the typed TypeScript Prisma Client in `src/generated/prisma`; it never connects to or alters the database.

---

## 4. A page lists 20 events with their bookings. One version runs 1 query, another runs 21. Name the problem and show how `include` fixes it.

This is the **N+1 query problem**: the code runs 1 query to fetch the 20 events (`findMany`), then loops over them and runs 1 extra query per event (`N = 20`) to fetch its bookings, totaling 21 round-trips to PostgreSQL. Passing `include: { bookings: true }` to `findMany` fixes it by telling Prisma to fetch the events and all matching bookings upfront (in a single joined query or one batched `WHERE eventId IN (...)` query):

```ts
await this.prisma.event.findMany({
  include: { bookings: true },
  orderBy: { startsAt: 'asc' },
});
```

---

## 5. Two students book the last seat at the same moment. Explain step by step why the read-check-update version can sell two seats and why the conditional `updateMany` cannot.

In the **read-check-update** version, Student A and Student B both run `findUnique` at the same time and both read `booked = 29` (with `capacity = 30`). Both pass the JavaScript check (`29 + 1 <= 30`) before either updates the row, and then both increment `booked` and create a booking—leaving `booked = 31` and selling the last seat twice.

With the **conditional `updateMany`** inside `$transaction`:
1. Both transactions issue `UPDATE "Event" SET "booked" = "booked" + 1 WHERE "id" = 2 AND "booked" <= 29`.
2. PostgreSQL acquires a row-level lock on that `Event` row for Student A first, sees `29 <= 29`, updates `booked` to `30` (`count = 1`), and commits the booking.
3. Student B's `UPDATE` waits for Student A's row lock; once Student A commits, PostgreSQL re-evaluates the `WHERE` clause against the newly committed `booked = 30`, sees `30 <= 29` is false, updates `0` rows (`count = 0`), and the code throws `409 Conflict` without creating a second booking.
