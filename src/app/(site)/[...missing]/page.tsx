import { notFound } from "next/navigation";

// Gives unknown addresses the site's own "not found" page, with its header and footer.
export default function Missing() {
  notFound();
}
