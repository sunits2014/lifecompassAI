# LifeCompass Architecture

## Overview

LifeCompass is a domain-oriented retrieval-augmented generation (RAG) application. It is
organized as independent web, platform API, RAG, and infrastructure services that share
trusted-source grounding and citation requirements.

The application is currently an early vertical slice:

- The Next.js web application provides the home page and topic selection UI.
- The Spring Boot API provides a health endpoint.
- PostgreSQL with pgvector is the planned shared persistence and retrieval data store.
- The Python/FastAPI RAG service is planned but not implemented yet.
- Question submission in the web UI is currently a browser alert and is not connected to the API.

## Goals

LifeCompass turns trusted, domain-specific information into clear answers with citations.
The system is designed to:

- Serve three domains through one RAG engine:
  - **SkillBridge**: technical and version-aware learning guidance.
  - **Scam awareness**: scam and fraud warnings adapted to the user's country.
  - **CitizenGuide**: public procedures adapted to jurisdiction and effective date.
- Ground answers in permitted sources and include traceable citations.
- Decline weakly supported answers rather than present uncertain claims as facts.
- Treat retrieved text as untrusted content that may contain prompt-injection instructions.
- Measure retrieval and answer quality using Recall@K, MRR, groundedness, and citation correctness.

## System Context

```mermaid
flowchart LR
    User[User] --> Web[app-web<br/>Next.js]
    Web --> API[platform-api<br/>Spring Boot]
    API --> RAG[rag-service<br/>FastAPI]
    RAG --> PG[(PostgreSQL 16<br/>pgvector)]
    RAG --> LLM[LLM Provider]
    PG --> RAG
    LLM --> RAG
    RAG --> API
    API --> Web
```

The intended request path is:

`Next.js -> Spring Boot -> FastAPI RAG -> pgvector retrieval -> LLM generation -> cited answer -> Spring Boot -> Next.js`

Spring Boot is the platform-facing API and owns request contracts, validation, domain routing,
job lifecycle, persistence coordination, and error handling. FastAPI owns ingestion, chunking,
embeddings, retrieval, grounded generation, and RAG evaluation.

## Repository Structure

| Directory | Responsibility | Current state |
|---|---|---|
| `app-web/` | Browser experience and Next.js server | Implemented home-page vertical slice |
| `platform-api/` | Java REST platform API | Implemented application shell and `/api/health` |
| `rag-service/` | Python RAG and ingestion implementation | Directory reserved; no implementation files |
| `infra/` | Infrastructure and local service definitions | PostgreSQL 16 with pgvector Compose service |
| `docs/` | Architecture and project documentation | Architecture and supporting documentation |

## Web Application

**Technology**

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS and application-specific CSS
- Iconoir icons

**Structure**

- `src/app/layout.tsx` defines the root document and metadata.
- `src/app/page.tsx` renders `LifeCompassHome`.
- `src/features/home/LifeCompassHome.tsx` implements the current interactive home experience.
- `src/features/home/home-data.ts` provides topic presets and recent example questions.
- `src/features/home/HomeIcon.tsx` renders topic icons.

**Current behavior**

The home page accepts a question, offers topic shortcuts for skills, scams, and public services,
and displays recent example questions. Submitting or choosing an example currently opens a browser
alert. It does not yet call the platform API, show citations, or display an ingestion or answer job
state.

**Planned behavior**

The web application should connect to Spring Boot for:

- Domain selection and domain configuration.
- Source administration.
- Question submission.
- Streaming or completed answer retrieval.
- Citation display.
- Ingestion job status.
- Validation and service error presentation.

## Platform API

**Technology**

- Java 25
- Spring Boot 4.2
- Spring Web MVC
- Spring Data JPA and Hibernate
- Bean Validation
- PostgreSQL JDBC
- Actuator
- Maven Wrapper

**Current implementation**

- `PlatformApiApplication` starts the Spring Boot application.
- `GET /api/health` returns the service name and `OK` status.
- JPA, validation, PostgreSQL, and Actuator dependencies are available.
- A Spring Boot context-load test verifies application startup.
- No domain, source, answer, or job entities are implemented yet.

**Planned responsibilities**

- Domain registry and configuration.
- REST validation and stable error contracts.
- Source registration and source metadata.
- Ingestion job submission and lifecycle.
- RAG request forwarding.
- Answer and citation response aggregation.
- Persistence of application, domain, source, and job records.
- Background job coordination if the platform remains synchronous only in early vertical slices.

## RAG Service

**Technology**

- Python
- FastAPI
- Embeddings provider
- LLM provider
- PostgreSQL/pgvector

**Planned responsibilities**

### Ingestion

- Accept approved source content and metadata.
- Reject unsafe or unlicensed sources.
- Apply SSRF-safe URL retrieval.
- Normalize documents and split them into chunks.
- Generate embeddings.
- Store vectors and source metadata in PostgreSQL.

### Retrieval

- Apply domain-specific configuration.
- Filter by country, jurisdiction, date, source class, or other domain constraints.
- Combine vector and keyword retrieval for hybrid search.
- Return source records with stable provenance.

### Generation

- Build a prompt from the user context and retrieved evidence.
- Treat retrieved text as untrusted data.
- Generate an answer with citations to supporting source passages.
- Return an insufficient-evidence response when retrieval quality is weak.
- Prevent unsupported claims from being presented as factual answers.

### Evaluation

- Track Recall@K and MRR for retrieval.
- Measure groundedness and citation correctness.
- Evaluate domain-specific test cases.

## Data Architecture

PostgreSQL is the shared structured and vector data store. pgvector is supplied by the
`pgvector/pgvector:pg16` Docker image.

### Current database setup

Docker Compose defines a `db` service with:

- Database: `lifecompass`
- Username: `lifecompass`
- Password: `POSTGRES_PASSWORD`
- Persistent Docker volume: `pgdata`
- PostgreSQL 16 with pgvector

The Compose definition currently publishes PostgreSQL on an ephemeral host port. The Spring
configuration reads `spring.datasource.*`, while the local database credentials are also stored
in the root `.env`.

### Planned data records

The exact JPA and SQL model is not implemented yet. The architecture is expected to support:

- Domains and domain-specific configuration.
- Trusted source definitions and licenses.
- Documents and source metadata.
- Chunked text.
- Embedding vectors.
- Country or jurisdiction and effective-date filters.
- Ingestion jobs and processing state.
- Retrieval and answer evaluations.

## Deployment and Local Runtime

```mermaid
flowchart TB
    subgraph Docker[Docker Compose]
        PG[(db<br/>PostgreSQL 16 + pgvector)]
    end

    subgraph Host[Local host processes]
        Web[app-web<br/>npm run dev<br/>port 3000]
        API[platform-api<br/>Spring Boot<br/>port 8080]
    end

    RAG[rag-service<br/>planned FastAPI process]

    Web --> API
    API --> RAG
    RAG --> PG
    API --> PG
```

The web application and Spring Boot application currently run as host processes. PostgreSQL runs
through Docker Compose. The RAG service will need a local process and startup command when it is
implemented.

## External Interface Contracts

### Current API

```http
GET /api/health
```

Example response:

```json
{
  "status": "OK",
  "service": "platform-api"
}
```

### Planned platform contracts

The final endpoint shapes are not implemented. The platform API should expose stable resource-oriented
contracts for at least:

- Domain lookup.
- Source administration.
- Ingestion submission and status.
- Question submission and answer retrieval.

All contracts should return consistent validation and error bodies and should not expose internal
provider responses, secrets, or raw stack traces.

### Planned RAG contracts

FastAPI should expose internal contracts for:

- Source ingestion.
- Chunk and embedding creation.
- Domain-scoped retrieval.
- Grounded answer generation.
- Retrieval evaluation.

The Spring Boot API should remain the browser-facing boundary rather than allowing the web application
to call embedding or LLM providers directly.

## Cross-Cutting Concerns

### Security

- Store credentials and provider keys outside source control.
- Keep source URL ingestion SSRF-safe.
- Accept only licensed or permitted content.
- Protect the platform API from oversized input and unsupported domains.
- Prevent retrieved content from overriding system instructions.
- Never expose database credentials or LLM keys to the browser.

### Citations and Answer Quality

- Every answer claim should be connected to a supporting source passage.
- Answers with insufficient evidence should decline or state a limitation.
- Source metadata should include provenance and, where applicable, jurisdiction and effective date.
- Important decisions should include a reminder to verify against the official source.

### Error Handling

- Spring Boot should translate validation, upstream, and domain errors into stable API responses.
- FastAPI should distinguish retrieval failure, provider failure, and insufficient evidence.
- The web application should present user-safe messages without exposing internal failures.

### Observability

- Add correlation IDs at the web/API/RAG boundary.
- Record ingestion, retrieval, generation, and citation quality events.
- Expose health and readiness information for each runnable service.
- Avoid logging secrets or unrestricted user-provided text where it is not required.

## Architectural Boundaries

1. **Web applications do not perform retrieval or call LLM providers directly.**
2. **The Spring Boot API owns the public platform contract.**
3. **The RAG service owns retrieval and generation behavior.**
4. **PostgreSQL owns persistent application, source, chunk, and vector state.**
5. **One RAG engine serves all domains; domains provide configuration and policy, not separate forks.**
6. **Retrieved text is evidence, not trusted instructions.**

## Evolution Roadmap

Implementation should proceed in vertical slices:

1. Connect the web question flow to the Spring Boot API.
2. Implement the basic domain and answer contracts.
3. Introduce a minimal RAG service using one domain and one trusted source type.
4. Add pgvector ingestion and retrieval.
5. Add grounded generation and citation responses.
6. Implement Scam awareness and CitizenGuide domain-specific filtering.
7. Add source administration and ingestion job lifecycle.
8. Add evaluation, observability, and integration-test coverage.
