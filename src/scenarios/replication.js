import { Simulation } from "../core/simulation.js";
import { checkInvariants } from "../core/invariants.js";

function applyOperation(state, operation) {
  if (state.applied.includes(operation.id)) return;

  state.balance += operation.amount;
  state.applied.push(operation.id);
}

/**
 * Demonstrates replication, message loss, duplicate delivery and
 * invariant checking. It intentionally ends with one stale replica.
 */
export function runReplicationScenario() {
  const simulation = new Simulation();

  const replicaHandler = (operation, { node }) => {
    applyOperation(node.state, operation);
  };

  simulation
    .addNode("node-a", { state: { balance: 100, applied: [] } })
    .addNode("node-b", { state: { balance: 100, applied: [] }, onMessage: replicaHandler })
    .addNode("node-c", { state: { balance: 100, applied: [] }, onMessage: replicaHandler });

  const withdrawal = { id: "tx-001", amount: -30 };

  applyOperation(simulation.getNode("node-a").state, withdrawal);

  // One replica misses the update; another receives it twice.
  simulation.send("node-a", "node-b", withdrawal, { drop: true });
  simulation.send("node-a", "node-c", withdrawal, { delay: 2 });
  simulation.send("node-a", "node-c", withdrawal, { delay: 3 });

  const execution = simulation.run();
  const snapshot = simulation.snapshot();

  const invariants = checkInvariants(snapshot, [
    {
      name: "Balances never become negative",
      check: ({ nodes }) => nodes.every(({ state }) => state.balance >= 0)
    },
    {
      name: "An operation is never applied more than once",
      check: ({ nodes }) => nodes.every(({ state }) =>
        state.applied.length === new Set(state.applied).size
      )
    },
    {
      name: "All replicas converge",
      check: ({ nodes }) => {
        const signatures = new Set(nodes.map(({ state }) =>
          JSON.stringify({ balance: state.balance, applied: state.applied })
        ));
        return signatures.size === 1 || "Replica state diverged";
      }
    }
  ]);

  return {
    name: "replication-with-message-loss",
    execution: {
      virtualTime: execution.virtualTime,
      processedEvents: execution.processedEvents
    },
    nodes: snapshot.nodes,
    invariants,
    trace: execution.trace
  };
}
