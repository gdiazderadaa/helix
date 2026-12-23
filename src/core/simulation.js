/**
 * Deterministic discrete-event simulation kernel.
 * Time advances only when the next scheduled event is executed.
 */
export class Simulation {
  constructor() {
    this.now = 0;
    this.events = [];
    this.nodes = new Map();
    this.trace = [];
    this.nextSequence = 1;
    this.processedEvents = 0;
  }

  addNode(id, { state = {}, onMessage = () => {} } = {}) {
    if (this.nodes.has(id)) throw new Error(`Node already exists: ${id}`);

    this.nodes.set(id, {
      id,
      status: "up",
      state: structuredClone(state),
      onMessage
    });

    this.#record("node.started", { nodeId: id });
    return this;
  }

  getNode(id) {
    const node = this.nodes.get(id);
    if (!node) throw new Error(`Unknown node: ${id}`);
    return node;
  }

  send(from, to, payload, { delay = 0, drop = false } = {}) {
    this.getNode(from);
    this.getNode(to);
    this.#validateDelay(delay);

    const message = {
      from,
      to,
      payload: structuredClone(payload)
    };

    if (drop) {
      this.#record("message.dropped", message);
      return;
    }

    this.#schedule(delay, "message.deliver", message);
    this.#record("message.sent", { ...message, delay });
  }

  crash(nodeId, { after = 0 } = {}) {
    this.getNode(nodeId);
    this.#schedule(after, "node.crash", { nodeId });
  }

  recover(nodeId, { after = 0 } = {}) {
    this.getNode(nodeId);
    this.#schedule(after, "node.recover", { nodeId });
  }

  run({ maxEvents = 100_000 } = {}) {
    if (!Number.isInteger(maxEvents) || maxEvents < 1) {
      throw new Error("maxEvents must be a positive integer");
    }

    let executed = 0;

    while (this.events.length > 0) {
      if (executed >= maxEvents) {
        throw new Error(`Simulation stopped after reaching maxEvents=${maxEvents}`);
      }

      const event = this.events.shift();
      this.now = event.at;
      executed += 1;
      this.processedEvents += 1;

      if (event.type === "node.crash") {
        const node = this.getNode(event.data.nodeId);
        node.status = "down";
        this.#record("node.crashed", { nodeId: node.id });
        continue;
      }

      if (event.type === "node.recover") {
        const node = this.getNode(event.data.nodeId);
        node.status = "up";
        this.#record("node.recovered", { nodeId: node.id });
        continue;
      }

      if (event.type === "message.deliver") {
        const target = this.getNode(event.data.to);

        if (target.status !== "up") {
          this.#record("message.undeliverable", {
            from: event.data.from,
            to: event.data.to,
            reason: "target-down",
            payload: event.data.payload
          });
          continue;
        }

        this.#record("message.delivered", event.data);
        target.onMessage(structuredClone(event.data.payload), {
          simulation: this,
          node: target,
          from: event.data.from
        });
      }
    }

    return {
      virtualTime: this.now,
      processedEvents: executed,
      trace: structuredClone(this.trace)
    };
  }

  snapshot() {
    return {
      virtualTime: this.now,
      nodes: [...this.nodes.values()].map(({ id, status, state }) => ({
        id,
        status,
        state: structuredClone(state)
      })),
      pendingEvents: structuredClone(this.events),
      trace: structuredClone(this.trace)
    };
  }

  #schedule(delay, type, data) {
    this.#validateDelay(delay);
    const event = {
      at: this.now + delay,
      sequence: this.nextSequence++,
      type,
      data: structuredClone(data)
    };

    this.events.push(event);
    this.events.sort((a, b) => a.at - b.at || a.sequence - b.sequence);
  }

  #validateDelay(delay) {
    if (!Number.isFinite(delay) || delay < 0) {
      throw new Error("Event delay must be a non-negative finite number");
    }
  }

  #record(type, data) {
    this.trace.push({
      time: this.now,
      sequence: this.trace.length + 1,
      type,
      data: structuredClone(data)
    });
  }
}
