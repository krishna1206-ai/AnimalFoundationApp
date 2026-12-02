import { PostsList } from '@/components/PostsList';

/** Explore category posts (shown at the top of their category in the client's Explore tab). */
export default function PostsScreen() {
  return <PostsList kind="category" />;
}
