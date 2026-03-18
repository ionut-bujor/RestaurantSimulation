import { suite, expect } from "./assertions";
import { findNewlyReadyOrderIds } from "../lib/orderReadyTransitions";
import { CustomerOrderDTO } from "../types";

function makeOrder(id: number, status: string): CustomerOrderDTO {
  return {
    id,
    tableNumber: 7,
    status,
    createdAt: new Date().toISOString(),
    items: [],
    totalPrice: 0,
    paid: false,
  };
}

suite.describe("orderReadyTransitions", () => {
  suite.it("detects PREPARING to READY transition", () => {
    const previous = { 11: "PREPARING" };
    const nextOrders = [makeOrder(11, "READY")];

    const result = findNewlyReadyOrderIds(previous, nextOrders);

    expect(result.newlyReadyOrderIds).toEqual([11]);
    expect(result.nextStatuses[11]).toBe("READY");
  });

  suite.it("does not notify when order is already READY", () => {
    const previous = { 11: "READY" };
    const nextOrders = [makeOrder(11, "READY")];

    const result = findNewlyReadyOrderIds(previous, nextOrders);

    expect(result.newlyReadyOrderIds.length).toBe(0);
  });

  suite.it("does not notify on first snapshot", () => {
    const previous = {};
    const nextOrders = [makeOrder(11, "READY")];

    const result = findNewlyReadyOrderIds(previous, nextOrders);

    expect(result.newlyReadyOrderIds.length).toBe(0);
  });

  suite.it("handles mixed status updates and keeps latest snapshot", () => {
    const previous = {
      1: "PLACED",
      2: "PREPARING",
      3: "READY",
    };
    const nextOrders = [
      makeOrder(1, "PREPARING"),
      makeOrder(2, "READY"),
      makeOrder(3, "DELIVERED"),
    ];

    const result = findNewlyReadyOrderIds(previous, nextOrders);

    expect(result.newlyReadyOrderIds).toEqual([2]);
    expect(result.nextStatuses).toEqual({
      1: "PREPARING",
      2: "READY",
      3: "DELIVERED",
    });
  });
});

(async () => {
  console.log("Running orderReadyTransitions Tests...\n");
  const results = await suite.run();

  let totalTests = 0;
  let passedTests = 0;

  results.forEach((suiteResult) => {
    console.log(`${suiteResult.name}`);
    suiteResult.results.forEach((test) => {
      totalTests++;
      if (test.passed) {
        passedTests++;
        console.log(`  ${test.name}`);
      } else {
        console.log(`  ${test.name}`);
        console.log(`     Error: ${test.error}`);
      }
    });
  });

  console.log(`\n${passedTests}/${totalTests} tests passed\n`);
})();
