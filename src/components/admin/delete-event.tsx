"use client";
import { useRouter } from "next/navigation";
import { DeleteButton } from "./confirm";

export function DeleteEvent({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  return <DeleteButton path={`events?id=${id}`} name={title} onDeleted={() => router.refresh()} />;
}
