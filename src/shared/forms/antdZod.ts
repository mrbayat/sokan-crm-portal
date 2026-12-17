import type { FormInstance } from 'antd';
import type { RuleObject } from 'antd/es/form';
import type { z } from 'zod';
import type { ProblemDetails } from '@/shared/api/problemDetails';

export function zodFieldRule<T extends z.ZodRawShape>(
  schema: z.ZodObject<T>,
  field: keyof T & string,
  translate?: (key: string) => string,
): RuleObject {
  return {
    async validator(_, value: unknown) {
      const fieldSchema = schema.shape[field];
      if (!fieldSchema) {
        return;
      }
      const result = fieldSchema.safeParse(value);
      if (!result.success) {
        const raw = result.error.issues[0]?.message ?? 'validation.invalid';
        const rawMessage = raw === 'Required' ? 'validation.required' : raw;
        const message = translate ? translate(rawMessage) : rawMessage;
        throw new Error(message);
      }
    },
  };
}

export function applyProblemDetailsToAntdForm(
  form: FormInstance,
  problem: ProblemDetails,
): string | null {
  if (problem.errors && problem.errors.length > 0) {
    form.setFields(
      problem.errors.map((err) => ({
        name: err.field.split('.'),
        errors: [err.message],
      })),
    );
    return null;
  }

  return problem.detail ?? problem.title;
}
