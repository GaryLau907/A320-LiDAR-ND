import { createFileRoute } from "@tanstack/react-router";
import { NdDisplay } from "@/nd/NdDisplay";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <NdDisplay />;
}
