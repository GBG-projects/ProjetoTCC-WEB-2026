import LivreClient from "../LivreClient";

export default async function Flashcard({ params }: { params: Promise<{ livre_id: string }> }) {
  const { livre_id } = await params;
  return <LivreClient livre_id={livre_id} />;
}