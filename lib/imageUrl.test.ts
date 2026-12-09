import assert from "node:assert/strict";
import { test } from "node:test";

import { cloudinaryResponsiveSrcSet } from "./imageUrl";

test("Cloudinary responsive sources include optimized widths and formats", () => {
  const srcSet = cloudinaryResponsiveSrcSet(
    "https://res.cloudinary.com/demo/image/upload/v123/hero.jpg",
    [640, 960],
  );

  assert.equal(
    srcSet,
    "https://res.cloudinary.com/demo/image/upload/c_fill,w_640,q_auto:eco,f_auto/v123/hero.jpg 640w, https://res.cloudinary.com/demo/image/upload/c_fill,w_960,q_auto:eco,f_auto/v123/hero.jpg 960w",
  );
});

test("responsive sources are omitted for non-Cloudinary images", () => {
  assert.equal(
    cloudinaryResponsiveSrcSet("https://images.example.com/hero.jpg", [640]),
    undefined,
  );
});
