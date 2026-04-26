import {
  REACTION_OPTIONS,
  REACTION_TYPES,
  createEmptyReactionMap,
  getReactionCount,
} from "@/lib/reactions";
import type { ReactionType } from "@/lib/types";

describe("REACTION_OPTIONS", () => {
  it("contains 6 reaction options", () => {
    expect(REACTION_OPTIONS).toHaveLength(6);
  });

  it("includes all expected reaction types", () => {
    const types = REACTION_OPTIONS.map((r) => r.type);
    expect(types).toContain("owl_confirm");
    expect(types).toContain("bitter_coffee");
    expect(types).toContain("clown_fic");
    expect(types).toContain("get_popcorn");
    expect(types).toContain("system_down");
    expect(types).toContain("shhh");
  });

  it("each option has emoji, type, and label", () => {
    REACTION_OPTIONS.forEach((option) => {
      expect(option).toHaveProperty("emoji");
      expect(option).toHaveProperty("type");
      expect(option).toHaveProperty("label");
      expect(typeof option.emoji).toBe("string");
      expect(typeof option.type).toBe("string");
      expect(typeof option.label).toBe("string");
    });
  });
});

describe("REACTION_TYPES", () => {
  it("contains the same types as REACTION_OPTIONS", () => {
    const optionTypes = REACTION_OPTIONS.map((r) => r.type);
    expect(REACTION_TYPES).toEqual(optionTypes);
  });

  it("has 6 types", () => {
    expect(REACTION_TYPES).toHaveLength(6);
  });
});

describe("createEmptyReactionMap", () => {
  it("returns a Map", () => {
    expect(createEmptyReactionMap()).toBeInstanceOf(Map);
  });

  it("has an entry for every reaction type", () => {
    const map = createEmptyReactionMap();
    REACTION_TYPES.forEach((type) => {
      expect(map.has(type)).toBe(true);
    });
  });

  it("each entry starts as an empty Set", () => {
    const map = createEmptyReactionMap();
    map.forEach((userIds) => {
      expect(userIds).toBeInstanceOf(Set);
      expect(userIds.size).toBe(0);
    });
  });

  it("creates independent maps on each call", () => {
    const map1 = createEmptyReactionMap();
    const map2 = createEmptyReactionMap();
    map1.get("owl_confirm")?.add("user-1");
    expect(map2.get("owl_confirm")?.size).toBe(0);
  });
});

describe("getReactionCount", () => {
  it("returns 0 when reactionMap is undefined", () => {
    expect(getReactionCount(undefined)).toBe(0);
  });

  it("returns 0 for an empty reaction map", () => {
    const map = createEmptyReactionMap();
    expect(getReactionCount(map)).toBe(0);
  });

  it("counts total reactions across all types", () => {
    const map = createEmptyReactionMap();
    map.get("owl_confirm")?.add("user-1");
    map.get("owl_confirm")?.add("user-2");
    map.get("bitter_coffee")?.add("user-3");
    expect(getReactionCount(map)).toBe(3);
  });

  it("counts each user only once per reaction type", () => {
    const map = createEmptyReactionMap();
    const set = new Set<string>(["user-1"]);
    map.set("owl_confirm" as ReactionType, set);
    expect(getReactionCount(map)).toBe(1);
  });

  it("handles a map with a single reaction", () => {
    const map = createEmptyReactionMap();
    map.get("shhh")?.add("user-42");
    expect(getReactionCount(map)).toBe(1);
  });

  it("handles a map with reactions on all types", () => {
    const map = createEmptyReactionMap();
    REACTION_TYPES.forEach((type, index) => {
      map.get(type)?.add(`user-${index}`);
    });
    expect(getReactionCount(map)).toBe(REACTION_TYPES.length);
  });
});
