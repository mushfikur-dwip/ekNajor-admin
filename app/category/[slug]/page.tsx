import { FeedClient } from "@/components/reader/feed-client";
import { ReaderShell } from "@/components/reader/reader-shell";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;

  return (
    <ReaderShell>
      <FeedClient initialCategory={slug} />
    </ReaderShell>
  );
}
