const INSTAGRAM_URL = "https://instagram.com/studio_sp_ace";
const REVALIDATE_SECONDS = 14400;
const MAX_POSTS = 8;

const FALLBACK_POSTS = [
  { id: "fallback-1", image: "/images/instagram/post-1.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-2", image: "/images/instagram/post-2.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-3", image: "/images/instagram/post-3.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-4", image: "/images/instagram/post-4.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-5", image: "/images/instagram/post-5.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-6", image: "/images/instagram/post-6.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-7", image: "/images/instagram/post-7.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
  { id: "fallback-8", image: "/images/instagram/post-8.jpg", permalink: INSTAGRAM_URL, alt: null, isVideo: false, isCarousel: false },
];

let memoryCache = { url: null, posts: null, expiresAt: 0 };

function resolveImageUrl(post) {
  if (post.sizes?.large?.mediaUrl) return post.sizes.large.mediaUrl;
  if (post.sizes?.medium?.mediaUrl) return post.sizes.medium.mediaUrl;
  if (post.mediaType === "VIDEO") return post.thumbnailUrl ?? null;
  return post.mediaUrl ?? post.thumbnailUrl ?? null;
}

function normalizePost(post) {
  const image = resolveImageUrl(post);
  if (!image) return null;

  const caption = (post.prunedCaption || post.caption || "").replace(/\s+/g, " ").trim();
  return {
    id: post.id ?? image,
    image,
    permalink: post.permalink || INSTAGRAM_URL,
    alt: caption ? caption.slice(0, 140) : null,
    isVideo: post.mediaType === "VIDEO",
    isCarousel: post.mediaType === "CAROUSEL_ALBUM",
  };
}

export async function getInstagramPosts() {
  const feedUrl = process.env.BEHOLD_FEED_URL?.trim();
  if (!feedUrl) return FALLBACK_POSTS;

  const now = Date.now();
  if (memoryCache.url === feedUrl && memoryCache.posts && now < memoryCache.expiresAt) {
    return memoryCache.posts;
  }

  try {
    const res = await fetch(feedUrl, { next: { revalidate: REVALIDATE_SECONDS } });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    const rawPosts = Array.isArray(data) ? data : (data?.posts ?? []);
    const posts = rawPosts.map(normalizePost).filter(Boolean).slice(0, MAX_POSTS);

    if (posts.length === 0) return FALLBACK_POSTS;

    memoryCache = {
      url: feedUrl,
      posts,
      expiresAt: now + REVALIDATE_SECONDS * 1000,
    };
    return posts;
  } catch (err) {
    console.error("[instagram] Behold fetch failed, showing fallback posts:", err);
    return FALLBACK_POSTS;
  }
}
