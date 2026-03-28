import { suite, expect } from '../assertions';
import { apiClient } from '../../api/apiClient';

type FetchCall = {
  url: string;
  init?: RequestInit;
};

const originalFetch = globalThis.fetch;

suite.describe('API Client Tests', () => {
  suite.it('GET should include credentials and return parsed JSON', async () => {
    const calls: FetchCall[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return {
        ok: true,
        json: async () => ({ ok: true, items: [1, 2] }),
      } as Response;
    }) as typeof fetch;

    const result = await apiClient.get<{ ok: boolean; items: number[] }>('/api/v1/menu');

    expect(result.ok).toBe(true);
    expect(result.items.length).toBe(2);
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe('/api/v1/menu');
    expect((calls[0].init?.credentials as string) || '').toBe('include');
  });

  suite.it('GET should return mockData when fetch throws', async () => {
    globalThis.fetch = (async () => {
      throw new Error('network down');
    }) as typeof fetch;

    const fallback = { items: [{ id: 1 }] };
    const result = await apiClient.get('/api/v1/menu', { mockData: fallback });
    expect(result).toEqual(fallback);
  });

  suite.it('POST should send JSON body and credentials', async () => {
    const calls: FetchCall[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return {
        ok: true,
        json: async () => ({ id: 10 }),
      } as Response;
    }) as typeof fetch;

    const payload = { title: 'Dish', price_usd: 9.5 };
    const result = await apiClient.post<{ id: number }>('/api/v1/menu/item', payload);

    expect(result.id).toBe(10);
    expect(calls.length).toBe(1);
    expect(calls[0].url).toBe('/api/v1/menu/item');
    expect((calls[0].init?.method as string) || '').toBe('POST');
    expect((calls[0].init?.credentials as string) || '').toBe('include');
    expect((calls[0].init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect(calls[0].init?.body as string).toBe(JSON.stringify(payload));
  });

  suite.it('PUT should throw response text on non-ok response', async () => {
    globalThis.fetch = (async () => {
      return {
        ok: false,
        text: async () => 'Validation failed',
      } as Response;
    }) as typeof fetch;

    let thrown = '';
    try {
      await apiClient.put('/api/v1/menu/item/5', { title: '' });
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(thrown).toBe('Validation failed');
  });

  suite.it('DELETE should include method and throw on non-ok', async () => {
    const calls: FetchCall[] = [];
    globalThis.fetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return {
        ok: false,
        text: async () => 'Delete failed',
      } as Response;
    }) as typeof fetch;

    let thrown = '';
    try {
      await apiClient.delete('/api/v1/menu/item/7');
    } catch (e: any) {
      thrown = String(e?.message || '');
    }

    expect(calls.length).toBe(1);
    expect((calls[0].init?.method as string) || '').toBe('DELETE');
    expect((calls[0].init?.credentials as string) || '').toBe('include');
    expect(thrown).toBe('Delete failed');
  });
});

(async () => {
  console.log('Running API Client Tests...\n');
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
