# Collaborative Focus Room Server-Authoritative Timer Architecture

## Overview
A critical flaw in standard web Pomodoro implementations is client-side timer drift: if two users join the same room, individual `setInterval` clocks in their browsers quickly desynchronize by seconds or minutes.

The Discord Clone solves this with **server-authoritative deadlines**:

---

## 1. Data Model
The database persists:
- `phase`: `'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK' | 'IDLE'`
- `durationSeconds`: Total scheduled phase length (default: 1500s = 25m)
- `remainingSeconds`: Frozen remaining seconds when paused
- `isPaused`: Boolean flag
- `startedAt`: Timestamp when phase started
- `endsAt`: Absolute future timestamp when phase completes
- `completedSessionsCount`: Number of completed focus sessions

---

## 2. Server-Authoritative Deadline Calculation
When a session starts:
$$\text{endsAt} = \text{now} + \text{durationSeconds} \times 1000\text{ms}$$

When any client loads or receives state from the backend:
$$\text{remainingSeconds} = \max\left(0, \left\lfloor \frac{\text{endsAt} - \text{now}}{1000} \right\rfloor\right)$$

- If a user closes their tab and returns 10 minutes later, the remaining countdown is calculated strictly from the server deadline $\text{endsAt}$.
- When paused, $\text{endsAt}$ is set to `null` and $\text{remainingSeconds}$ is frozen.
- When resumed:
$$\text{endsAt} = \text{now} + \text{remainingSeconds} \times 1000\text{ms}$$

---

## 3. Real-Time Socket Synchronization
1. When any member triggers an action (`START`, `PAUSE`, `RESUME`, `SKIP`, `RESET`), the server computes the state update, updates PostgreSQL, and broadcasts:
   ```json
   socket.to("focus:<roomId>").emit("focus:state", authoritativeRoomData);
   ```
2. Connected clients immediately adopt the server state, ensuring synchronized countdown displays across all devices.
