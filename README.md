# pokedex-api-ts

Microservice for fetching Pokémon data, with a REST API and a GraphQL API backed by PostgreSQL.

## Getting Started

### Prerequisites

- [Bun](https://bun.sh)
- A PostgreSQL database with the Pokédex tables (see `src/db/schema.ts`)

### Configuration

| Variable       | Required | Default | Description                  |
| -------------- | -------- | ------- | ---------------------------- |
| `DATABASE_URL` | Yes      | —       | PostgreSQL connection string |
| `PORT`         | No       | `8080`  | Port the server listens on   |

Bun loads a `.env` file automatically:

```sh
DATABASE_URL=postgres://user:password@host:5432/database
```

### Usage

Install dependencies:

```sh
bun install
```

Start the server (with hot reload):

```sh
bun run dev
```

The application will start on http://localhost:8080.

#### Docker

If you prefer to run this service in a Docker container, you can do so by following these steps:

Build the Docker image:

```sh
docker build -t pokedex_api .
```

Run the Docker container:

```sh
docker run -p 8080:8080 -e DATABASE_URL="postgres://..." pokedex_api
```

## REST API

All endpoints are under `/api/v1/pokemon` and return JSON.

| Method | URL                                                  | Description                                     |
| ------ | ---------------------------------------------------- | ----------------------------------------------- |
| `GET`  | `/api/v1/pokemon/{id}`                               | Fetches a Pokémon by its ID                     |
| `GET`  | `/api/v1/pokemon?name={name}`                        | Fetches a Pokémon by its name                   |
| `GET`  | `/api/v1/pokemon/generation/{generation}`            | Lists all Pokémon in a generation               |
| `GET`  | `/api/v1/pokemon/list?limit={limit}&offset={offset}` | Lists Pokémon, paginated (both params optional) |

Errors:

- `400` — invalid ID, generation, `limit` or `offset` (non-numeric or negative), or a missing `name`
- `404` — no Pokémon matches the ID or name

### Example Requests

- Fetch Pokémon by ID:

  `curl "http://localhost:8080/api/v1/pokemon/25"`

- Fetch Pokémon by name:

  `curl "http://localhost:8080/api/v1/pokemon?name=Pikachu"`

- List all Pokémon in generation 1:

  `curl "http://localhost:8080/api/v1/pokemon/generation/1"`

- List 20 Pokémon, skipping the first 40:

  `curl "http://localhost:8080/api/v1/pokemon/list?limit=20&offset=40"`

## GraphQL API

- URL: `/graphql`
- Method: `POST`
- Queries deeper than 5 levels are rejected.
- There is no GraphiQL UI.

### Queries

```graphql
type Query {
  pokemonById(id: Int!): Pokemon
  pokemonByName(name: String!): Pokemon
  pokemonByGeneration(generation: Int!): [Pokemon!]!
  listPokemon(limit: Int, offset: Int): [Pokemon!]!
}
```

A `Pokemon` has these fields: `id`, `name`, `abilities`, `baseStats`, `category`, `entry`, `evolution`, `generation`, `measurement`, `sprite`, `types`, `immunities`, `resistances` and `weaknesses`. The full schema is in `src/gql/schema.ts`.

### Example GraphQL Queries

- Query Pokémon by ID:

```graphql
query {
  pokemonById(id: 25) {
    id
    name
    types
    baseStats {
      hp
      speed
    }
  }
}
```

- Query Pokémon by name:

```graphql
query {
  pokemonByName(name: "Pikachu") {
    id
    name
    evolution {
      from {
        name
      }
      to {
        name
      }
    }
  }
}
```

- List all Pokémon in a generation:

```graphql
query {
  pokemonByGeneration(generation: 1) {
    id
    name
  }
}
```

- List Pokémon with pagination:

```graphql
query {
  listPokemon(limit: 20, offset: 40) {
    id
    name
  }
}
```

Example request with `curl`:

```sh
curl -X POST "http://localhost:8080/graphql" \
  -H "Content-Type: application/json" \
  -d '{"query": "{ pokemonById(id: 25) { id name types } }"}'
```

## Caching

Lookups by ID, by name and by generation are cached in memory (LRU, up to 2050 entries, 1-hour TTL), so repeated requests don't hit the database. The paginated list (`/list` and `listPokemon`) is not cached.
