import { Link } from '@tanstack/react-router';
import { Activity, Leaf, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui';

// Shown to anyone who is not logged in.
export default function Welcome() {
  return <div className="auth-page">
    <section className="auth-story">
      <div className="brand"><Activity size={32}/><span>NutriFit.</span></div>
      <Leaf size={90} strokeWidth={1} className="mt-16 opacity-80"/>
      <h1>A healthier you.<br/>One day at a time.</h1>
      <p>Eat well, move more, rest better. Your personal wellness journey starts with a small step.</p>
      <p className="mt-12 text-xs">YOUR WELLNESS. YOUR PACE.</p>
    </section>
    <section className="auth-form"><div className="auth-form-inner">
      <div className="mb-10 flex items-center gap-2 text-2xl font-bold text-primary"><Activity/> NutriFit.</div>
      <h2>Welcome to NutriFit</h2>
      <p className="text-sm leading-6 text-muted-foreground">Log in to see your personal dashboard, or create a free account to start tracking your meals, workouts, sleep and goals.</p>
      <div className="mt-8 grid gap-3">
        <Button asChild className="w-full"><Link to="/login">Log in <ArrowRight/></Link></Button>
        <Button asChild variant="outline" className="w-full"><Link to="/signup">Create an account</Link></Button>
      </div>
    </div></section>
  </div>;
}
