# LifeCompass Engineering Lab

A hands-on learning project. I'm building real Java 21/Spring Boot and React skills on top of
what I already know from Node.js and Angular, and learning Python RAG along the way.
It isn't a product. It's a working system built in vertical slices.

## What it is
- **app-web**: React + Next.js (App Router, TypeScript, TanStack Query). Domain selector, source admin, ask/chat screen with citations, ingestion job status.
- **platform-api**: Java 21 + Spring Boot. REST contract, validation, JPA/Hibernate, Flyway, domain registry, job lifecycle, error handling, integration tests with Testcontainers.
- **rag-service**: Python + FastAPI. Ingestion, chunking, embeddings, pgvector retrieval, hybrid search, grounded generation, evaluation.
- **infra**: Docker Compose with PostgreSQL 16 + pgvector.

**Request flow:** React → Spring Boot → FastAPI RAG → pgvector → LLM → cited answer → back through Java to React.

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