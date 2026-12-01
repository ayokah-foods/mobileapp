import assert from "node:assert/strict";
import { test } from "node:test";

import {
  hasRequiredSellerShopDetails,
  hasSellerShopDescription,
} from "./sellerOnboarding";

const completeShop = {
  name: "Àyòkáh Market",
  primary_category_id: 12,
  description: "Handmade goods from local makers.",
};

test("seller shop completion requires a name, category, and description", () => {
  assert.equal(hasRequiredSellerShopDetails(completeShop), true);
  assert.equal(
    hasRequiredSellerShopDetails({ ...completeShop, name: " " }),
    false,
  );
  assert.equal(
    hasRequiredSellerShopDetails({
      ...completeShop,
      primary_category_id: null,
    }),
    false,
  );
  assert.equal(
    hasRequiredSellerShopDetails({ ...completeShop, description: " " }),
    false,
  );
});

test("shop description validation rejects empty rich-text markup", () => {
  assert.equal(hasSellerShopDescription("<p><br></p>"), false);
  assert.equal(hasSellerShopDescription("<p>&nbsp;</p>"), false);
  assert.equal(hasSellerShopDescription("<p>Real description</p>"), true);
});
