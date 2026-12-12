import gql from "../gql";

export type GqlResponse<T = any> = {
  data?: T | null;
  errors?: { message: string; path?: (string | number)[] }[];
};

export const query = async <T = any>(
  source: string,
  variables?: Record<string, unknown>,
): Promise<GqlResponse<T>> => {
  const res = await gql.fetch("http://localhost/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query: source, variables }),
  });

  return res.json();
};

// Every field of Pokemon, within the depth limit of 5.
export const POKEMON_FIELDS = `
  id
  name
  category
  entry
  generation
  sprite
  types
  immunities
  resistances
  weaknesses
  abilities { name effect isHidden }
  baseStats { hp attack defense specialAttack specialDefense speed total }
  evolution { from { id name } to { id name } }
  measurement { height weight }
`;
