import Link from 'next/link';
import Image from 'next/image';
import type posts from '@/content/engineering-journal.json';
export function JournalCards({
  items,
  compact = false,
}: {
  items: typeof posts;
  compact?: boolean;
}) {
  return (
    <div className={compact ? 'ej-grid ej-compact' : 'ej-grid'}>
      {items.map((post, index) => (
        <Link className="ej-card" key={post.slug} href={'/blog/' + post.slug}>
          <Image
            unoptimized
            loading={!compact && index < 2 ? 'eager' : 'lazy'}
            src={post.imagePath}
            alt={post.imageAlt}
            width={1400}
            height={788}
          />
          <div>
            <p className="ej-meta">
              {post.category} · {post.minutes} min read
            </p>
            <h2>{post.title}</h2>
            {!compact && (
              <>
                <p>{post.description}</p>
                <p className="ej-meta">
                  <time dateTime={post.publishedAt}>
                    {new Date(
                      post.publishedAt + 'T12:00:00Z'
                    ).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </time>
                </p>
              </>
            )}
          </div>
        </Link>
      ))}
    </div>
  );
}
