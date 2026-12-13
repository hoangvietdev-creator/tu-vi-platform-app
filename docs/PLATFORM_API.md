# Account and platform endpoints

The Compose storage profile requires a current member session for the chart,
calendar, Bát Tự, Cân Xương, messaging and administration APIs. The
standalone profile keeps the computational HTTP contract available independently
of storage. Testering has its own credentials and authorization chain.

The account and platform paths below are relative to `/api/v1/chat`.
Obtain a fresh `X-CSRF-TOKEN` from `GET /csrf` for writes and keep the session
cookie. Requests and responses with member data use same-origin access.

| Operation | Endpoint | Contract |
| --- | --- | --- |
| Session | `GET /session` | 200 with current profile, or 204 for a visitor |
| Registration | `POST /register` | JSON username, password and optional display name. Returns 201 |
| Sign in | `POST /login` | URL-encoded username and password. Returns 204 |
| Sign out | `POST /logout` | Invalidates the current session |
| Recovery | `POST /recovery/request` | JSON email. Returns a generic 204 |
| Reset | `POST /recovery/reset` | JSON token and new password. Uses a single-use ticket |
| Verify recovery email | `POST /verify-email` and `POST /recovery/verify` | The owner requests a ticket with current password and confirms the email link |
| Contact preferences | `GET /preferences` and `POST /preferences` | Owner reads and writes contact channels and visibility. Admin status and recovery email are server-controlled |
| Avatar | `POST /avatar` and `GET /avatar/{username}` | Accepts base64 PNG or JPEG, regenerates a 160 px PNG, or removes the image when the JSON image field is null |
| Contact directory | `GET /contact-directory?name=` | Other enabled members who allow contact, without birth information |
| Birth directory | `GET /directory?name=` | Other enabled members who separately allow their birth data to be used for chart matching |
| Conversations | `GET /conversations` | Recent conversation names, previews and timestamps |
| Messages | `GET /messages?peer=&before=` | Recent messages paginated back through intervals of 50 |
| Recall | `POST /retract` | Author-only removal of message body, with a tombstone for both members |
| Admin accounts | `GET /admin/accounts?name=` and `POST /admin/accounts/{username}` | Filter and enable or disable a non-administrator account |
| Admin knowledge | `GET /admin/knowledge` and `POST /admin/knowledge` | Create a sourced article or update its exact version. The UI can download the displayed list as JSONL |

The WebSocket at `/socket` accepts a same-origin member session. Client packets
contain `to`, `text` and a UUID `clientId`. Retries reuse that ID. Only the two
participants receive the committed event. Current contact permission is checked
for new messages, and administrative suspension or a password reset revokes
previous account sessions. Live fan-out is local to one server instance.

The wallet's request ID is scoped to its owner. Reusing it with changed inputs
returns 409. Settlement uses a row lock, and confirmed receipt references are
unique within their collection channel. The status transition and balance change
commit together. Withdrawal reserves the funds at creation. Rejection restores
the reserve. Manual settlement represents a payment handled by the operator.

The authenticated `GET /candidate-pages?name=&after=` endpoint returns up to 20
visible profiles ordered by username and a `nextAfter` cursor when another page is
available. Birth data requires separate chart-search consent. The client ranks
the current page after applying the chosen criteria.

`POST /edit` accepts an id and text. It updates an unrevoked message owned by the
sender and broadcasts the new text. `POST /hide` accepts an id and hides the
message for the caller only, including history after reload. `POST /retract`
accepts an id and removes the sender’s text from both copies.
