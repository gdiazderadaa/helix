import test from "node:test";
import assert from "node:assert/strict";
import { Simulation } from "../src/core/simulation.js";
import { runReplicationScenario } from "../src/scenarios/replication.js";

test("events execute in timestamp order and preserve insertion order for ties", () => {
  const simulation = new Simulation();
  const received = [];

  simulation
    .addNode("a")
    .addNode("b", {
      onMessage: (message) => received.push(message.value)
    });

  simulation.send("a", "b", { value: "later" }, { delay: 5 });
  simulation.send("a", "b", { value: "first" }, { delay: 2 });
  simulation.send("a", "b", { value: "second" }, { delay: 2 });

  const result = simulation.run();

  assert.deepEqual(received, ["first", "second", "later"]);
  assert.equal(result.virtualTime, 5);
  assert.equal(result.processedEvents, 3);
});

test("messages to crashed nodes are not delivered", () => {
  const simulation = new Simulation();
  let received = 0;

  simulation
    .addNode("a")
    .addNode("b", { onMessage: () => received++ });

  simulation.crash("b");
  simulation.send("a", "b", { value: 1 }, { delay: 1 });
  simulation.run();

  assert.equal(received, 0);
  assert.ok(simulation.trace.some((event) =>
    event.type === "message.undeliverable"
  ));
});

test("invalid delays are rejected", () => {
  const simulation = new Simulation();
  simulation.addNode("a").addNode("b");

  assert.throws(
    () => simulation.send("a", "b", {}, { delay: -1 }),
    /non-negative/
  );
});

test("replication scenario detects divergence but deduplicates repeated messages", () => {
  const result = runReplicationScenario();

  assert.equal(result.nodes.find((node) => node.id === "node-c").state.balance, 70);
  assert.equal(result.nodes.find((node) => node.id === "node-b").state.balance, 100);
  assert.equal(result.invariants.find((item) =>
    item.name === "An operation is never applied more than once"
  ).passed, true);
  assert.equal(result.invariants.find((item) =>
    item.name === "All replicas converge"
  ).passed, false);
});

test("scenario execution is deterministic", () => {
  assert.deepEqual(runReplicationScenario(), runReplicationScenario());
});
