import { MOCK_PROFILES, MOCK_EXPENSES, MOCK_RENT_PAYMENTS, MOCK_SYSTEM_CONFIG, MOCK_BOOKINGS } from './mockData';

// Mocking Supabase for local-only operation
class MockSupabase {
  from(table: string) {
    const dataMap: any = {
      'profiles': MOCK_PROFILES,
      'expenses': MOCK_EXPENSES,
      'rent_payments': MOCK_RENT_PAYMENTS,
      'system_config': MOCK_SYSTEM_CONFIG,
      'bookings': MOCK_BOOKINGS
    };

    const data = dataMap[table] || [];

    return {
      select: (query: string = '*') => {
        return {
          order: (col: string, options?: any) => ({ data, error: null }),
          eq: (col: string, val: any) => ({
            eq: (col2: string, val2: any) => ({
              single: () => ({ data: data.find((item: any) => item[col] === val && item[col2] === val2), error: null }),
              data: data.filter((item: any) => item[col] === val && item[col2] === val2),
              error: null
            }),
            single: () => ({ data: data.find((item: any) => item[col] === val), error: null }),
            data: data.filter((item: any) => item[col] === val),
            error: null
          }),
          single: () => ({ data: data[0], error: null }),
          data,
          error: null
        };
      },
      insert: (values: any[]) => {
        data.push(...values.map((v, i) => ({ id: Math.random().toString(36), created_at: new Date().toISOString(), ...v })));
        return { data: values, error: null };
      },
      upsert: (value: any) => {
        const index = data.findIndex((item: any) => item.name === value.name);
        if (index > -1) {
          data[index] = { ...data[index], ...value };
        } else {
          data.push({ id: Math.random().toString(36), ...value });
        }
        return { data: value, error: null };
      },
      update: (value: any) => {
        return {
          eq: (col: string, val: any) => {
            const item = data.find((i: any) => i[col] === val);
            if (item) Object.assign(item, value);
            return { data: item, error: null };
          }
        };
      },
      delete: () => {
        return {
          eq: (col: string, val: any) => {
             // simplify delete
             return { error: null };
          }
        }
      }
    };
  }
}

export const supabase = new MockSupabase() as any;
