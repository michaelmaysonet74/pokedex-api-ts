import { describe, expect, test } from "bun:test";
import { eq } from "drizzle-orm";

import db from "../../db";
import { pokemon } from "../../db/schema";
import { CHIKORITA, IVYSAUR } from "../seeds";
import { query } from "../helpers";

// These tests change rows behind the API's back. A cached operation keeps
// returning the old data; an uncached one sees the change. Every test
// restores the database so other test files see the seeded data.

const setEntry = (id: number, entry: string | null) =>
  db.update(pokemon).set({ entry }).where(eq(pokemon.id, id));

describe("caching", () => {
  test("pokemonById serves repeat queries from the cache", async () => {
    const first = await query(`{ pokemonById(id: 152) { entry } }`);
    expect(first.data?.pokemonById.entry).toBe(CHIKORITA.entry);

    try {
      await setEntry(152, "Changed in the database.");

      const second = await query(`{ pokemonById(id: 152) { entry } }`);
      expect(second.data?.pokemonById.entry).toBe(CHIKORITA.entry);
    } finally {
      await setEntry(152, CHIKORITA.entry);
    }
  });

  test("pokemonByName serves repeat queries from the cache", async () => {
    const first = await query(`{ pokemonByName(name: "Ivysaur") { entry } }`);
    expect(first.data?.pokemonByName.entry).toBe(IVYSAUR.entry);

    try {
      await setEntry(2, "Changed in the database.");

      const second = await query(
        `{ pokemonByName(name: "Ivysaur") { entry } }`,
      );
      expect(second.data?.pokemonByName.entry).toBe(IVYSAUR.entry);
    } finally {
      await setEntry(2, IVYSAUR.entry);
    }
  });

  test("pokemonByGeneration serves repeat queries from the cache", async () => {
    const GEN_2 = `{ pokemonByGeneration(generation: 2) { id } }`;

    const first = await query(GEN_2);
    expect(first.data?.pokemonByGeneration).toEqual([{ id: 152 }]);

    try {
      await db
        .insert(pokemon)
        .values({ id: 153, name: "Bayleef", generation: 2 });

      const second = await query(GEN_2);
      expect(second.data?.pokemonByGeneration).toEqual([{ id: 152 }]);
    } finally {
      await db.delete(pokemon).where(eq(pokemon.id, 153));
    }
  });

  // A miss is not cached: cacheResult stores `undefined`, which lru-cache
  // treats as a delete. So a Pokémon added later is found on the next query.
  test("does not cache not-found results", async () => {
    const first = await query(`{ pokemonById(id: 500) { id } }`);
    expect(first.errors).toBeUndefined();
    expect(first.data?.pokemonById).toBeNull();

    try {
      await db.insert(pokemon).values({ id: 500, name: "Latecomer" });

      const second = await query(`{ pokemonById(id: 500) { id name } }`);
      expect(second.errors).toBeUndefined();
      expect(second.data?.pokemonById).toEqual({ id: 500, name: "Latecomer" });
    } finally {
      await db.delete(pokemon).where(eq(pokemon.id, 500));
    }
  });

  test("pokemonById and pokemonByName have separate cache entries", async () => {
    // A temporary row no other test queries, so its cache state is known.
    // Only `entry` is selected, so its missing relations don't matter.
    await db
      .insert(pokemon)
      .values({ id: 600, name: "Temporary", entry: "Original." });

    try {
      // Cache it by ID only, then change it: the name lookup is a miss and
      // reads the changed row, while the ID lookup still hits the cache.
      await query(`{ pokemonById(id: 600) { entry } }`);
      await setEntry(600, "Changed in the database.");

      const byName = await query(
        `{ pokemonByName(name: "Temporary") { entry } }`,
      );
      const byId = await query(`{ pokemonById(id: 600) { entry } }`);

      expect(byName.data?.pokemonByName.entry).toBe("Changed in the database.");
      expect(byId.data?.pokemonById.entry).toBe("Original.");
    } finally {
      await db.delete(pokemon).where(eq(pokemon.id, 600));
    }
  });

  test("listPokemon is not cached", async () => {
    const LIST = `{ listPokemon(limit: 1, offset: 1) { entry } }`;

    const first = await query(LIST);
    expect(first.data?.listPokemon).toEqual([{ entry: IVYSAUR.entry }]);

    try {
      await setEntry(2, "Changed in the database.");

      const second = await query(LIST);
      expect(second.data?.listPokemon).toEqual([
        { entry: "Changed in the database." },
      ]);
    } finally {
      await setEntry(2, IVYSAUR.entry);
    }
  });
});
