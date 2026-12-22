# Private play stats

`/stats` shows visitors, players, games, play time, characters, countries and where people came from. It opens only with `STATS_ADMIN_KEY`.

- `components/VisitPing.tsx` reports page visits. `src/server/room.ts` reports characters, games and play time. `src/server/stats.ts` batches them to the database every 5 s, and on SIGTERM.
- `db/stats.sql` creates the storage: one events table in its own `deepbag_stats` schema, reachable only through two functions that check the admin key. After running it, store the key's hash:
  `insert into deepbag_stats.settings (key_sha256) values ('<sha256 hex of the key>');`
- The storage is in Richard's `english-101` Supabase project (defaults in `server/index.ts`; override with `STATS_URL` and `STATS_API_KEY`). Set `STATS_ADMIN_KEY` in Render's dashboard. Nothing is recorded until it is set.

What the numbers mean:

- A person is one browser: a random id in local storage. The same person on two devices counts twice.
- Country comes from the host's country header when there is one, otherwise from the browser's time zone. IP addresses are not stored.
- Time played counts time in a match, not in the lobby. Practice bots are not counted as players.
- Nicknames are stored as typed, so the page can list recent players.
