import { redirect } from 'next/navigation';

// Legacy discovery entry now uses the common streams-and-subjects page.
export function DiscoverInterestsPage() {
  redirect('/before-al/streams-and-subjects?explore=1');
}
