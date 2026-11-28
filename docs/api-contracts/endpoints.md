# REST API Contracts

All endpoints accept and return JSON. Protected endpoints require an active session cookie (`discord_session`) or `Bearer <token>`.

---

## Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new user account | No |
| `POST` | `/api/auth/login` | Login with email/username & password | No |
| `POST` | `/api/auth/logout` | Revoke session and clear cookie | Yes |
| `GET` | `/api/auth/me` | Retrieve authenticated user profile | Yes |
| `PATCH` | `/api/auth/profile` | Update display name, custom status, bio | Yes |

---

## Servers (`/api/servers`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/servers` | List all servers user is a member of | Yes |
| `POST` | `/api/servers` | Create a new server (creator becomes OWNER) | Yes |
| `GET` | `/api/servers/:id` | Get server details, channels, members | Yes |
| `GET` | `/api/servers/:id/channels` | List channels in a server | Yes |
| `POST` | `/api/servers/:id/channels` | Create channel (Owner/Admin/Mod) | Yes |
| `GET` | `/api/servers/:id/members` | List members in a server | Yes |
| `POST` | `/api/servers/:id/join` | Join server as MEMBER | Yes |

---

## Channels & Messaging (`/api/channels`, `/api/messages`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/channels/:id` | Get channel metadata | Yes |
| `GET` | `/api/channels/:id/messages` | Paginated messages in channel | Yes |
| `POST` | `/api/channels/:id/messages` | Post message (broadcasts via socket) | Yes |
| `PATCH` | `/api/messages/:id` | Edit message (author only) | Yes |
| `DELETE` | `/api/messages/:id` | Delete message (author or moderator) | Yes |
| `POST` | `/api/messages/:id/reactions` | Toggle emoji reaction | Yes |

---

## Collaborative Focus Rooms (`/api/focus-rooms`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/focus-rooms/server/:serverId` | List focus rooms in server | Yes |
| `POST` | `/api/focus-rooms/server/:serverId` | Create a focus room | Yes |
| `GET` | `/api/focus-rooms/:id` | Get authoritative timer state | Yes |
| `POST` | `/api/focus-rooms/:id/join` | Join focus room participants | Yes |
| `POST` | `/api/focus-rooms/:id/leave` | Leave focus room participants | Yes |
| `POST` | `/api/focus-rooms/:id/action` | Start, pause, resume, skip, reset session | Yes |

---

## Anonymous Polls (`/api/polls`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/polls/channel/:channelId` | Create anonymous poll | Yes |
| `GET` | `/api/polls/:id` | Get poll options & vote percentages | Yes |
| `POST` | `/api/polls/:id/vote` | Cast anonymous single vote | Yes |

---

## Anonymous Suggestions (`/api/suggestions`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/suggestions/server/:serverId` | List suggestions (filter by status) | Yes |
| `POST` | `/api/suggestions/server/:serverId` | Submit anonymous suggestion | Yes |
| `POST` | `/api/suggestions/:id/upvote` | Toggle anonymous upvote | Yes |
| `PATCH` | `/api/suggestions/:id/status` | Moderator status update | Yes |

---

## AI Assistant & Translation (`/api/ai`, `/api/translations`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/ai/summarize` | Summarize recent channel conversation | Yes |
| `POST` | `/api/translations` | Translate message with DB caching | Yes |

---

## System Health (`/api/health`, `/api/ready`)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service uptime and version |
| `GET` | `/api/ready` | Database readiness check (`SELECT 1`) |
