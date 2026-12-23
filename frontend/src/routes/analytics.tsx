import { createFileRoute } from '@tanstack/react-router';
import Analytics from '@/features/nutrifit/pages/Analytics';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/analytics')({ head: () => pageHead('Progress & analytics', 'Review weekly and monthly nutrition, fitness, hydration, and sleep trends.'), component: Analytics });
