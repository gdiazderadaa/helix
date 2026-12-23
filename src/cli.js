import { runReplicationScenario } from "./scenarios/replication.js";

const scenario = process.argv[2] ?? "replication";

if (scenario !== "replication") {
  console.error(`Unknown scenario: ${scenario}`);
  console.error("Available scenarios: replication");
  process.exitCode = 1;
} else {
  const result = runReplicationScenario();
  const passed = result.invariants.filter((item) => item.passed).length;
  const failed = result.invariants.length - passed;

  console.log(`\nHELIX :: ${result.name}\n`);
  console.log(`Virtual time: ${result.execution.virtualTime}`);
  console.log(`Processed events: ${result.execution.processedEvents}\n`);

  console.log("Node states:");
  for (const node of result.nodes) {
    console.log(`  ${node.id}: balance=${node.state.balance}, applied=[${node.state.applied.join(", ")}]`);
  }

  console.log("\nInvariant checks:");
  for (const invariant of result.invariants) {
    console.log(`  [${invariant.passed ? "PASS" : "FAIL"}] ${invariant.name}${invariant.passed ? "" : ` — ${invariant.detail}`}`);
  }

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  console.log("The failed convergence check is expected: node-b missed the update.");
}
