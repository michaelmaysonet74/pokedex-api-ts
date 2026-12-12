import type { PgDatabase } from "drizzle-orm/pg-core";

import {
  abilities,
  baseStats,
  evolutions,
  measurements,
  pokemon,
} from "../db/schema";

// Values follow the production data's formats: short categories ("Seed"),
// Game Boy-era Pokédex entries ("POKéMON"), PokeAPI sprite URLs, imperial
// measurements (`2' 04"`, `15.2 lbs.`) and short ability effects.

const sprite = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export const BULBASAUR = {
  id: 1,
  name: "Bulbasaur",
  category: "Seed",
  entry:
    "A strange seed was planted on its back at birth. The plant sprouts and grows with this POKéMON.",
  generation: 1,
  sprite: sprite(1),
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Electric", "Fairy", "Fighting", "Grass", "Water"],
  weaknesses: ["Fire", "Flying", "Ice", "Psychic"],
};

export const IVYSAUR = {
  id: 2,
  name: "Ivysaur",
  category: "Seed",
  entry:
    "When the bulb on its back grows large, it appears to lose the ability to stand on its hind legs.",
  generation: 1,
  sprite: sprite(2),
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Electric", "Fairy", "Fighting", "Grass", "Water"],
  weaknesses: ["Fire", "Flying", "Ice", "Psychic"],
};

export const VENUSAUR = {
  id: 3,
  name: "Venusaur",
  category: "Seed",
  entry:
    "The plant blooms when it is absorbing solar energy. It stays on the move to seek sunlight.",
  generation: 1,
  sprite: sprite(3),
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Electric", "Fairy", "Fighting", "Grass", "Water"],
  weaknesses: ["Fire", "Flying", "Ice", "Psychic"],
};

export const CHIKORITA = {
  id: 152,
  name: "Chikorita",
  category: "Leaf",
  entry:
    "A sweet aroma gently wafts from the leaf on its head. It is docile and loves to soak up the sun's rays.",
  generation: 2,
  sprite: sprite(152),
  types: ["Grass"],
  immunities: [],
  resistances: ["Electric", "Grass", "Ground", "Water"],
  weaknesses: ["Bug", "Fire", "Flying", "Ice", "Poison"],
};

// A Pokémon row with no abilities, base stats, evolution chain or
// measurements, to pin how the API behaves when relations are missing.
// Its ID is past every real Pokémon, so it sorts last in lists.
export const INCOMPLETE_ID = 9999;

export const INCOMPLETE = {
  id: INCOMPLETE_ID,
  name: "Incomplete",
  category: null,
  entry: null,
  generation: null,
  sprite: null,
  types: null,
  immunities: null,
  resistances: null,
  weaknesses: null,
};

export const OVERGROW = {
  name: "Overgrow",
  effect: "Powers up Grass-type moves in a pinch.",
};

export const CHLOROPHYLL = {
  name: "Chlorophyll",
  effect: "Raises SPEED in sunshine.",
};

export const LEAF_GUARD = {
  name: "Leaf Guard",
  effect: "Prevents status problems in sunny weather.",
};

const stats = (
  pokemonId: number,
  [hp, attack, defense, specialAttack, specialDefense, speed]: number[],
) => ({
  pokemonId,
  hp,
  attack,
  defense,
  specialAttack,
  specialDefense,
  speed,
});

export const seed = async (db: PgDatabase<any, any>) => {
  await db
    .insert(pokemon)
    .values([BULBASAUR, IVYSAUR, VENUSAUR, CHIKORITA, INCOMPLETE]);

  await db.insert(abilities).values([
    { pokemonId: 1, ...OVERGROW, isHidden: false },
    { pokemonId: 1, ...CHLOROPHYLL, isHidden: true },
    { pokemonId: 2, ...OVERGROW, isHidden: false },
    { pokemonId: 2, ...CHLOROPHYLL, isHidden: true },
    { pokemonId: 3, ...OVERGROW, isHidden: false },
    { pokemonId: 3, ...CHLOROPHYLL, isHidden: true },
    { pokemonId: 152, ...OVERGROW, isHidden: false },
    { pokemonId: 152, ...LEAF_GUARD, isHidden: true },
  ]);

  await db
    .insert(baseStats)
    .values([
      stats(1, [45, 49, 49, 65, 65, 45]),
      stats(2, [60, 62, 63, 80, 80, 60]),
      stats(3, [80, 82, 83, 100, 100, 80]),
      stats(152, [45, 49, 65, 49, 65, 45]),
    ]);

  // First stages store an empty object in `from`; final stages an empty `to`.
  await db.insert(evolutions).values([
    { pokemonId: 1, from: {} as any, to: [{ id: "2", name: "Ivysaur" }] },
    {
      pokemonId: 2,
      from: { id: "1", name: "Bulbasaur" },
      to: [{ id: "3", name: "Venusaur" }],
    },
    { pokemonId: 3, from: { id: "2", name: "Ivysaur" }, to: [] },
    { pokemonId: 152, from: {} as any, to: [{ id: "153", name: "Bayleef" }] },
  ]);

  await db.insert(measurements).values([
    { pokemonId: 1, height: `2' 04"`, weight: "15.2 lbs." },
    { pokemonId: 2, height: `3' 03"`, weight: "28.7 lbs." },
    { pokemonId: 3, height: `6' 07"`, weight: "220.5 lbs." },
    { pokemonId: 152, height: `2' 11"`, weight: "14.1 lbs." },
  ]);
};
