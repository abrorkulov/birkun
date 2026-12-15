import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matches, norm } from '../../src/routes/doors.ts';

test('norm unifies Uzbek apostrophes and case', () => {
  assert.equal(norm("  KOʻRISH "), "ko'rish");
  assert.equal(norm('oʼzbek'), norm("o'zbek"));
  assert.equal(norm('o‘zbek'), norm('o`zbek'));
});

test('plain text match on any field', () => {
  assert.ok(matches('tandir', ['Tandirda tonggi non', 'NONVOYXONA'], []));
  assert.ok(matches('KARIMOV', ['Usta Bahodir Karimov'], []));
  assert.ok(!matches('parfyum', ['Tandirda tonggi non'], []));
});

test('every word of the query must match', () => {
  assert.ok(matches('non usta', ['Tandirda tonggi non', 'Usta Bahodir'], []));
  assert.ok(!matches('non kapitan', ['Tandirda tonggi non', 'Usta Bahodir'], []));
});

test('apostrophe variants still match', () => {
  assert.ok(matches("yer xizmati smenasi", ['Aeroport: yer xizmati smenasi'], []));
  assert.ok(matches("boshlig'i", ['Smena boshligʻi Olga Kim'], []));
});

test('tag synonyms: "aviatsiya" finds airport / in-flight kitchen doors tagged Osmon', () => {
  assert.ok(matches('aviatsiya', ['Bort oshxonasi: tonggi tayyorlov'], ['Osmon', 'Oshxona']));
  assert.ok(matches('aviatsiya', ['Aeroport: yer xizmati smenasi'], ['Osmon']));
  assert.ok(!matches('aviatsiya', ['Barista: ertalabki smena'], ['Oshxona']));
  assert.ok(matches('самолет', ['Kapitan kreslosi yonida'], ['Osmon']));
});

test('very short words do not explode into synonym matches', () => {
  assert.ok(!matches('av', ['Barista'], ['Osmon']));
  assert.ok(matches('av', ['Aviatsiya'], []));
});
