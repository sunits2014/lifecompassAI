# LifeCompass Engineering Lab

A hands-on learning project. I'm building real Java 25/Spring Boot and React skills on top of
what I already know from Node.js and Angular, and learning Python RAG along the way.
It isn't a product. It's a working system built in vertical slices.

## What it is
- **app-web**: React + Next.js (App Router, TypeScript, TanStack Query). Domain selector, source admin, ask/chat screen with citations, ingestion job status.
- **platform-api**: Java 25 + Spring Boot. REST contract, validation, JPA/Hibernate, Flyway, domain registry, job lifecycle, error handling, integration tests with Testcontainers.
- **rag-service**: Python + FastAPI. Ingestion, chunking, embeddings, pgvector retrieval, hybrid search, grounded generation, evaluation.
- **infra**: Docker Compose with PostgreSQL 16 + pgvector. RabbitMQ (request queue) and Redis (answer cache) are planned.
- **app-mobile (planned)**: Flutter app for Android and iOS on the same platform API.

**Planned request flow:**
- **Cached:** React → Spring Boot → Redis → cited answer back to React.
- **Not cached:** React → Spring Boot → RabbitMQ, and React receives an answer ID. A Spring Boot consumer then calls FastAPI RAG → pgvector → LLM and stores the cited answer. React polls until it is ready.

## App goal
LifeCompass aims to help people make informed decisions by turning trusted, domain-specific
information into clear answers grounded in the original sources.

The app must answer each question with relevant citations, reflect the user's context such as
country or jurisdiction, and decline to answer when the available evidence is weak or incomplete.
Its three target domains are technical skill guidance, scam and fraud awareness, and public-service
procedures. The shared goal is to provide useful, measurable, and trustworthy guidance without
presenting unsupported claims as facts.

## One engine, three domains
The same RAG engine serves three domains. Each domain gets its own configuration, not a fork of the engine:
- **SkillBridge**: version-aware technical docs and concept mappings (for example, NestJS DI vs Spring DI)
- **Scam awareness**: recent advisories from trusted sources, filtered by country
- **CitizenGuide**: official procedures filtered by jurisdiction and effective date

## Principles
- Build vertical slices first; add abstractions only after two implementations need them
- Every answer cites its sources, and the service declines to answer when the evidence is weak
- Retrieved text is treated as untrusted data, which defends against prompt injection
- Only licensed or permitted sources; SSRF-safe ingestion; no secrets in Git
- Retrieval is measured with Recall@K, MRR, groundedness and citation correctness

## Prerequisites
- Docker Desktop with Docker Compose
- Java 25
- Node.js 20 or newer and npm
- Python 3.11 or newer (for the RAG service when implemented)

Create a root `.env` file containing the database password:

```dotenv
POSTGRES_PASSWORD=change-me
```

Do not commit real passwords or API keys.

## Start the services

Run the following commands from the repository root.

### 1. PostgreSQL with pgvector

```powershell
docker compose --env-file .env -f infra/compose.yml up -d db
docker compose -f infra/compose.yml port db 5432
```

The second command prints the host port mapped to PostgreSQL. The database is named
`lifecompass`, and the username is `lifecompass`.

Stop the database with:

```powershell
docker compose -f infra/compose.yml down
```

### 2. Spring Boot platform API

Open a second PowerShell terminal and set the database environment variables:

```powershell
$env:POSTGRES_PASSWORD="change-me"
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:<host-port>/lifecompass"

cd platform-api
.\mvnw.cmd spring-boot:run
```

Replace `<host-port>` with the host port printed by `docker compose port db 5432`.
The API starts on Spring Boot's default port `8080`.

- Health check: http://localhost:8080/api/health
- Maven wrapper alternative: `.\mvnw.cmd spring-boot:run`

Stop the API with `Ctrl+C`.

### 3. Next.js web application

Open a third terminal:

```powershell
cd app-web
npm install
npm run dev
```

Open http://localhost:3000.

### 4. Python RAG service

The `rag-service/` directory is currently reserved for the Python + FastAPI implementation.
It does not yet contain a dependency manifest or an application entry point, so there is no
working RAG start command yet. It will be added here when the service is implemented.

## Run all currently available services

After configuring `.env`, use three terminals:

```powershell
# Terminal 1: PostgreSQL
docker compose --env-file .env -f infra/compose.yml up -d db
```

```powershell
# Terminal 2: Platform API
$env:POSTGRES_PASSWORD="change-me"
$env:SPRING_DATASOURCE_URL="jdbc:postgresql://127.0.0.1:<host-port>/lifecompass"
cd platform-api
.\mvnw.cmd spring-boot:run
```

```powershell
# Terminal 3: Web application
cd app-web
npm run dev
```

## Documentation

- [Web and platform architecture](docs/web-app-architecture.md)
- [Mobile architecture](docs/mobile_app_architecture.md)