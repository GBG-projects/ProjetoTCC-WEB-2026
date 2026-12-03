'use client'

import { useRouter } from "next/navigation";
import LivrePage from "@/app/components/SessionStudy/methodsPages/livre/LivrePage";

export default function LivreClient({ livre_id }: { livre_id: string }) {
  const router = useRouter();
  return <LivrePage livre_id={livre_id} onVoltar={() => router.back()} />;
}