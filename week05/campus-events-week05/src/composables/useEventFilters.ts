import { computed, ref, type Ref } from "vue";
import type { CampusEvent, Category } from "../types";

// TODO E1 (refactor): move the filtering logic from week 4's EventList.vue here,
// so any page can reuse it. Return { search, category, visible }.
// The test "filters the list with the search box" in EventsPage.test.ts checks it.
export function useEventFilters(events: Ref<CampusEvent[]>) {
  const search = ref("");
  const category = ref<Category | "all">("all");
  const visible = computed(() => {
    const term = search.value.toLowerCase().trim();
    return events.value.filter((e) => {
      const matchesCategory = category.value === "all" || e.category === category.value;
      const matchesSearch =
        e.title.toLowerCase().includes(term) || e.location.toLowerCase().includes(term);
      return matchesCategory && matchesSearch;
    });
  });
  return { search, category, visible };
}
