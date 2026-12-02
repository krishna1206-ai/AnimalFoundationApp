import { PostsList } from '@/components/PostsList';

/** Home "Most Recent" posts (shown in the client's Home → Most Recent). */
export default function RecentScreen() {
  return <PostsList kind="recent" />;
}
