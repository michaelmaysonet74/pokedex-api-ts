import { describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";

import db from "../../db";
import { pokemon } from "../../db/schema";
import { POKEMON_FIELDS, query } from "../helpers";
import { INCOMPLETE_ID } from "../seeds";

// The seeded IDs, in order. INCOMPLETE_ID is the Pokémon missing required data.
const ALL_IDS = [1, 2, 3, 152, INCOMPLETE_ID];

const LIST_IDS = `
  query ($limit: Int, $offset: Int) {
    listPokemon(limit: $limit, offset: $offset) { id }
  }
`;

const listIds = async (variables: {
  limit?: number | null;
  offset?: number | null;
}) => {
  const res = await query(LIST_IDS, variables);
  expect(res.errors).toBeUndefined();
  return res.data?.listPokemon.map((p: { id: number }) => p.id);
};

describe("listPokemon", () => {
  test("returns every Pokémon, sorted by ID, when no arguments are given", async () => {
    expect(await listIds({})).toEqual(ALL_IDS);
  });

  test("returns the same fields as pokemonById for each Pokémon", async () => {
    const res = await query(`{ listPokemon(limit: 4) { ${POKEMON_FIELDS} } }`);
    const byId = await Promise.all(
      [1, 2, 3, 152].map(
        async (id) =>
          (await query(`{ pokemonById(id: ${id}) { ${POKEMON_FIELDS} } }`)).data
            ?.pokemonById,
      ),
    );

    expect(res.errors).toBeUndefined();
    expect(res.data?.listPokemon).toEqual(byId);
  });

  test("sorts by ID, not by insertion order", async () => {
    try {
      await db.insert(pokemon).values({ id: 100, name: "Inserted last" });

      expect(await listIds({})).toEqual([1, 2, 3, 100, 152, INCOMPLETE_ID]);
    } finally {
      await db.delete(pokemon).where(eq(pokemon.id, 100));
    }
  });

  describe("pagination", () => {
    test("limit returns the first N", async () => {
      expect(await listIds({ limit: 2 })).toEqual([1, 2]);
    });

    test("offset skips the first N", async () => {
      expect(await listIds({ offset: 2 })).toEqual([3, 152, INCOMPLETE_ID]);
    });

    test("limit and offset together return a page", async () => {
      expect(await listIds({ limit: 2, offset: 1 })).toEqual([2, 3]);
    });

    test("a limit larger than the table returns everything", async () => {
      expect(await listIds({ limit: 100 })).toEqual(ALL_IDS);
    });

    test("an offset past the end returns an empty list", async () => {
      expect(await listIds({ offset: 100 })).toEqual([]);
    });

    test("limit 0 returns an empty list", async () => {
      expect(await listIds({ limit: 0 })).toEqual([]);
    });

    test("offset 0 returns everything", async () => {
      expect(await listIds({ offset: 0 })).toEqual(ALL_IDS);
    });

    test("explicit nulls behave like omitted arguments", async () => {
      expect(await listIds({ limit: null, offset: null })).toEqual(ALL_IDS);
    });
  });

  // Pins current behavior. Unlike the REST endpoint, which rejects negative
  // values with 400, GraphQL passes them through unchecked.
  describe("negative values", () => {
    test("a negative limit is ignored and returns everything", async () => {
      // Drizzle drops a negative limit instead of sending it to Postgres.
      expect(await listIds({ limit: -1 })).toEqual(ALL_IDS);
    });

    test("a negative offset fails with a masked error", async () => {
      // Drizzle sends it; Postgres rejects "OFFSET must not be negative".
      const res = await query(LIST_IDS, { offset: -1 });

      expect(res.data).toBeNull();
      expect(res.errors).toHaveLength(1);
      expect(res.errors?.[0].message).toBe("Unexpected error.");
      expect(res.errors?.[0].path).toEqual(["listPokemon"]);
    });
  });

  // Pins current behavior: as with pokemonByGeneration, one Pokémon missing
  // required data (INCOMPLETE_ID) nulls the entire response, so an unpaginated query
  // asking for `category` fails.
  test("one Pokémon missing required data nulls the whole response", async () => {
    const res = await query(`{ listPokemon { id category } }`);

    expect(res.data).toBeNull();
    expect(res.errors).toHaveLength(1);
    expect(res.errors?.[0].message).toBe("Unexpected error.");
    expect(res.errors?.[0].path).toEqual(["listPokemon", 4, "category"]);
  });

  describe("validation", () => {
    test("rejects a non-integer limit", async () => {
      const res = await query(`{ listPokemon(limit: "2") { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain("Int cannot represent");
    });

    test("rejects a non-integer offset", async () => {
      const res = await query(`{ listPokemon(offset: 1.5) { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain("Int cannot represent");
    });
  });
});
