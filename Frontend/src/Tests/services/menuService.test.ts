import { suite, expect } from '../assertions';
import { menuService } from '../../services/menuService';
import { apiClient } from '../../api/apiClient';
import { MOCK_MENU_ITEMS } from '../../mockData';

const originalGet = apiClient.get;
const originalPost = apiClient.post;
const originalPut = apiClient.put;
const originalDelete = apiClient.delete;

suite.describe('Menu Service Tests', () => {
  suite.it('fetchMenuItems should map backend dto into domain model', async () => {
    (apiClient as any).get = async () => ([
      {
        id: 1,
        title: 'Taco',
        price_usd: 12.99,
        desc: 'Delicious taco',
        img: 'https://example.com/taco.jpg',
        cat: 'Classic Mains',
        dietary_flags: ['SPICY'],
        allergen_list: ['DAIRY'],
      },
    ]);

    const result = await menuService.fetchMenuItems();

    expect(result.length).toBe(1);
    expect(result[0].id).toBe('1');
    expect(result[0].name).toBe('Taco');
    expect(result[0].price).toBe(12.99);
    expect(result[0].tags).toInclude('Spicy');
    expect(result[0].allergens).toInclude('Dairy');
  });

  suite.it('fetchMenuItems should return mock menu when backend returns empty list', async () => {
    (apiClient as any).get = async () => [];

    const result = await menuService.fetchMenuItems();
    expect(result.length).toBe(MOCK_MENU_ITEMS.length);
    expect(result[0].name).toBe(MOCK_MENU_ITEMS[0].name);
  });

  suite.it('fetchMenuItems should return mock menu when api throws', async () => {
    (apiClient as any).get = async () => {
      throw new Error('backend down');
    };

    const result = await menuService.fetchMenuItems();
    expect(result.length).toBe(MOCK_MENU_ITEMS.length);
  });

  suite.it('addMenuItem should call apiClient.post with expected endpoint', async () => {
    let capturedPath = '';
    let capturedBody: any = null;
    (apiClient as any).post = async (path: string, body: unknown) => {
      capturedPath = path;
      capturedBody = body;
      return { id: 9, ...body };
    };

    await menuService.addMenuItem({
      title: 'A',
      price_usd: 10,
      desc: 'B',
      img: 'C',
      cat: 'Classic Mains',
    });

    expect(capturedPath).toBe('/api/v1/menu/item');
    expect(capturedBody.title).toBe('A');
  });

  suite.it('updateMenuItem should call apiClient.put with id in endpoint', async () => {
    let capturedPath = '';
    (apiClient as any).put = async (path: string, body: unknown) => {
      capturedPath = path;
      return { id: 22, ...body };
    };

    await menuService.updateMenuItem(22, { title: 'Updated' });
    expect(capturedPath).toBe('/api/v1/menu/item/22');
  });

  suite.it('deleteMenuItem should call apiClient.delete with id in endpoint', async () => {
    let capturedPath = '';
    (apiClient as any).delete = async (path: string) => {
      capturedPath = path;
      return { id: 30 };
    };

    await menuService.deleteMenuItem(30);
    expect(capturedPath).toBe('/api/v1/menu/item/30');
  });
});

(async () => {
  console.log('Running Menu Service Tests...\n');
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
        console.log(`  ❌ ${test.name}`);
        console.log(`     Error: ${test.error}`);
      }
    });
  });

  (apiClient as any).get = originalGet;
  (apiClient as any).post = originalPost;
  (apiClient as any).put = originalPut;
  (apiClient as any).delete = originalDelete;
  console.log(`\n${passedTests}/${totalTests} tests passed\n`);
})();
