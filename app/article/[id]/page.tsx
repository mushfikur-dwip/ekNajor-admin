import { ArticleClient } from "@/components/reader/article-client";
import { ReaderShell } from "@/components/reader/reader-shell";

type ArticlePageProps = {
  params: Promise<{ id: string }>;
};

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { id } = await params;

  return (
    <ReaderShell>
      <ArticleClient id={id} />
    </ReaderShell>
  );
}
