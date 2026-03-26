import { suite, expect } from '../assertions';
import {
  createOrder,
  addItemToOrder,
  getOrdersByTable,
  cancelOrder,
  confirmOrder,
  deliverOrder,
  updateOrderItem,
  getAllOrders,
  markOrderReady,
} from '../../api/orderapi';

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

suite.describe('Order API Tests', () => {
  suite.it('createOrder should POST to /orders with credentials and json body', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: true, jsonData: { id: 11 } }], calls);

    const result = await createOrder({ tableNumber: 4 });

    expect(result.id).toBe(11);
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/orders');
    expect((calls[0].init?.method as string) || '').toBe('POST');
    expect((calls[0].init?.credentials as string) || '').toBe('include');
    expect((calls[0].init?.body as string) || '').toBe(JSON.stringify({ tableNumber: 4 }));
  });

  suite.it('addItemToOrder should POST to order items endpoint', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: true, jsonData: { id: 11, items: [] } }], calls);

    await addItemToOrder(11, { id: 7, quantity: 2 });

    expect(calls[0].url).toBe('http://localhost:8080/api/v1/orders/11/items');
    expect((calls[0].init?.method as string) || '').toBe('POST');
  });

  suite.it('getOrdersByTable should GET expected waiter endpoint', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: true, jsonData: [{ id: 1 }] }], calls);

    const result = await getOrdersByTable(8);
    expect(result.length).toBe(1);
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/waiterDashboard/table/8');
    expect((calls[0].init?.method as string) || '').toBe('GET');
  });

  suite.it('cancelOrder should return null for 204 no content', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: true, status: 204, statusText: 'No Content', textData: '' }], calls);

    const result = await cancelOrder(20);
    expect(result).toBe(null);
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/waiterDashboard/cancelOrder/20');
    expect((calls[0].init?.method as string) || '').toBe('DELETE');
  });

  suite.it('cancelOrder should parse response body when present', async () => {
    const calls: FetchCall[] = [];
    queueFetch([
      { ok: true, status: 200, statusText: 'OK', textData: JSON.stringify({ id: 31, status: 'CANCELLED' }) },
    ], calls);

    const result = await cancelOrder(31);
    expect(result.id).toBe(31);
  });

  suite.it('orderapi methods should throw on non-ok response', async () => {
    const calls: FetchCall[] = [];
    queueFetch([{ ok: false, status: 500, statusText: 'Server Error', textData: 'Boom' }], calls);

    let thrown = '';
    try {
      await confirmOrder(99);
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(thrown.includes('HTTP 500')).toBe(true);
    expect(calls[0].url).toBe('http://localhost:8080/api/v1/waiterDashboard/confirmOrder/99');
  });

  suite.it('deliverOrder/updateOrderItem/getAllOrders/markOrderReady should hit expected endpoints', async () => {
    const calls: FetchCall[] = [];
    queueFetch(
      [
        { ok: true, jsonData: { id: 1 } },
        { ok: true, jsonData: { id: 1 } },
        { ok: true, jsonData: [{ id: 1 }] },
        { ok: true, jsonData: { id: 1, status: 'READY' } },
      ],
      calls
    );

    await deliverOrder(1);
    await updateOrderItem(1, 15, { quantityDelta: 1 });
    await getAllOrders();
    await markOrderReady(1);

    expect(calls[0].url).toBe('http://localhost:8080/api/v1/waiterDashboard/deliverOrder/1');
    expect(calls[1].url).toBe('http://localhost:8080/api/v1/waiterDashboard/orders/1/items/15');
    expect(calls[2].url).toBe('http://localhost:8080/api/v1/orders/allOrders');
    expect(calls[3].url).toBe('http://localhost:8080/api/v1/kitchenDashboard/readyOrder/1');
  });
});

(async () => {
  console.log('Running Order API Tests...\n');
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
