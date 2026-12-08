import { describe, expect, it } from "vitest";
import {
  formatMoney,
  formatMoneyCompact,
  formatPercentage,
  percentage,
} from "./money";

describe("formatMoney", () => {
  it("signale un montant absent", () => {
    expect(formatMoney(undefined)).toBe("—");
  });

  it.each([
    [0, "0\u00a0€"],
    [12, "12\u00a0€"],
    [12.5, "12,5\u00a0€"],
    [-12.5, "-12,5\u00a0€"],
    [1234.56, "1\u202f234,56\u00a0€"],
    [1.239, "1,24\u00a0€"],
  ])("affiche %s en euros français", (amount, expected) => {
    expect(formatMoney(amount)).toBe(expected);
  });
});

describe("formatMoneyCompact", () => {
  it("signale un montant absent", () => {
    expect(formatMoneyCompact(undefined)).toBe("—");
  });

  it.each([
    [0, "0\u00a0€"],
    [999, "999\u00a0€"],
    [1000, "1K €"],
    [12500, "13K €"],
    [1000000, "1.0M €"],
    [2500000, "2.5M €"],
    [-1200, "-1\u202f200\u00a0€"],
  ])("affiche %s en notation compacte", (amount, expected) => {
    expect(formatMoneyCompact(amount)).toBe(expected);
  });
});

describe("percentage", () => {
  it.each([
    [0, 0, 0],
    [5, 0, 0],
    [0, 10, 0],
    [1, 3, 33],
    [2, 3, 67],
    [5, 4, 125],
    [-1, 4, -25],
  ])("calcule le pourcentage de %s sur %s", (value, total, expected) => {
    expect(percentage(value, total)).toBe(expected);
  });
});

describe("formatPercentage", () => {
  it.each([
    [0, "0%"],
    [12.5, "12.5%"],
    [-5, "-5%"],
  ])("affiche %s avec son signe pourcentage", (value, expected) => {
    expect(formatPercentage(value)).toBe(expected);
  });
});
