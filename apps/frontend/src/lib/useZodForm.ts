'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type {
  DefaultValues,
  FieldValues,
  Resolver,
  UseFormProps,
  UseFormReturn,
} from 'react-hook-form';
import type { z } from 'zod';

interface UseZodFormOptions<TValues extends FieldValues> extends Omit<
  UseFormProps<TValues>,
  'resolver' | 'defaultValues'
> {
  defaultValues: DefaultValues<TValues>;
}

/**
 * `useForm` pre-wired to a zod schema, so every form validates against the same
 * rules the backend enforces.
 */
export function useZodForm<TValues extends FieldValues>(
  schema: z.ZodType<TValues, TValues>,
  options: UseZodFormOptions<TValues>,
): UseFormReturn<TValues> {
  return useForm<TValues>({
    resolver: zodResolver(schema) as Resolver<TValues>,
    mode: 'onSubmit',
    ...options,
  });
}
