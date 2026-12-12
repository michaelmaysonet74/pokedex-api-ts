import { describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";

import db from "../../db";
import { pokemon } from "../../db/schema";
import { POKEMON_FIELDS, query } from "../helpers";

const POKEMON_BY_GENERATION = `
  query ($generation: Int!) {
    pokemonByGeneration(generation: $generation) { ${POKEMON_FIELDS} }
  }
`;

const POKEMON_BY_ID = `
  query ($id: Int!) {
    pokemonById(id: $id) { ${POKEMON_FIELDS} }
  }
`;

// Generations 7–9 have no seeded Pokémon. Tests that insert temporary rows
// use one each, since a generation's result is cached after its first query.

describe("pokemonByGeneration", () => {
  test("returns every Pokémon in the generation", async () => {
    const res = await query(POKEMON_BY_GENERATION, { generation: 1 });

    expect(res.errors).toBeUndefined();
    expect(
      res.data?.pokemonByGeneration.map((p: { name: string }) => p.name),
    ).toEqual(["Bulbasaur", "Ivysaur", "Venusaur"]);
  });

  test("returns the same fields as pokemonById for each Pokémon", async () => {
    const res = await query(POKEMON_BY_GENERATION, { generation: 1 });
    const byId = await Promise.all(
      [1, 2, 3].map(async (id) => (await query(POKEMON_BY_ID, { id })).data),
    );

    expect(res.data?.pokemonByGeneration).toEqual(
      byId.map((d) => d?.pokemonById),
    );
  });

  test("only includes Pokémon from that generation", async () => {
    const res = await query(`{ pokemonByGeneration(generation: 2) { id } }`);

    expect(res.data?.pokemonByGeneration).toEqual([{ id: 152 }]);
  });

  test("sorts by ID, not by insertion order", async () => {
    try {
      await db.insert(pokemon).values([
        { id: 702, name: "Second", generation: 7 },
        { id: 701, name: "First", generation: 7 },
      ]);

      const res = await query(`{ pokemonByGeneration(generation: 7) { id } }`);
      expect(res.data?.pokemonByGeneration).toEqual([{ id: 701 }, { id: 702 }]);
    } finally {
      await db.delete(pokemon).where(eq(pokemon.generation, 7));
    }
  });

  // No validation on the number: anything without Pokémon gives [].
  test.each([6, 0, -1])(
    "returns an empty list for generation %p",
    async (generation) => {
      const res = await query(POKEMON_BY_GENERATION, { generation });

      expect(res.errors).toBeUndefined();
      expect(res.data?.pokemonByGeneration).toEqual([]);
    },
  );

  // Pins current behavior: the list is [Pokemon!]! and the query field is
  // non-null too, so one Pokémon missing required data nulls the entire
  // response (`data: null`), not just that Pokémon. The message is masked.
  test("one Pokémon missing required data nulls the whole response", async () => {
    try {
      await db.insert(pokemon).values([
        { id: 801, name: "Complete enough", category: "Test", generation: 8 },
        { id: 802, name: "Missing category", generation: 8 },
      ]);

      const res = await query(
        `{ pokemonByGeneration(generation: 8) { id category } }`,
      );

      expect(res.data).toBeNull();
      expect(res.errors).toHaveLength(1);
      expect(res.errors?.[0].message).toBe("Unexpected error.");
      expect(res.errors?.[0].path).toEqual([
        "pokemonByGeneration",
        1,
        "category",
      ]);
    } finally {
      await db.delete(pokemon).where(eq(pokemon.generation, 8));
    }
  });

  describe("validation", () => {
    test("rejects a missing generation argument", async () => {
      const res = await query(`{ pokemonByGeneration { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain(
        'argument "generation" of type "Int!" is required',
      );
    });

    test("rejects a non-integer generation", async () => {
      const res = await query(
        `{ pokemonByGeneration(generation: "1") { id } }`,
      );

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain("Int cannot represent");
    });

    test("rejects a null generation", async () => {
      const res = await query(POKEMON_BY_GENERATION, { generation: null });

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain(
        'Variable "$generation" of non-null type "Int!" must not be null',
      );
    });
  });
});
