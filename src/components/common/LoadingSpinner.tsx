/** 一覧・タイムラインの読み込み中に表示する行のプレースホルダー。 */
export default function LoadingSpinner({ message = "読み込み中" }: { message?: string }) {
  return (
    <div role="status" aria-label={message} className="space-y-3 p-4 sm:p-5">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="skeleton h-9" />
      ))}
    </div>
  );
}
