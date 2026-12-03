
# Node.js Realtime Chat Service

![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?logo=javascript&logoColor=black)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)
![Jest](https://img.shields.io/badge/Testing-Jest-C21325?logo=jest&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

A Node.js messaging backend structured around Clean Architecture and Domain-Driven Design, featuring explicit business rules, REST API components, PostgreSQL persistence, and an experimental WebSocket gateway.

---

## Overview

Node.js Realtime Chat Service explores the design and implementation of a modular messaging backend with a strong separation between business logic, application workflows, infrastructure, and communication interfaces.

The project models users, conversations, participants, and messages through domain entities, aggregate roots, value objects, and domain events.

Its architecture emphasizes maintainability, testability, and independence from external frameworks and persistence technologies.

The current implementation is a development-stage backend prototype.

## Engineering Highlights

- Layered architecture with explicit dependency boundaries.
- Domain-driven modeling of messaging entities and business rules.
- Application use cases independent of HTTP transport.
- REST API components built with Express.
- PostgreSQL persistence through Prisma ORM.
- Repository abstractions with PostgreSQL and in-memory implementations.
- Domain event definitions and aggregate-level event collection.
- Message membership validation and chronological retrieval.
- Standalone WebSocket echo gateway.
- Unit tests and mocked persistence adapter tests.
- Docker-based development and testing configurations.

## Technology Stack

| Category | Technology |
|---|---|
| Runtime | Node.js 22 |
| Language | JavaScript |
| HTTP Framework | Express 5 |
| WebSocket Transport | ws |
| Database | PostgreSQL 16 |
| ORM | Prisma 7 |
| Testing | Jest |
| Containerization | Docker |
| Environment Orchestration | Docker Compose |
| Architecture | Clean Architecture |
| Domain Modeling | Domain-Driven Design |

## System Architecture

The codebase is organized into four architectural layers.

```mermaid
flowchart TB
    Client["HTTP Client"]

    subgraph Presentation
        Routes["Express Routes"]
        Validation["Request Validation"]
        Controllers["Controllers"]
        Serializers["Serializers"]
    end

    subgraph Application
        UseCases["Application Use Cases"]
        EventPort["Event Bus Port"]
    end

    subgraph Domain
        Entities["Entities and Aggregates"]
        ValueObjects["Value Objects"]
        Rules["Business Rules"]
        Events["Domain Events"]
        Ports["Repository Interfaces"]
    end

    subgraph Infrastructure
        Memory["In-Memory Repositories"]
        Postgres["PostgreSQL Repositories"]
        Prisma["Prisma ORM"]
        Database[("PostgreSQL")]
    end

    Client --> Routes
    Routes --> Validation
    Validation --> Controllers
    Controllers --> UseCases
    Controllers --> Serializers

    UseCases --> Entities
    UseCases --> Ports
    UseCases --> EventPort

    Entities --> ValueObjects
    Entities --> Rules
    Entities --> Events

    Memory -. implements .-> Ports
    Postgres -. implements .-> Ports
    Postgres --> Prisma
    Prisma --> Database
```

### Domain Layer

Contains the core business model and domain-specific behavior.

Responsibilities include:

- Entity identity and lifecycle.
- Conversation membership.
- Message content validation.
- Domain-specific errors.
- Aggregate-level event collection.
- Repository contracts.

The domain layer does not directly depend on Express, Prisma, PostgreSQL, or WebSocket transport.

### Application Layer

Coordinates domain operations through explicit use cases.

| Use Case | Responsibility |
|---|---|
| `CreateUserUseCase` | User creation |
| `CreateConversationUseCase` | Conversation creation |
| `GetConversationMessagesUseCase` | Message retrieval |
| `SendMessageUseCase` | Message validation and persistence |

Application services receive repository dependencies through their constructors, allowing persistence implementations to be substituted during testing.

### Infrastructure Layer

Provides concrete implementations of persistence abstractions.

Two repository families are available:

- In-memory repositories.
- PostgreSQL repositories backed by Prisma.

This separation allows domain and application logic to be exercised without requiring a running database for every test.

### Presentation Layer

Exposes application functionality through HTTP components.

Responsibilities include:

- Request routing.
- Input validation.
- Controller-level orchestration.
- Response serialization.
- HTTP error mapping.

A standalone WebSocket gateway is also included as a transport-level prototype.

## Domain Model

```mermaid
classDiagram
    class AggregateRoot {
        +addEvent(event)
        +pullEvents()
    }

    class User {
        +id
        +username
        +email
        +createdAt
    }

    class Conversation {
        +id
        +title
        +createdAt
        +participants
        +addParticipant(userId)
        +removeParticipant(userId)
        +hasParticipant(userId)
        +validateParticipants()
    }

    class Participant {
        +userId
    }

    class Message {
        +id
        +conversationId
        +senderId
        +content
        +createdAt
        +deliveredAt
        +readAt
        +markDelivered()
        +markRead()
        +isRead()
    }

    AggregateRoot <|-- Conversation
    AggregateRoot <|-- Message

    Conversation "1" *-- "0..*" Participant
    Participant --> User
    Conversation "1" -- "0..*" Message
    Message --> User : sender
```

### Entities

| Entity | Responsibility |
|---|---|
| User | Represents a messaging user |
| Conversation | Encapsulates conversation membership and behavior |
| Participant | Represents membership within a conversation |
| Message | Encapsulates message content, identity, and lifecycle state |

### Value Objects

Domain identifiers and timestamps are represented through dedicated value objects.

- `UserId`
- `ConversationId`
- `MessageId`
- `Timestamp`

Value objects encapsulate identity representation, validation, and comparison behavior.

### Business Rules

The domain model includes explicit rules for:

- Preventing duplicate conversation participants.
- Preventing removal of the final participant.
- Validating minimum conversation membership through an explicit domain method.
- Rejecting empty message content.
- Validating sender membership before message persistence.
- Representing message delivery and read timestamps.

Business rules are implemented independently of the HTTP and persistence layers.

## Message Processing

The `SendMessageUseCase` coordinates conversation lookup, sender membership validation, message construction, and persistence.

```mermaid
sequenceDiagram
    participant App as Application Use Case
    participant CR as Conversation Repository
    participant Domain as Domain Model
    participant MR as Message Repository

    App->>CR: Find conversation
    CR-->>App: Conversation

    App->>Domain: Validate sender membership

    alt Conversation missing or sender not a participant
        Domain-->>App: Business rule error
    else Valid sender
        App->>Domain: Construct message
        App->>MR: Save message
        MR-->>App: Persisted message
    end
```

This separation keeps messaging rules outside transport-specific controllers and database adapters.

## Domain Events

The domain includes event definitions for messaging and conversation activity.

| Event | Domain Meaning |
|---|---|
| `ConversationCreated` | Conversation creation |
| `MessageSent` | Message creation |
| `MessageDelivered` | Message delivery |
| `MessageRead` | Message read |
| `UserConnected` | User connection |
| `UserTyping` | User typing activity |

Aggregate roots provide mechanisms for collecting and retrieving domain events.

The application layer defines an event bus abstraction.

Event definitions describe domain concepts; they do not imply that every event is currently emitted, transported, or consumed by the running application.

## Persistence

PostgreSQL is the relational persistence backend, accessed through Prisma ORM.

The schema represents users, conversations, participants, and messages.

```mermaid
erDiagram
    USER ||--o{ PARTICIPANT : joins
    CONVERSATION ||--o{ PARTICIPANT : contains
    USER ||--o{ MESSAGE : sends
    CONVERSATION ||--o{ MESSAGE : contains

    USER {
        string id PK
        string username
        string email UK
        datetime createdAt
    }

    CONVERSATION {
        string id PK
        string title
        datetime createdAt
    }

    PARTICIPANT {
        string id PK
        string userId FK
        string conversationId FK
    }

    MESSAGE {
        string id PK
        string conversationId FK
        string senderId FK
        string content
        datetime createdAt
        datetime deliveredAt
        datetime readAt
    }
```

The persistence model includes:

- UUID-based primary keys.
- Unique user email addresses.
- Foreign key relationships.
- A composite uniqueness constraint on conversation membership.
- Chronological message retrieval.

Repository implementations translate persistence records into domain entities, keeping ORM-specific representations outside the core business model.

## HTTP API

The Express routing layer defines the following HTTP endpoints.

Base path:

```text
/api
```

| Method | Endpoint | Responsibility |
|---|---|---|
| POST | `/api/users` | Create a user |
| POST | `/api/conversations` | Create a conversation |
| POST | `/api/messages` | Submit a message |
| GET | `/api/conversations/:conversationId/messages` | Retrieve conversation messages |

The HTTP layer includes request validators, controllers, serializers, and centralized error handling.

These endpoints describe the current routing surface. Some controller and use-case integration paths are incomplete in the current revision, so the table is not a verified end-to-end API contract.

## WebSocket Gateway

The repository includes a standalone WebSocket gateway implemented with the `ws` library.

The gateway supports:

- Accepting WebSocket connections.
- Receiving client messages.
- Returning JSON-encoded echo responses.
- Logging connection and disconnection events.

The default WebSocket port is `8080`.

Example response:

```json
{
  "event": "ECHO",
  "data": "Hello"
}
```

The gateway operates independently of the HTTP server and currently serves as a transport-level demonstration rather than an integrated message delivery system.

## Project Structure

```text
node-realtime-chat-service/
├── docker/
│   ├── Dockerfile
│   ├── docker-compose.yml
│   ├── docker-compose.test.yml
│   └── entrypoints/
├── docs/
│   ├── architecture/
│   ├── domain/
│   └── events/
├── prisma/
│   └── schema.prisma
├── src/
│   ├── domain/
│   │   ├── aggregates/
│   │   ├── entities/
│   │   ├── errors/
│   │   ├── events/
│   │   ├── repositories/
│   │   └── value-objects/
│   ├── application/
│   │   ├── ports/
│   │   └── use-cases/
│   ├── infrastructure/
│   │   ├── database/
│   │   ├── redis/
│   │   └── repositories/
│   │       ├── in-memory/
│   │       └── postgres/
│   └── presentation/
│       ├── http/
│       ├── serializers/
│       └── websocket/
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   ├── fixtures/
│   └── utils/
├── jest.config.js
├── package.json
├── package-lock.json
└── prisma.config.ts
```

## Local Development

### Prerequisites

- Node.js 22 compatible with Prisma 7.
- npm.
- PostgreSQL 16.
- Docker and Docker Compose for container-based environments.

### Clone the Repository

```bash
git clone https://github.com/Endershade98/node-realtime-chat-service.git

cd node-realtime-chat-service

npm ci
```

### Database Configuration

Start the PostgreSQL development container:

```bash
docker compose -f docker/docker-compose.yml up -d postgres
```

Create a local `.env` file:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:55432/realtime_chat_db
PORT=3000
WS_PORT=8080
```

These credentials are intended for local development only.

Initialize the local database schema and generate the Prisma client:

```bash
npx prisma db push

npm run prisma:generate
```

The current repository contains the Prisma schema but does not include committed migration files. The `db push` command is therefore suitable for initializing a disposable local development database.

### HTTP Server

```bash
npm run dev
```

Default address:

```text
http://localhost:3000/api
```

Alternatively:

```bash
npm start
```

### Standalone WebSocket Gateway

```bash
node src/presentation/websocket/websocket.gateway.js
```

Default address:

```text
ws://localhost:8080
```

### Prisma Studio

```bash
npm run prisma:studio
```

Prisma Studio provides a local interface for inspecting persisted database records.

## Docker Environment

The repository contains Docker configurations for development and testing.

| Component | Configuration |
|---|---|
| Application runtime | Node.js 22 Alpine |
| Development database | PostgreSQL 16 Alpine |
| Test database | Dedicated PostgreSQL container |
| Database persistence | Docker volumes |
| Application port | 3000 |
| Development database port | 55432 |
| WebSocket gateway port | 8080 |

The Compose configurations describe the containerized environment. The local development procedure above does not depend on the complete application image build or automatic migration execution.

## Testing

The project uses Jest to exercise domain behavior, application use cases, and persistence adapters.

### Unit Tests

Cover areas including:

- Aggregate root behavior.
- User and conversation entities.
- Participant membership.
- Message validation and lifecycle state.
- Value objects.
- Application use cases.
- In-memory repositories.

Run the unit test directory:

```bash
npm test -- tests/unit
```

### Persistence Adapter Tests

PostgreSQL repository tests use mocked Prisma clients to verify repository behavior and persistence interactions.

```bash
npm test -- tests/integration
```

These tests do not establish integration correctness against a live PostgreSQL database.

### Full Test Suite

```bash
npm test
```

### Coverage

```bash
npm run test:coverage
```

### Watch Mode

```bash
npm run test:watch
```

The repository also contains an E2E test directory with placeholder test cases. Its presence does not constitute end-to-end validation.

## Architectural Considerations

### Dependency Inversion

Application use cases depend on repository abstractions and injected dependencies rather than directly constructing database clients.

### Separation of Concerns

HTTP request handling, domain behavior, application orchestration, and persistence are represented by distinct modules.

### Testability

In-memory repositories and mocked persistence adapters allow isolated testing of business behavior without requiring external infrastructure for every test.

### Domain Integrity

Domain entities and value objects encapsulate validation and business rules instead of relying exclusively on database constraints or HTTP request validation.

### Transport Independence

Messaging behavior is represented independently of the communication transport, allowing application logic to remain separate from HTTP and WebSocket concerns.

## Technical Documentation

Additional documentation is available in the repository.

| Document | Subject |
|---|---|
| [Clean Architecture](docs/architecture/clean-architecture.md) | Architectural boundaries |
| [System Design](docs/architecture/system-design.md) | System-level design |
| [Domain Model](docs/domain/domain-model.md) | Domain concepts |
| [Event Contracts](docs/events/contract.md) | Event definitions |
| [Realtime Events](docs/events/realtime-events.md) | Messaging event specifications |
| [WebSocket Gateway](docs/events/websocket-gateway.md) | WebSocket design |

The documentation includes architectural specifications that should be distinguished from currently executable behavior.

## Current Implementation Scope

The repository contains a layered messaging backend prototype with domain entities, application use cases, persistence adapters, HTTP components, and a standalone WebSocket gateway.

The current HTTP composition uses a no-op event bus for message processing. WebSocket communication is not connected to persisted conversation messages.

Authentication and authorization are not enforced by the current HTTP interface.

The application should therefore be evaluated as a local engineering prototype, not as a production-ready messaging platform.

## License

Distributed under the MIT License.

See [LICENSE](LICENSE) for details.
