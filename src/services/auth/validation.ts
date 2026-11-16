import { z } from 'zod';

export const emailSignInSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});
export const registrationSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    email: z.string().trim().email(),
    password: z.string().min(6),
    confirmation: z.string(),
  })
  .refine(value => value.password === value.confirmation, {
    path: ['confirmation'],
    message: 'Passwords must match',
  });

export interface AuthFormValues {
  name: string;
  email: string;
  password: string;
  confirmation: string;
}
