import { createFileRoute } from '@tanstack/react-router';
import { Signup } from '@/features/nutrifit/pages/Auth';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/signup')({ head: () => pageHead('Create an account', 'Start a sample personal wellness journey with NutriFit.'), component: Signup });
