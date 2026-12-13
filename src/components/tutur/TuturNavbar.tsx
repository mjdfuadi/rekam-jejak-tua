import type { LucideIcon } from 'lucide-react';

export interface NavItem<T extends string> {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface TuturNavbarProps<T extends string> {
  items: NavItem<T>[];
  active: T;
  onChange: (id: T) => void;
}

/** Navigasi bawah dengan ikon + label teks (lebih mudah dipahami lansia). */
export function TuturNavbar<T extends string>({ items, active, onChange }: TuturNavbarProps<T>) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {items.map(({ id, label, icon: Icon, badge }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[76px] flex-col items-center justify-center gap-1 text-[14px] font-semibold transition ${
                isActive ? 'text-pine' : 'text-mist hover:text-charcoal'
              }`}
            >
              <span className="relative">
                <Icon className="h-7 w-7" strokeWidth={isActive ? 2.5 : 2} />
                {badge ? (
                  <span className="absolute -right-3 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-terracotta px-1 text-[12px] font-bold text-white">
                    {badge}
                  </span>
                ) : null}
              </span>
              <span>{label}</span>
              <span
                aria-hidden="true"
                className={`absolute bottom-1.5 h-[3px] w-7 rounded-full ${isActive ? 'bg-pine' : 'bg-transparent'}`}
              />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
