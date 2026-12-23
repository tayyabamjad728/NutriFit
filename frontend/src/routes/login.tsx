import { createFileRoute } from '@tanstack/react-router';
import { Login } from '@/features/nutrifit/pages/Auth';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/login')({ head: () => pageHead('Log in', 'Return to your NutriFit wellness dashboard.'), component: Login });
