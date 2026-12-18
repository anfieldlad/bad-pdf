type AttributionProps = {
  className?: string;
};

export function Attribution({ className = '' }: AttributionProps) {
  return (
    <p className={`creator-credit ${className}`.trim()}>
      Created by{' '}
      <a className="creator-link" href="https://badai.tech/" target="_blank" rel="noreferrer">
        BAD AI
      </a>
    </p>
  );
}

