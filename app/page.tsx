import { FeedClient } from "@/components/reader/feed-client";
import { ReaderShell } from "@/components/reader/reader-shell";

export default function HomePage() {
  return (
    <ReaderShell>
      <FeedClient />
    </ReaderShell>
  );
}
