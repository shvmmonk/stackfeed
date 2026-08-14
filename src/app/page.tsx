import { getItems } from "@/lib/data";
import { Feed } from "@/components/Feed";
import { AuthProvider } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const initial = await getItems({ type: "all", limit: 20 });

  return (
    <div className="h-dvh w-full overflow-hidden">
      <AuthProvider>
        <Feed initial={initial} />
      </AuthProvider>
    </div>
  );
}