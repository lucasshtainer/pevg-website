import { Button, PageTop } from "@/components/public/ui";

export default function NotFound() {
  return (
    <>
      <PageTop tab={{ label: "Page not found", heading: "", tone: "blue", art: "midtown", imageUrl: "" }} />
      <div className="wrap space-y-6 py-14 sm:py-20">
        <p className="text-lg">This page may have moved, or the link may be wrong.</p>
        <Button href="/">Go to the home page</Button>
      </div>
    </>
  );
}
