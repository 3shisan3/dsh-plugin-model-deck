import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = name => readFileSync(new URL(`../vendor/subscriptions/lib/client/${name}.js`, import.meta.url), "utf8");
const section = source("SubscriptionsSection");

test("agy title dot follows connection state", () => {
  const end = section.indexOf('handle("deck-agy", "Antigravity CLI"),');
  const dot = section.slice(section.lastIndexOf('_jsx("span"', end), end).trim().slice(0, -1);
  for (const connected of [true, false]) {
    const style = runInNewContext(dot, { agy: { connected }, styles: { dot: { width: 8 } }, _jsx: (_, props) => props.style });
    assert.equal(style.width, 8);
    assert.equal(style.background, connected ? "var(--dsw-alias-state-success-primary)" : "var(--dsw-alias-label-dimmed)");
  }
});
const id = "deck-codebuddy";
const fixture = { connected: true, render: args => ({ props: { "data-provider-id": id, ...args } }) };

// Isolate the vendor ordering and event handlers from host hooks and RPC.
function grid(codebuddy, order = []) {
  const refs = {}, storage = new Map();
  const ctx = { props: { codebuddy }, partition: { visible: [{ id: "fake" }] },
    order, styles: {}, usageBarColor: () => "currentColor", cardRefs: { current: refs }, statuses: {}, hasAccount: () => false,
    drag: {}, _jsx: (type, props) => ({ type, props }), setOrder() {},
    localStorage: { setItem: (k,v) => storage.set(k,v) }, requestAnimationFrame: fn => fn() };
  const logic = section.slice(section.indexOf("const agy = props.agy;"), section.indexOf("const providerCards = partition.visible"));
  const sort = section.slice(section.indexOf("if (buddyCard) providerCards.push"), section.indexOf("const accountsContent ="));
  const cards = runInNewContext(logic + `const providerCards = [{ props: { "data-provider-id": "fake" } }]; ${sort} providerCards`, ctx);
  return { cards: Array.from(cards, c => c.props), refs, storage };
}

test("optional card is a direct grid child and registers its ref", () => {
  assert.match(source("SubscriptionsPage"), /SubscriptionsSection, .*codebuddy: props.codebuddy/);
  assert.match(section, /dsh-subscriptions-providers-grid".*children: providerCards/);
  const { cards, refs } = grid(fixture);
  assert.equal(cards[0]["data-provider-id"], id);
  cards[0].cardRef("node"); assert.equal(refs[id], "node");
  cards[0].cardRef(null); assert.equal(refs[id], undefined);
  for (const absent of [null, {}, { render: () => null }, { render() { throw Error(); } }])
    assert.deepEqual(grid(absent).cards.map(c => c["data-provider-id"]), ["fake"]);
});

test("title button persists keyboard and pointer moves", () => {
  const key = "model-deck.provider-order";
  const currentTarget = { focus() {}, closest: () => ({ children: [10,20].map(bottom => ({ getBoundingClientRect: () => ({ bottom }) })) }) };
  const first = grid(fixture);
  const button = first.cards[0].handle.props;
  assert.equal(first.cards[0].handle.type, "button");
  assert.equal(button.children, "CodeBuddy CLI");
  assert.match(button.title, /拖动.*↑ ↓/);
  assert.equal(button["aria-label"], button.title);
  assert.equal(button.style.width, undefined);
  assert.equal(button.style.cursor, "grab");
  button.onKeyDown({ key: "ArrowDown", currentTarget, preventDefault() {}, stopPropagation() {} });
  const order = JSON.parse(first.storage.get(key));
  assert.deepEqual(order, ["fake", id]);
  const second = grid(fixture, order);
  const next = second.cards[1].handle.props;
  next.onPointerDown({ currentTarget, pointerId: 1, button: 0 });
  next.onPointerUp({ currentTarget, pointerId: 1, clientY: 5 });
  assert.deepEqual(JSON.parse(second.storage.get(key)), [id, "fake"]);
});
