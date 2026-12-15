import { requireStaff } from "@/lib/admin";
import { BusinessForm } from "../../business-form";

export default async function NewBusiness() {
  await requireStaff("editor");
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Add a place</h1>
        <p className="text-sm text-muted">New places start as drafts and go through review before they're published. Only add information you can attribute to a source.</p>
      </div>
      <BusinessForm />
    </div>
  );
}
