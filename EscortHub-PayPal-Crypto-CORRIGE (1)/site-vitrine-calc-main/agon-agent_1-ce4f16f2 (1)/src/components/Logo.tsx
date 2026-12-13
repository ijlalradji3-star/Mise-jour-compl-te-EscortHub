import { Flame } from 'lucide-react';

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-black uppercase tracking-[0.08em] sm:text-2xl">
      <Flame size={compact ? 18 : 22} className="text-accent" />
      Escort<span className="text-accent">Hub</span>
    </span>
  );
}
