import { createFileRoute } from '@tanstack/react-router';
import VitalsSleep from '@/features/nutrifit/pages/VitalsSleep';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/vitals-sleep')({ head: () => pageHead('Vitals & sleep', 'Record sample vitals, calculate BMI, and track your sleep habits.'), component: VitalsSleep });
