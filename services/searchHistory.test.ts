import assert from "node:assert/strict";
import { test } from "node:test";

import {
  addSearchHistoryEntry,
  loadSearchHistory,
  saveSearchHistory,
} from "./searchHistory";

test("search history keeps the full phrase and moves repeated searches to the top", () => {
  assert.deepEqual(
    addSearchHistoryEntry(["Palm oil", "Yam flour"], "  Red Palm Oil  "),
    ["Red Palm Oil", "Palm oil", "Yam flour"],
  );
  assert.deepEqual(
    addSearchHistoryEntry(["Palm oil", "Yam flour"], "PALM OIL"),
    ["PALM OIL", "Yam flour"],
  );
});

test("search history keeps only the five most recent distinct searches", () => {
  assert.deepEqual(
    addSearchHistoryEntry(
      ["Search 1", "Search 2", "Search 3", "Search 4", "Search 5"],
      "Search 6",
    ),
    ["Search 6", "Search 1", "Search 2", "Search 3", "Search 4"],
  );
});

test("browser search history persists only the latest five full queries", async () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const storage = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    },
  });

  try {
    await saveSearchHistory([
      "Red palm oil, 1 litre",
      "Yam flour",
      "Smoked catfish",
      "Egusi seeds",
      "Plantain chips",
      "Cassava flakes",
    ]);

    assert.deepEqual(await loadSearchHistory(), [
      "Red palm oil, 1 litre",
      "Yam flour",
      "Smoked catfish",
      "Egusi seeds",
      "Plantain chips",
    ]);
  } finally {
    if (previousWindow) {
      Object.defineProperty(globalThis, "window", previousWindow);
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
  }
});
