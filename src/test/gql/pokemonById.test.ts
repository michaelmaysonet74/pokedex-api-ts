import { describe, expect, test } from "bun:test";

import { POKEMON_FIELDS, query } from "../helpers";
import { BULBASAUR } from "../seeds";

const POKEMON_BY_ID = `
  query ($id: Int!) {
    pokemonById(id: $id) { ${POKEMON_FIELDS} }
  }
`;

describe("pokemonById", () => {
  test("returns every field of the Pokémon", async () => {
    const res = await query(POKEMON_BY_ID, { id: 1 });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pokemonById).toEqual({
      id: 1,
      name: "Bulbasaur",
      category: BULBASAUR.category,
      entry: BULBASAUR.entry,
      generation: 1,
      sprite: BULBASAUR.sprite,
      types: ["Grass", "Poison"],
      immunities: [],
      resistances: ["Water", "Electric", "Grass", "Fighting", "Fairy"],
      weaknesses: ["Fire", "Ice", "Flying", "Psychic"],
      abilities: [
        {
          name: "Overgrow",
          effect: "Powers up Grass-type moves when the Pokémon's HP is low.",
          isHidden: false,
        },
        {
          name: "Chlorophyll",
          effect: "Boosts the Pokémon's Speed stat in harsh sunlight.",
          isHidden: true,
        },
      ],
      baseStats: {
        hp: 45,
        attack: 49,
        defense: 49,
        specialAttack: 65,
        specialDefense: 65,
        speed: 45,
        total: 318,
      },
      evolution: {
        from: null,
        to: [{ id: "2", name: "Ivysaur" }],
      },
      measurement: { height: "0.7 m", weight: "6.9 kg" },
    });
  });

  test("returns null when no Pokémon has the ID", async () => {
    const res = await query(POKEMON_BY_ID, { id: 404 });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pokemonById).toBeNull();
  });

  test("computes baseStats.total as the sum of the six stats", async () => {
    const res = await query(`{ pokemonById(id: 3) { baseStats { total } } }`);

    expect(res.data?.pokemonById.baseStats.total).toBe(525);
  });

  describe("evolution", () => {
    test("first stage has a null `from`", async () => {
      const res = await query(
        `{ pokemonById(id: 1) { evolution { from { id name } to { id name } } } }`,
      );

      expect(res.data?.pokemonById.evolution).toEqual({
        from: null,
        to: [{ id: "2", name: "Ivysaur" }],
      });
    });

    test("middle stage has both `from` and `to`", async () => {
      const res = await query(
        `{ pokemonById(id: 2) { evolution { from { id name } to { id name } } } }`,
      );

      expect(res.data?.pokemonById.evolution).toEqual({
        from: { id: "1", name: "Bulbasaur" },
        to: [{ id: "3", name: "Venusaur" }],
      });
    });

    test("final stage has a null `to`", async () => {
      const res = await query(
        `{ pokemonById(id: 3) { evolution { from { id name } to { id name } } } }`,
      );

      expect(res.data?.pokemonById.evolution).toEqual({
        from: { id: "2", name: "Ivysaur" },
        to: null,
      });
    });
  });

  test("returns abilities in insertion order, including hidden ones", async () => {
    const res = await query(
      `{ pokemonById(id: 1) { abilities { name isHidden } } }`,
    );

    expect(res.data?.pokemonById.abilities).toEqual([
      { name: "Overgrow", isHidden: false },
      { name: "Chlorophyll", isHidden: true },
    ]);
  });

  test("returns the same result when queried twice (cached)", async () => {
    const first = await query(POKEMON_BY_ID, { id: 152 });
    const second = await query(POKEMON_BY_ID, { id: 152 });

    expect(first.data?.pokemonById.name).toBe("Chikorita");
    expect(second).toEqual(first);
  });

  // Pins current behavior: a row missing non-null fields (here baseStats,
  // evolution, measurement, category...) makes the whole Pokémon null, with
  // errors, because GraphQL propagates the null up to the nullable field.
  // Yoga masks the real message ("Cannot return null for non-nullable field
  // Pokemon.category.") as "Unexpected error." and logs it server-side.
  test("returns null with a masked error when required data is missing", async () => {
    const res = await query(POKEMON_BY_ID, { id: 999 });

    expect(res.data?.pokemonById).toBeNull();
    expect(res.errors).toHaveLength(1);
    expect(res.errors?.[0].message).toBe("Unexpected error.");
    expect(res.errors?.[0].path).toEqual(["pokemonById", "category"]);
  });

  describe("validation", () => {
    test("rejects a missing id argument", async () => {
      const res = await query(`{ pokemonById { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain(
        'argument "id" of type "Int!" is required',
      );
    });

    test("rejects a non-integer id", async () => {
      const res = await query(`{ pokemonById(id: "one") { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain("Int cannot represent");
    });
  });
});
