# Ant Design Form + Zod Adapter & RFC 9457 Error Mapper

## 1. Reusable Zod Field Rule Adapter for AntD `Form`
Ant Design `Form` does not ship a built-in Zod resolver, so bridge a canonical Zod object schema cleanly with a small typed helper:

```ts
import type { RuleObject } from 'antd/es/form';
import type { z } from 'zod';

export function zodFieldRule<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  field: keyof T & string,
): RuleObject {
  return {
    async validator(_, value) {
      const fieldSchema = schema.shape[field];
      const result = fieldSchema.safeParse(value);
      if (!result.success) {
        throw new Error(result.error.issues[0]?.message ?? 'Invalid value');
      }
    },
  };
}
```

For cross-field refinements (e.g., password confirmation or date range), validate the full object schema with `schema.safeParse(form.getFieldsValue())` inside `onFinish` or a custom submit wrapper and map issues to exact fields via `form.setFields`.

## 2. Mapping Backend RFC 9457 Problem Details to AntD `Form`

```ts
import type { FormInstance } from 'antd';

export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  errors?: Array<{ field: string; message: string }>;
}

export function applyProblemDetailsToAntdForm(
  form: FormInstance,
  problem: ProblemDetails,
): string | null {
  if (problem.errors?.length) {
    form.setFields(
      problem.errors.map((e) => ({
        name: e.field.split('.'),
        errors: [e.message],
      })),
    );
    return null;
  }
  return problem.detail ?? problem.title;
}
```
