const TECHNOLOGIES = ['Next.js', 'React', 'TypeScript', 'Node.js', 'Tailwind CSS', 'Supabase', 'FlutterFlow', 'AWS', 'Three.js', 'IA'];

export function TechMarquee() {
  return (
    <div className="overflow-hidden py-16 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max animate-marquee">
        {[false, true].map((copy) => (
          <ul key={String(copy)} aria-hidden={copy} className="flex shrink-0">
            {TECHNOLOGIES.map((tech) => (
              <li key={tech} className="px-8 font-display text-3xl whitespace-nowrap text-accent/70 md:text-5xl">{tech}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
