import { createFileRoute } from "@tanstack/react-router";
import { UserAuth } from "@/components/UserAuth";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "User Sign In — OpenTender" },
      { name: "description", content: "Sign in or create an OpenTender user account." },
    ],
  }),
  component: UserLoginPage,
});

function UserLoginPage() {
  return (
    <div className="mx-auto max-w-lg px-6 py-16">
      <div className="mb-8">
        <p className="label-caps mb-3 text-gov-accent">Contractor & Citizen Access</p>
        <h1 className="mb-3 text-4xl font-bold">Your OpenTender account</h1>
        <p className="text-muted-foreground">
          Create a user account for future vendor submissions, saved tenders, and account activity.
        </p>
      </div>
      <UserAuth />
    </div>
  );
}
