import { test } from "node:test";
import assert from "node:assert/strict";
import { formaterNombre, formaterPoids } from "../site/src/format.js";

const ESPACE = "\u202f"; // espace fine insécable de Intl en fr-FR

test("formaterNombre sépare les milliers", () => {
  assert.equal(formaterNombre(5210), `5${ESPACE}210`);
  assert.equal(formaterNombre(0), "0");
});

test("formaterPoids choisit l'unité décimale", () => {
  assert.equal(formaterPoids(0), "0 octet");
  assert.equal(formaterPoids(999), "999 octets");
  assert.equal(formaterPoids(38_000), "38 Ko");
  assert.equal(formaterPoids(840_000_000), "840 Mo");
  assert.equal(formaterPoids(1_300_000_000), "1,3 Go");
  assert.equal(formaterPoids(2_000_000_000), "2 Go");
});
