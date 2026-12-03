# REST & SSE API Reference

## Endpoints

### 1. Initiate Search
- **Method**: `POST`
- **URL**: `/api/search`
- **Request Body**:
  ```json
  {
    "type": "username",
    "query": "john_doe"
  }
  ```
- **Response**:
  ```json
  {
    "searchId": "s_xyz123",
    "status": "started"
  }
  ```

### 2. Live SSE Results Stream
- **Method**: `GET`
- **URL**: `/api/search/:id/events`
- **Stream Events**:
  - `search_started`: Emitted when queue worker starts.
  - `platform_started`: Emitted when an individual platform query begins.
  - `platform_result`: Emitted immediately when an individual platform returns a result.
  - `search_completed`: Emitted when all platforms have resolved or timed out.
  - `search_cancelled`: Emitted if the client cancels the in-flight query.

### 3. Cancel Search
- **Method**: `DELETE`
- **URL**: `/api/search/:id`

### 4. Export Results
- **Method**: `GET`
- **URL**: `/api/search/:id/export?format=json|csv`

### 5. Authentication
- `POST /api/auth/register` — Register a new account
- `POST /api/auth/login` — Sign in and obtain JWT cookie
- `POST /api/auth/logout` — Clear session
- `GET /api/auth/me` — Current user profile
