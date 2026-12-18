import type { Person, Story } from "./types";

export interface StoryGroup {
  key: string;
  person: Person;
  stories: Story[];
  latestAt: string;
  allSeen: boolean;
  firstUnseenIndex: number;
  isOwn: boolean;
}

export function isSamePerson(a: Pick<Person, "id" | "handle">, b: Pick<Person, "id" | "handle">) {
  if (a.id && b.id) return a.id === b.id;
  return a.handle === b.handle;
}

/**
 * Groups active 24h stories by profile so each user appears once in the stories strip
 * and plays through all of their stories in chronological order.
 */
export function groupStoriesByProfile(
  stories: Story[],
  seenStoryIds: string[],
  currentUser: Pick<Person, "id" | "handle">
): {
  ownGroup: StoryGroup | null;
  otherGroups: StoryGroup[];
  allGroups: StoryGroup[];
} {
  const seenSet = new Set(seenStoryIds);
  const buckets = new Map<string, Story[]>();

  for (const story of stories) {
    const key = story.person.id || story.person.handle;
    const existing = buckets.get(key);
    if (existing) {
      existing.push(story);
    } else {
      buckets.set(key, [story]);
    }
  }

  let ownGroup: StoryGroup | null = null;
  const otherGroups: StoryGroup[] = [];

  for (const [key, list] of buckets.entries()) {
    const chronological = [...list].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    const latestStory = chronological[chronological.length - 1];
    const firstUnseen = chronological.findIndex((item) => !seenSet.has(item.id));
    const allSeen = firstUnseen === -1;
    const isOwn = isSamePerson(latestStory.person, currentUser);

    const group: StoryGroup = {
      key,
      person: latestStory.person,
      stories: chronological,
      latestAt: latestStory.createdAt,
      allSeen,
      firstUnseenIndex: allSeen ? 0 : firstUnseen,
      isOwn
    };

    if (isOwn) {
      ownGroup = group;
    } else {
      otherGroups.push(group);
    }
  }

  // Unseen friends first, then newest activity first
  otherGroups.sort((a, b) => {
    if (a.allSeen !== b.allSeen) return a.allSeen ? 1 : -1;
    return new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime();
  });

  const allGroups = ownGroup ? [ownGroup, ...otherGroups] : otherGroups;
  return { ownGroup, otherGroups, allGroups };
}
