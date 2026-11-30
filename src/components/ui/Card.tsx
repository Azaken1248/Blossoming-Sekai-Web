import type { ReactNode } from "react";

interface CardProps {
  readonly title?: string;
  readonly icon?: string;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
  readonly id?: string;
}

const Card = ({ title, icon, actions, children, className = "", id }: CardProps) => (
  <section
    id={id}
    aria-label={title}
    className={`bg-(--ctp-surface0) border border-(--ctp-surface1) rounded-2xl p-4 sm:p-6 min-w-0 ${className}`}
  >
    {(title || actions) && (
      <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
        {title && (
          <h2 className="m-0 flex items-center gap-2 text-[1.05rem] sm:text-[1.15rem] font-bold text-(--miku-primary)">
            {icon && <i className={icon} aria-hidden="true"></i>}
            {title}
          </h2>
        )}
        {actions}
      </header>
    )}
    {children}
  </section>
);

export default Card;
