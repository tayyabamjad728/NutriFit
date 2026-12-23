import { createFileRoute } from '@tanstack/react-router';
import Dashboard from '@/features/nutrifit/pages/Dashboard';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/')({ head: () => pageHead('Your wellness dashboard', 'Track your daily nutrition, steps, hydration, sleep, and personal wellness goals with NutriFit.'), component: Dashboard });
