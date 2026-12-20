# DevConnect API

[Live service](https://kratin-devconnect.onrender.com/) · [Client repository](https://github.com/kratin01/DevConnect) · [Guest workspace](https://kratin-devconnect-demo.onrender.com/)

This Express and MongoDB application handles developer profiles, private bookmarks, invitations and conversations between accepted connections.

## Run locally

Use Node.js 22.12 or later and a local MongoDB instance. Run `npm ci` and create a private, ignored `.env` file. Set a unique random `JWT_SECRET` in that file along with the settings below.

```dotenv
PORT=7777
CLIENT_ORIGIN=http://localhost:5174
MONGO_DB_URI=mongodb://127.0.0.1:27017/devconnect_local
DISABLE_EMAIL=true
```

Run `npm start` and check `/health`. The Vite client forwards `/api` requests to this server. Run `npm test` for authentication and profile tests.

## Accounts and conversations

The server sets an HTTP-only session cookie. In production it requires HTTPS. Email sign-in uses bcrypt. The Google Identity Services popup uses the public DevConnect web client ID. Register your own JavaScript origin and set `GOOGLE_CLIENT_ID` for another deployment. No Google client secret is required. Set the ID to an empty string to disable the provider.

The API checks Google's ID token, its audience, verified email and a per-browser challenge. Existing password users must confirm their password and select the same email to link Google. Public profiles exclude emails, saved lists and credentials.

The network endpoint lists incoming, sent and skipped requests alongside accepted connections and their latest messages. Only the sender can withdraw a pending invitation or restore a skipped profile. Chat history, message delivery and typing events require an accepted connection.

## Swipe requests

The feed shows one developer at a time. Swiping left creates an `ignored` request and swiping right creates an `interested` request through `POST /request/send/:status/:userID`. A right swipe sends an empty note. The **Add note** action can include an introduction of up to 240 characters.

**Undo** uses the returned request ID with `DELETE /request/:requestID` to restore the passed profile or withdraw a pending invitation. Only the original sender can undo that decision. An accepted request creates a match and unlocks the conversation. The guest demo keeps these changes in memory.

## Deployment

The existing Render build fetches the frontend main branch, builds the client, and runs this service with `SERVE_WEB=true`. That mode uses `/api/health`, serves static assets from `web/dist`, and provides Socket.IO at `/api/socket.io`. Publish the frontend first. Email and scheduled jobs remain disabled on the public instance.
