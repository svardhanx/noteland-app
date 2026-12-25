
export default function FieldError({ message }: { message?: string }) {
  return <p className="text-error text-sm font-semibold">{message}</p>;
}
