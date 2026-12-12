import { describe, expect, test } from "bun:test";

import { POKEMON_FIELDS, query } from "../helpers";
import { CHLOROPHYLL, OVERGROW, VENUSAUR } from "../seeds";

const POKEMON_BY_NAME = `
  query ($name: String!) {
    pokemonByName(name: $name) { ${POKEMON_FIELDS} }
  }
`;

const POKEMON_BY_ID = `
  query ($id: Int!) {
    pokemonById(id: $id) { ${POKEMON_FIELDS} }
  }
`;

describe("pokemonByName", () => {
  test("returns the same Pokémon as pokemonById", async () => {
    const byName = await query(POKEMON_BY_NAME, { name: "Bulbasaur" });
    const byId = await query(POKEMON_BY_ID, { id: 1 });

    expect(byName.errors).toBeUndefined();
    expect(byName.data?.pokemonByName).toEqual(byId.data?.pokemonById);
  });

  test("returns every field of the Pokémon", async () => {
    const res = await query(POKEMON_BY_NAME, { name: "Venusaur" });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pokemonByName).toEqual({
      id: 3,
      name: "Venusaur",
      category: "Seed",
      entry: VENUSAUR.entry,
      generation: 1,
      sprite: VENUSAUR.sprite,
      types: ["Grass", "Poison"],
      immunities: [],
      resistances: ["Electric", "Fairy", "Fighting", "Grass", "Water"],
      weaknesses: ["Fire", "Flying", "Ice", "Psychic"],
      abilities: [
        { name: "Overgrow", effect: OVERGROW.effect, isHidden: false },
        { name: "Chlorophyll", effect: CHLOROPHYLL.effect, isHidden: true },
      ],
      baseStats: {
        hp: 80,
        attack: 82,
        defense: 83,
        specialAttack: 100,
        specialDefense: 100,
        speed: 80,
        total: 525,
      },
      evolution: {
        from: { id: "2", name: "Ivysaur" },
        to: null,
      },
      measurement: { height: `6' 07"`, weight: "220.5 lbs." },
    });
  });

  test("returns null when no Pokémon has the name", async () => {
    const res = await query(POKEMON_BY_NAME, { name: "Agumon" });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pokemonByName).toBeNull();
  });

  // Pins current behavior: names are matched exactly (SQL `=`), so a
  // different case or surrounding whitespace finds nothing.
  describe("matching is exact", () => {
    test.each(["bulbasaur", "BULBASAUR", " Bulbasaur", "Bulbasaur ", "Bulba"])(
      "%p returns null",
      async (name) => {
        const res = await query(POKEMON_BY_NAME, { name });

        expect(res.errors).toBeUndefined();
        expect(res.data?.pokemonByName).toBeNull();
      },
    );
  });

  // Unlike the REST endpoint, which rejects a missing name with 400.
  test("returns null for an empty name", async () => {
    const res = await query(POKEMON_BY_NAME, { name: "" });

    expect(res.errors).toBeUndefined();
    expect(res.data?.pokemonByName).toBeNull();
  });

  // Same as pokemonById: missing non-null data nulls the whole Pokémon and
  // Yoga masks the error message.
  test("returns null with a masked error when required data is missing", async () => {
    const res = await query(POKEMON_BY_NAME, { name: "Incomplete" });

    expect(res.data?.pokemonByName).toBeNull();
    expect(res.errors).toHaveLength(1);
    expect(res.errors?.[0].message).toBe("Unexpected error.");
    expect(res.errors?.[0].path).toEqual(["pokemonByName", "category"]);
  });

  describe("validation", () => {
    test("rejects a missing name argument", async () => {
      const res = await query(`{ pokemonByName { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain(
        'argument "name" of type "String!" is required',
      );
    });

    test("rejects a non-string name", async () => {
      const res = await query(`{ pokemonByName(name: 1) { id } }`);

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain("String cannot represent");
    });

    test("rejects a null name", async () => {
      const res = await query(POKEMON_BY_NAME, { name: null });

      expect(res.data).toBeUndefined();
      expect(res.errors?.[0].message).toContain(
        'Variable "$name" of non-null type "String!" must not be null',
      );
    });
  });
});
