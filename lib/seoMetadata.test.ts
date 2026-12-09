import assert from "node:assert/strict";
import test from "node:test";
import {
  truncateMetadataText,
  truncatePageTitle,
} from "./seoMetadata";

test("metadata text is normalized and shortened at a word boundary", () => {
  const result = truncateMetadataText(
    "  <p>A long   description &amp; extra text that should be shortened before it reaches the search result limit.</p>  ",
    48,
  );

  assert.equal(result.length <= 48, true);
  assert.equal(result.endsWith("…"), true);
  assert.equal(result.includes("  "), false);
  assert.equal(result.includes("<p>"), false);
  assert.equal(result.includes("&amp;"), false);
});

test("page titles leave room for the site title template", () => {
  const result = truncatePageTitle(
    "Crown of Splendour Hair Growth Treatment Full Set Complete Care Kit",
  );

  assert.equal(result.length <= 51, true);
  assert.equal(result.endsWith("…"), true);
});

test("invalid metadata length is rejected", () => {
  assert.throws(() => truncateMetadataText("description", 0), RangeError);
});
