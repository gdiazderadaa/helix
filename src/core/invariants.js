/**
 * Run named invariant checks against a simulation snapshot.
 */
export function checkInvariants(snapshot, checks) {
  return checks.map(({ name, check }) => {
    try {
      const result = check(snapshot);
      return {
        name,
        passed: result === true,
        detail: result === true ? "OK" : String(result || "Invariant failed")
      };
    } catch (error) {
      return {
        name,
        passed: false,
        detail: error instanceof Error ? error.message : String(error)
      };
    }
  });
}
