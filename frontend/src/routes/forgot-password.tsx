import { createFileRoute } from '@tanstack/react-router';
import { ForgotPassword } from '@/features/nutrifit/pages/Auth';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/forgot-password')({ head: () => pageHead('Forgot password', 'Preview the NutriFit password reset request experience.'), component: ForgotPassword });
