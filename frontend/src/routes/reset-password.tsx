import { createFileRoute } from '@tanstack/react-router';
import { ResetPassword } from '@/features/nutrifit/pages/Auth';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/reset-password')({ head: () => pageHead('Reset password', 'Set a new password for your NutriFit account.'), component: ResetPassword });
