import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

/** Kolom halaman ponsel. */
export function Screen({ children, hasNav = true }: { children: ReactNode; hasNav?: boolean }) {
  return (
    <div className={`mx-auto min-h-screen max-w-md px-6 pt-10 ${hasNav ? 'pb-36' : 'pb-12'}`}>
      {children}
    </div>
  );
}

export function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="-ml-1 inline-flex min-h-[48px] items-center gap-1 px-1 text-[17px] font-medium text-mist transition hover:text-charcoal"
    >
      <ChevronLeft className="h-5 w-5" strokeWidth={2.5} />
      Kembali
    </button>
  );
}

/** Judul tulisan tangan + subjudul yang mudah dibaca. */
export function HandTitle({
  title,
  subtitle,
  kicker,
  className = '',
}: {
  title: string;
  subtitle?: string;
  kicker?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      {kicker && <p className="text-[16px] font-medium text-mist">{kicker}</p>}
      <h1 className="font-hand text-[44px] font-bold leading-[1.02] text-charcoal">{title}</h1>
      {subtitle && <p className="mt-2 text-[17px] leading-snug text-mist">{subtitle}</p>}
    </div>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <h2 className="text-[15px] font-semibold uppercase tracking-wider text-mist">{children}</h2>;
}

export function Chip({
  active,
  onClick,
  children,
  disabled,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`min-h-[48px] rounded-full border-2 px-5 text-[17px] font-medium transition disabled:opacity-50 ${
        active
          ? 'border-charcoal bg-charcoal text-cream'
          : 'border-line bg-card text-charcoal hover:border-charcoal/40'
      }`}
    >
      {children}
    </button>
  );
}

/** Halaman jurnal: kartu kertas dengan bayangan lembut. `tape` menambah selotip di atasnya. */
export function Page({
  children,
  className = '',
  tape = false,
}: {
  children: ReactNode;
  className?: string;
  tape?: boolean;
}) {
  return (
    <div
      className={`relative rounded-[18px] border border-line bg-card p-5 shadow-page ${tape ? 'tape' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function ListRow({
  title,
  subtitle,
  onClick,
  icon,
}: {
  title: string;
  subtitle?: string;
  onClick: () => void;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[64px] w-full items-center gap-4 border-b border-dashed border-line py-4 text-left transition hover:bg-card/60"
    >
      {icon && <span className="shrink-0 text-mist">{icon}</span>}
      <span className="flex-1">
        <span className="block text-[19px] font-semibold text-charcoal">{title}</span>
        {subtitle && <span className="mt-0.5 block text-[16px] text-mist">{subtitle}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-charcoal" strokeWidth={2.5} />
    </button>
  );
}

type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon?: ReactNode;
  /** sm = 48px, md = 56px, lg = 64px tinggi minimum. */
  size?: ButtonSize;
  /** Selebar isinya, bukan selebar kolom. */
  fit?: boolean;
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'min-h-[48px] px-4 text-[16px]',
  md: 'min-h-[56px] px-5 text-[18px]',
  lg: 'min-h-[64px] px-5 text-[20px]',
};

/** `className` hanya untuk margin/posisi; ukuran lewat `size` & `fit` agar kelas tidak bentrok. */
function buttonClass(variant: string, size: ButtonSize = 'md', fit = false, className = '') {
  return `flex items-center justify-center gap-2.5 rounded-[16px] font-bold transition active:scale-[0.99] disabled:opacity-50 ${
    SIZE_CLASS[size]
  } ${fit ? 'w-auto' : 'w-full'} ${variant} ${className}`;
}

export function PrimaryButton({ className, children, icon, size, fit, ...rest }: ButtonProps) {
  return (
    <button type="button" {...rest} className={buttonClass('bg-pine text-white hover:bg-pine-dark', size, fit, className)}>
      {icon}
      {children}
    </button>
  );
}

export function RecordButton({ className, children, icon, size, fit, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={buttonClass('bg-terracotta text-white hover:bg-terracotta/90', size, fit, className)}
    >
      {icon}
      {children}
    </button>
  );
}

export function OutlineButton({ className, children, icon, size, fit, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className={buttonClass(
        'border-2 border-charcoal/80 bg-transparent text-charcoal hover:bg-charcoal/5',
        size,
        fit,
        className
      )}
    >
      {icon}
      {children}
    </button>
  );
}

/** Tombol "Dengar"; berubah menjadi "Jeda" saat diputar. */
export function ListenButton({
  playing,
  onClick,
  label = 'Dengar',
  compact = false,
}: {
  playing: boolean;
  onClick: () => void;
  label?: string;
  compact?: boolean;
}) {
  const Icon = playing ? Pause : Play;
  return (
    <OutlineButton
      onClick={onClick}
      aria-pressed={playing}
      size={compact ? 'sm' : 'md'}
      fit={compact}
      icon={<Icon className="h-5 w-5" strokeWidth={2.5} />}
    >
      {playing ? 'Jeda' : label}
    </OutlineButton>
  );
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[18px] border-2 border-dashed border-line px-5 py-7 text-center text-[17px] leading-relaxed text-mist">
      {children}
    </p>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-[14px] border border-terracotta/40 bg-card px-4 py-3 text-[15px] text-terracotta">
      {children}
    </p>
  );
}

export function Toast({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-4 z-50 mx-auto w-fit max-w-[90%] animate-fade-up rounded-full bg-charcoal px-5 py-3 text-[16px] text-cream shadow-lg"
    >
      {message}
    </div>
  );
}
