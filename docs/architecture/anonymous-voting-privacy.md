# Cryptographically Anonymous Voting & Suggestion Privacy

## Threat Model & Goal
The anonymous polling and suggestion features are designed so that:
1. Ordinary users, peers, channel creators, and server administrators cannot see who voted for which option, or who submitted a suggestion.
2. Every server member can only vote once per poll (or toggle/change their vote).
3. Duplicate votes are strictly blocked at the database constraint level.

---

## Keyed Irreversible HMAC Token
To achieve uniqueness without exposing user identities, the backend generates an irreversible voter hash:

$$\text{voterHash} = \text{HMAC-SHA256}(\text{pollId} + \text{":"} + \text{userId}, \text{SESSION\_SECRET})$$

### Properties:
1. **Uniqueness**: For a given poll and user, $\text{voterHash}$ is deterministic, allowing a unique constraint in PostgreSQL:
   ```prisma
   @@unique([pollId, voterHash])
   ```
2. **Irreversibility**: Because HMAC-SHA256 is a one-way cryptographic hash function and `SESSION_SECRET` resides strictly on the server, other users and channel creators cannot reverse $\text{voterHash}$ to discover the voter's `userId`.
3. **Cross-Poll Privacy**: The $\text{pollId}$ is included in the HMAC input string, so a user's $\text{voterHash}$ is completely different in Poll A versus Poll B, preventing correlation across polls.
4. **API Sanitization**: Public API responses (`GET /api/polls/:id`, Socket.IO broadcasts) only return aggregated counters (`voteCount`, `percentage`, `totalVotes`) and whether the requesting user has voted (`userVotedOptionId`). Raw voter hashes and user IDs are never exposed in JSON responses.
