import { suite, expect } from '../assertions';
import {
  placeOrder,
  fetchOrdersByTable,
  cancelTableOrder,
  confirmTableOrder,
  deliverTableOrder,
  updateTableOrderItem,
  fetchKitchenOrders,
  readyKitchenOrder,
} from '../../services/orderservice';

const originalFetch = globalThis.fetch;

type QueueResponse = {
  ok: boolean;
  status?: number;
  statusText?: string;
  jsonData?: any;
  textData?: string;
};

type FetchCall = {
  url: string;
  init?: RequestInit;
};

function queueFetch(responses: QueueResponse[], calls: FetchCall[]) {
  let idx = 0;
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    const current = responses[idx++] || { ok: true, status: 200, statusText: 'OK', jsonData: {} };
    return {
      ok: current.ok,
      status: current.status ?? 200,
      statusText: current.statusText ?? 'OK',
      json: async () => current.jsonData,
      text: async () => current.textData ?? '',
    } as Response;
  }) as typeof fetch;
}

suite.describe('Order Service Tests', () => {
  suite.it('placeOrder should reject invalid table numbers', async () => {
    let thrown = '';
    try {
      await placeOrder({ userId: 1, tableNumber: 0, cart: [] as any });
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(thrown).toBe('Table number must be a positive integer.');
  });

  suite.it('placeOrder should reject empty cart', async () => {
    let thrown = '';
    try {
      await placeOrder({ userId: 1, tableNumber: 2, cart: [] as any });
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(thrown).toBe('Your basket is empty.');
  });

  suite.it('placeOrder should create order and add each cart item', async () => {
    const calls: FetchCall[] = [];
    queueFetch(
      [
        { ok: true, jsonData: { id: 44, status: 'PLACED', items: [] } },
        { ok: true, jsonData: { id: 44, status: 'PLACED', items: [{ id: 1 }] } },
        { ok: true, jsonData: { id: 44, status: 'PLACED', items: [{ id: 1 }, { id: 2 }] } },
      ],
      calls
    );

    const result = await placeOrder({
      userId: 3,
      tableNumber: 5,
      cart: [
        { id: '10', quantity: 1 } as any,
        { id: '11', quantity: 2 } as any,
      ],
    });

    expect(result.id).toBe(44);
    expect(calls.length).toBe(3);
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/orders');
    expect(calls[1].url).toBe('http://localhost:8080/api/v1/orders/44/items');
    expect(calls[2].url).toBe('http://localhost:8080/api/v1/orders/44/items');
  });

  suite.it('placeOrder should throw when backend does not return order id', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: true, jsonData: { status: 'PLACED' } }], calls);

    let thrown = '';
    try {
      await placeOrder({ userId: 1, tableNumber: 4, cart: [{ id: '1', quantity: 1 } as any] });
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(thrown).toBe('Backend did not return an order id.');
  });

  suite.it('table and order id guard methods should validate positive integers', async () => {
    const checks: Array<Promise<any>> = [
      fetchOrdersByTable(-1),
      cancelTableOrder(0),
      confirmTableOrder(-5),
      deliverTableOrder(0),
      readyKitchenOrder(-1),
    ];

    let errors = 0;
    for (const p of checks) {
      try {
        await p;
      } catch {
        errors += 1;
      }
    }

    expect(errors).toBe(5);
  });

  suite.it('updateTableOrderItem should validate params before API call', async () => {
    let thrownA = '';
    let thrownB = '';
    let thrownC = '';

    try {
      await updateTableOrderItem(0, 1, 1);
    } catch (e: any) {
      thrownA = String(e?.message || '');
    }

    try {
      await updateTableOrderItem(1, 0, 1);
    } catch (e: any) {
      thrownB = String(e?.message || '');
    }

    try {
      await updateTableOrderItem(1, 1, 0);
    } catch (e: any) {
      thrownC = String(e?.message || '');
    }

    expect(thrownA).toBe('Order id must be a positive integer.');
    expect(thrownB).toBe('Menu item id must be a positive integer.');
    expect(thrownC).toBe('Quantity delta must be a non-zero integer.');
  });

  suite.it('fetchKitchenOrders should return only PREPARING orders', async () => {
    const calls: FetchCall[] = [];
    queueFetch(
      [
        {
          ok: true,
          jsonData: [
            { id: 1, status: 'PREPARING' },
            { id: 2, status: 'PLACED' },
            { id: 3, status: 'PREPARING' },
            { id: 4, status: 'READY' },
          ],
        },
      ],
      calls
    );

    const result = await fetchKitchenOrders();
    expect(result.length).toBe(2);
    expect(result[0].status).toBe('PREPARING');
    expect(result[1].status).toBe('PREPARING');
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/orders/allOrders');
  });
});

(async () => {
  console.log('Running Order Service Tests...\n');
  const results = await suite.run();

  let totalTests = 0;
  let passedTests = 0;

  results.forEach(suiteResult => {
    console.log(`${suiteResult.name}`);
    suiteResult.results.forEach(test => {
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

  globalThis.fetch = originalFetch;
  console.log(`\n${passedTests}/${totalTests} tests passed\n`);
})();
