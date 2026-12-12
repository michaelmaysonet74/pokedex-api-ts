import type { PgDatabase } from "drizzle-orm/pg-core";

import {
  abilities,
  baseStats,
  evolutions,
  measurements,
  pokemon,
} from "../db/schema";

export const BULBASAUR = {
  id: 1,
  name: "Bulbasaur",
  category: "Seed Pokémon",
  entry: "A strange seed was planted on its back at birth.",
  generation: 1,
  sprite: "https://example.com/sprites/1.png",
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Water", "Electric", "Grass", "Fighting", "Fairy"],
  weaknesses: ["Fire", "Ice", "Flying", "Psychic"],
};

export const IVYSAUR = {
  id: 2,
  name: "Ivysaur",
  category: "Seed Pokémon",
  entry: "When the bulb on its back grows large, it can no longer stand.",
  generation: 1,
  sprite: "https://example.com/sprites/2.png",
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Water", "Electric", "Grass", "Fighting", "Fairy"],
  weaknesses: ["Fire", "Ice", "Flying", "Psychic"],
};

export const VENUSAUR = {
  id: 3,
  name: "Venusaur",
  category: "Seed Pokémon",
  entry: "The plant blooms when it is absorbing solar energy.",
  generation: 1,
  sprite: "https://example.com/sprites/3.png",
  types: ["Grass", "Poison"],
  immunities: [],
  resistances: ["Water", "Electric", "Grass", "Fighting", "Fairy"],
  weaknesses: ["Fire", "Ice", "Flying", "Psychic"],
};

export const CHIKORITA = {
  id: 152,
  name: "Chikorita",
  category: "Leaf Pokémon",
  entry: "A sweet aroma gently wafts from the leaf on its head.",
  generation: 2,
  sprite: "https://example.com/sprites/152.png",
  types: ["Grass"],
  immunities: [],
  resistances: ["Water", "Electric", "Grass", "Ground"],
  weaknesses: ["Fire", "Ice", "Poison", "Flying", "Bug"],
};

// A Pokémon row with no abilities, base stats, evolution chain or
// measurements, to pin how the API behaves when relations are missing.
export const INCOMPLETE = {
  id: 999,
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
    {
      pokemonId: 1,
      name: "Overgrow",
      effect: "Powers up Grass-type moves when the Pokémon's HP is low.",
      isHidden: false,
    },
    {
      pokemonId: 1,
      name: "Chlorophyll",
      effect: "Boosts the Pokémon's Speed stat in harsh sunlight.",
      isHidden: true,
    },
    {
      pokemonId: 2,
      name: "Overgrow",
      effect: "Powers up Grass-type moves when the Pokémon's HP is low.",
      isHidden: false,
    },
    {
      pokemonId: 3,
      name: "Overgrow",
      effect: "Powers up Grass-type moves when the Pokémon's HP is low.",
      isHidden: false,
    },
    {
      pokemonId: 152,
      name: "Overgrow",
      effect: "Powers up Grass-type moves when the Pokémon's HP is low.",
      isHidden: false,
    },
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
    { pokemonId: 1, height: "0.7 m", weight: "6.9 kg" },
    { pokemonId: 2, height: "1.0 m", weight: "13.0 kg" },
    { pokemonId: 3, height: "2.0 m", weight: "100.0 kg" },
    { pokemonId: 152, height: "0.9 m", weight: "6.4 kg" },
  ]);
};
