import type { ReactNode } from "react";

type ChartCardProps = {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  action?: ReactNode;
};

export default function ChartCard({ title, description, children, action }: ChartCardProps) {
  return (
    <section className="panel p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
