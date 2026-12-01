import { ref } from 'vue';
import { api, ApiError } from './api';
import { copy } from './copy';
import { normalizeTag, suggestedTags } from '../shared/catalog';

/** Client-side check mirrors the server rule so mistakes show before submitting; the server still decides. */
export const MAX_INTERESTS = 12;

// Module-level so the request page and the interests page share one copy.
const tags = ref<string[]>([]),
  /** Custom interests stay on screen after being deselected (until reload) so they can be reselected. */
  customs = ref<string[]>([]),
  pending = ref(new Set<string>()),
  error = ref(''),
  notice = ref('');

function rememberCustoms(list: string[]) {
  for (const t of list) if (!suggestedTags.includes(t) && !customs.value.includes(t)) customs.value.push(t);
}

async function load() {
  const { profile } = await api<{ profile: { interests: string } }>('/profile/mine');
  tags.value = JSON.parse(profile.interests);
  rememberCustoms(tags.value);
}

/** Toggles one interest in place: no page-wide busy state, no refetch, no banner. Reverts and reports on failure. */
async function toggle(value: string) {
  if (pending.value.has(value)) return;
  const removing = tags.value.includes(value);
  error.value = '';
  notice.value = '';
  if (!removing && tags.value.length >= MAX_INTERESTS) {
    error.value = copy.interests.tooMany(MAX_INTERESTS);
    return;
  }
  const before = tags.value;
  pending.value.add(value);
  tags.value = removing ? tags.value.filter(t => t !== value) : [...tags.value, value];
  try {
    const { tag } = await api<{ tag: string }>(removing ? '/profile/removeInterest' : '/profile/addInterest', { tag: value });
    // The server may normalize a tag (alias or typo); show what it stored.
    if (!removing && tag !== value) tags.value = [...new Set(tags.value.map(t => (t === value ? tag : t)))];
    rememberCustoms(tags.value);
  } catch (e) {
    tags.value = before;
    error.value = e instanceof ApiError && e.status === 400 ? copy.interests.invalid : (e as Error).message;
  } finally {
    pending.value.delete(value);
  }
}

/** The custom box only ever adds; toggling there would silently remove an interest the user retyped. */
function addCustom(value: string) {
  const tag = normalizeTag(value);
  if (tags.value.includes(tag)) {
    notice.value = copy.interests.already(tag);
    return;
  }
  return toggle(tag);
}

export function useInterests() {
  return { tags, customs, pending, error, notice, load, toggle, addCustom };
}
