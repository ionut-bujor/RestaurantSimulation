
import { suite, expect } from './assertions';
import { mapMenuItemDtoToDomain, type BackendMenuItem } from '../services/menuMapper';
import { Category } from '../types';

suite.describe('Menu Mapper Robustness', () => {
  suite.it('maps full backend dto to domain model', () => {
    const dto: BackendMenuItem = {
      id: 12,
      title: 'Mole Poblano',
      price_usd: 18.5,
      desc: 'Rich sauce',
      img: 'https://img.local/mole.jpg',
      cat: 'Classic Mains',
      kcal: 630,
      dietary_flags: ['VEGAN', 'spicy', 'unknown_flag'],
      allergen_list: ['DAIRY', ' nuts ', 'not_real_allergen'],
    };

    const result = mapMenuItemDtoToDomain(dto);
    expect(result.id).toBe('12');
    expect(result.name).toBe('Mole Poblano');
    expect(result.price).toBe(18.5);
    expect(result.description).toBe('Rich sauce');
    expect(result.image).toBe('https://img.local/mole.jpg');
    expect(result.group).toBe('Classic Mains');
    expect(result.category).toBe(Category.MAINS);
    expect(result.tags.length).toBe(2);
    expect(result.tags).toInclude('Vegan');
    expect(result.tags).toInclude('Spicy');
    expect(result.allergens?.length).toBe(2);
    expect(result.allergens).toInclude('Dairy');
    expect(result.allergens).toInclude('Nuts');
  });

  suite.it('falls back to safe defaults when dto fields are missing', () => {
    const dto = {
      id: 101,
      title: '',
      price_usd: undefined,
      desc: undefined,
      img: undefined,
      cat: undefined,
    } as any;

    const result = mapMenuItemDtoToDomain(dto);
    expect(result.id).toBe('101');
    expect(result.name).toBe('Unknown Dish');
    expect(result.price).toBe(0);
    expect(result.description).toBe('');
    expect(result.image).toBe('');
    expect(result.category).toBe(Category.MAINS);
    expect(result.tags.length).toBe(0);
    expect((result.allergens || []).length).toBe(0);
  });

  suite.it('maps category names to expected domain categories', () => {
    const starters = mapMenuItemDtoToDomain({
      id: 1,
      title: 'Sea Starter',
      price_usd: 8,
      desc: 'a',
      img: 'x',
      cat: 'Seafood Starters',
    });

    const drinks = mapMenuItemDtoToDomain({
      id: 2,
      title: 'Juice',
      price_usd: 5,
      desc: 'b',
      img: 'y',
      cat: 'Beverages',
    });

    const fallback = mapMenuItemDtoToDomain({
      id: 3,
      title: 'Unknown Group',
      price_usd: 9,
      desc: 'c',
      img: 'z',
      cat: 'Not Mapped Group',
    });

    expect(starters.category).toBe(Category.STARTERS);
    expect(drinks.category).toBe(Category.DRINKS);
    expect(fallback.category).toBe(Category.MAINS);
  });
});

(async () => {
  console.log('Running Menu Mapper Tests...\n');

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
    console.log('');
  });

  console.log(`Results: ${passedTests}/${totalTests} tests passed\n`);
  
  if (passedTests === totalTests) {
    console.log('All tests passed!');
  } else {
    console.log(`${totalTests - passedTests} test(s) failed`);
  }
})();