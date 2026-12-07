import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { parseFormData } from '@/lib/validation';

const schema = z.object({ name: z.string().min(2), age: z.coerce.number().int().min(18) });

describe('parseFormData', () => {
  it('returns the parsed data', () => {
    const form = new FormData();
    form.set('name', 'Ana');
    form.set('age', '30');
    expect(parseFormData(form, schema)).toEqual({ data: { name: 'Ana', age: 30 } });
  });

  it("returns each field's messages, in Spanish", () => {
    const form = new FormData();
    form.set('name', 'A');
    form.set('age', '12');
    const result = parseFormData(form, schema);
    expect(result.fieldErrors?.['name']?.[0]).toMatch(/Demasiado pequeño/);
    expect(result.fieldErrors?.['age']).toHaveLength(1);
  });
});
