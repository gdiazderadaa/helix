# Helix

**Helix is a local, deterministic laboratory for exploring distributed-system behaviour under failure.**

The first MVP focuses on one small, inspectable vertical slice: virtual nodes exchange messages, the network can lose or delay messages, and invariant checks report whether the resulting system state is safe and consistent.

## Why Helix?

Distributed systems can fail in ways that are difficult to reproduce on real infrastructure. A message can be delayed or lost, a node can stop, and replicas can disagree about the latest state.

Helix makes these situations reproducible inside one local process. It does not require cloud resources, external services, or third-party runtime packages.

## MVP scope

- Deterministic discrete-event scheduler with virtual time.
- In-memory virtual nodes with isolated state.
- Message delivery with configurable delay and message loss.
- Node crash and recovery events.
- Trace of simulation events.
- Reusable invariant checker.
- Example replication scenario with message loss and duplicate delivery.
- Automated tests using Node's built-in test runner.

This is deliberately **not** a production consensus implementation. The replication example is a teaching and testing scenario, not a fault-tolerant database.

## Requirements

- Node.js 20 or newer.
- No third-party runtime or development dependencies.

## Run

```bash
npm test
npm run demo
```

Or run the scenario directly:

```bash
node src/cli.js replication
```

The demo intentionally reports a failed convergence invariant: one replica misses an update. It also demonstrates that duplicate delivery does not apply the same operation twice.

## Project layout

```text
src/
  cli.js
  core/
    invariants.js
    simulation.js
  scenarios/
    replication.js
test/
  simulation.test.js
```

## Design principles

1. **Determinism:** virtual time and stable event ordering make runs reproducible.
2. **Small core:** simulation mechanics are separate from scenarios and invariant checks.
3. **Offline-first:** the project uses only Node.js built-ins.
4. **Observable behaviour:** every meaningful event is recorded in a trace.
5. **Honest verification:** a failed invariant is reported, not hidden.

## Current limitations

- Single-process simulation; nodes are virtual, not OS processes.
- No consensus protocol or leader election yet.
- No persistence, snapshots-on-disk, or distributed storage.
- No random fault scheduler or state-space exploration.
- Message loss is injected per send; configurable network links are not implemented yet.

## Development roadmap

The next technically justified steps are:

1. Network links with latency, jitter, duplication and partition rules.
2. Node timers and restart semantics.
3. Snapshot/restore and trace-based replay.
4. A small replicated state machine protocol.
5. Property-based scenario generation and invariant regression tests.
6. Bounded state-space exploration.

Each step should add tests and a reproducible scenario.

## License

MIT
