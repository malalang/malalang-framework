import type { HTMLAttributes } from "react";

type CardProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  description?: string;
};

export function Card({ title, description, className = "", children, ...props }: CardProps) {
  return (
    <section className={`ui-card ${className}`.trim()} {...props}>
      {title ? <h2 className="ui-card__title">{title}</h2> : null}
      {description ? <p className="ui-card__description">{description}</p> : null}
      {children}
    </section>
  );
}
