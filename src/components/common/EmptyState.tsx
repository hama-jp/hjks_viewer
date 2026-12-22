"use client";

type EmptyStateProps = {
  message: string;
  detail?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
};

export default function EmptyState({ message, detail, action }: EmptyStateProps) {
  return (
    <div className="px-4 py-16 text-center">
      <p className="font-medium">{message}</p>
      {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
      {action && (
        <button type="button" onClick={action.onClick} className="control mt-5">
          {action.label}
        </button>
      )}
    </div>
  );
}
