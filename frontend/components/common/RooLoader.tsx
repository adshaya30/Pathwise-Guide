interface RooLoaderProps {
  label: string;
  size?: 'page' | 'inline' | 'chat';
}

export function RooLoader({ label, size = 'inline' }: RooLoaderProps) {
  return (
    <div role="status" className={`pw-roo-loader pw-roo-loader--${size}`}>
      <span className="pw-roo-scene" aria-hidden="true">
        <span className="pw-roo" />
      </span>
      <span>{label}</span>
    </div>
  );
}
