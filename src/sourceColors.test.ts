/// <reference types="node" />
import { describe, expect, test } from 'vitest';
import { contrastRatio, parseTokens } from 'ledger-theme/contrast';
import { readFileSync } from 'node:fs';

const tokensCss = readFileSync(new URL('../node_modules/ledger-theme/css/tokens.css', import.meta.url), 'utf8');
const indexCss = readFileSync(new URL('./index.css', import.meta.url), 'utf8');

// https://agrberg.github.io/rubexper/#%2F--color-src-%28%5Ba-z%5D%2B%29%3A%5Cs%2Alight-dark%5C%28%28%23%5B0-9a-f%5D%7B6%7D%29%2C%5Cs%2A%28%23%5B0-9a-f%5D%7B6%7D%29%5C%29%2F
const SOURCE_COLOR = /--color-src-([a-z]+):\s*light-dark\((#[0-9a-f]{6}),\s*(#[0-9a-f]{6})\)/g;

const NON_TEXT = 3;
const SURFACES = ['paper', 'paper-raised'];

const lightTokens = parseTokens(
  tokensCss.slice(tokensCss.indexOf(':root {'), tokensCss.indexOf(":root[data-theme='dark']")),
);
const darkTokens = parseTokens(
  tokensCss.slice(tokensCss.indexOf(":root[data-theme='dark']"), tokensCss.indexOf('@media')),
);

const sourceColors = [...indexCss.matchAll(SOURCE_COLOR)].map(([, name, light, dark]) => ({ name, light, dark }));

describe('source colors', () => {
  test('every income source has a light and a dark color', () => {
    expect(sourceColors.map(({ name }) => name)).toEqual([
      'wages',
      'retirement',
      'interest',
      'nonqual',
      'stgains',
      'qualdiv',
      'ltgains',
    ]);
  });

  describe.each([
    ['light', lightTokens, 'light'],
    ['dark', darkTokens, 'dark'],
  ] as const)('%s theme', (_theme, tokens, side) => {
    test.each(sourceColors.flatMap((color) => SURFACES.map((surface) => ({ color, surface }))))(
      '$color.name is at least 3:1 on $surface',
      ({ color, surface }) => {
        expect(contrastRatio(color[side], tokens[surface])).toBeGreaterThanOrEqual(NON_TEXT);
      },
    );
  });

  test('a color below 3:1 fails the check', () => {
    expect(contrastRatio('#00c950', lightTokens.paper)).toBeLessThan(NON_TEXT);
  });
});
