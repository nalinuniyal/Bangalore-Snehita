import { EmptyState, ButtonLink } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <EmptyState icon="🧭" title="We couldn't find that place" body="It may have been removed or hasn't been published yet." action={<ButtonLink href="/explore">Explore places</ButtonLink>} />
    </div>
  );
}
