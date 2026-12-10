<script setup lang="ts" generic="Value extends string">
// One way to choose from a directory: a window with a list, a search and the recently chosen on top.
// With isChip the field is drawn as a filter chip instead of a form row value;
// a quiet chip is for a choice that is always made, like a sort order.
// The hint is a second line under the chosen value, like the debt of the chosen contact.
const props = defineProps<{
  items: { label: string, value: Value, description?: string, searchText?: string }[]
  title: string
  placeholder?: string
  recentKey?: string
  isClearable?: boolean
  isDisabled?: boolean
  canCreate?: boolean
  isChip?: boolean
  isQuiet?: boolean
  icon?: string
  hint?: string
}>()
const emit = defineEmits<{ create: [name: string] }>()
const value = defineModel<Value | null | undefined>({ required: true })

const { t } = useI18n({ useScope: 'local' })
// The form checks the field again after a choice, so an error under it goes away.
const { emitFormChange } = useFormField(undefined, { bind: false })

// A short list is seen at a glance and needs neither the search nor the recent ones.
const LONG_LIST = 8
const RECENT_LIMIT = 3

const isOpen = ref(false)
const query = ref('')
const recentValues = ref<string[]>([])

const storageKey = computed(() => props.recentKey ? `tonlog-recent-${props.recentKey}` : null)
const isLong = computed(() => props.items.length > LONG_LIST)
const selected = computed(() => props.items.find(item => item.value === value.value))
const needle = computed(() => query.value.trim().toLowerCase())

const foundItems = computed(() => props.items.filter(item =>
  [item.label, item.description, item.searchText].some(text => text?.toLowerCase().includes(needle.value))))
const recentItems = computed(() => isLong.value
  ? recentValues.value.flatMap(recent => props.items.filter(item => item.value === recent))
  : [])
const canCreateNow = computed(() => props.canCreate && needle.value !== ''
  && !props.items.some(item => item.label.toLowerCase() === needle.value))

function readRecent() {
  if (!storageKey.value) {
    return
  }
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey.value) ?? '[]')
    recentValues.value = Array.isArray(saved) ? saved.filter(item => typeof item === 'string') : []
  }
  catch {
    recentValues.value = []
  }
}

function remember(chosen: string) {
  if (!storageKey.value) {
    return
  }
  recentValues.value = [chosen, ...recentValues.value.filter(item => item !== chosen)].slice(0, RECENT_LIMIT)
  try {
    localStorage.setItem(storageKey.value, JSON.stringify(recentValues.value))
  }
  catch {
    // Private mode: the list simply opens without the recent ones.
  }
}

function choose(chosen: Value | null) {
  value.value = chosen
  if (chosen) {
    remember(chosen)
  }
  isOpen.value = false
}

function create() {
  emit('create', query.value.trim())
  isOpen.value = false
}

// A value can also arrive from outside, after a new item is created.
watch(value, () => emitFormChange())

watch(isOpen, (isNowOpen) => {
  if (isNowOpen) {
    query.value = ''
    readRecent()
  }
})

// The window itself takes the focus, not the search: the phone keeps its keyboard hidden until the search is tapped.
function focusWindow(event: Event) {
  event.preventDefault()
  if (event.target instanceof HTMLElement) {
    event.target.focus()
  }
}
</script>

<template>
  <button
    v-if="isChip"
    type="button"
    class="flex h-[34px] max-w-48 shrink-0 items-center gap-1 rounded-full border px-3 text-sm"
    :class="selected && !isQuiet ? 'border-[var(--ink)] bg-[var(--ink)] text-white' : 'border-[var(--line)] bg-white text-[var(--ink)]'"
    :aria-label="`${title}: ${selected?.label ?? placeholder ?? ''}`"
    aria-haspopup="dialog"
    @click="isOpen = true"
  >
    <UIcon v-if="icon" :name="icon" class="size-4 shrink-0 text-[var(--muted)]" />
    <span class="truncate">{{ selected?.label ?? title }}</span>
    <UIcon v-if="!icon" name="i-lucide-chevron-down" class="size-4 shrink-0" />
  </button>
  <button
    v-else
    type="button"
    class="flex min-h-10 w-full items-center gap-2 text-left disabled:cursor-not-allowed"
    :disabled="isDisabled"
    :aria-label="`${title}: ${selected?.label ?? placeholder ?? ''}`"
    aria-haspopup="dialog"
    @click="isOpen = true"
  >
    <span class="min-w-0 flex-1">
      <span class="block truncate" :class="selected ? (isDisabled ? 'text-[var(--muted)]' : '') : 'text-[var(--faint)]'">{{ selected?.label ?? placeholder }}</span>
      <span v-if="selected && hint" class="block truncate text-[13px] text-[var(--muted)] tabular-nums">{{ hint }}</span>
    </span>
    <UIcon v-if="!isDisabled" name="i-lucide-chevron-right" class="size-[18px] shrink-0 text-[var(--muted)]" />
  </button>

  <UModal
    v-model:open="isOpen"
    :title="title"
    fullscreen
    :content="{ onOpenAutoFocus: focusWindow }"
    :ui="{ content: 'top-14 divide-y-0 rounded-t-[14px] lg:inset-auto lg:top-1/2 lg:left-1/2 lg:h-[70dvh] lg:w-full lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-[14px] lg:ring lg:ring-[var(--line)]' }"
  >
    <template #content>
      <div class="flex h-12 shrink-0 items-center pr-1 pl-4">
        <p class="min-w-0 flex-1 truncate text-lg font-semibold">{{ title }}</p>
        <button type="button" class="flex size-11 items-center justify-center" :aria-label="t('close')" @click="isOpen = false">
          <UIcon name="i-lucide-x" class="size-5" />
        </button>
      </div>

      <div v-if="isLong || canCreate" class="shrink-0 px-3 pb-2">
        <input
          v-model="query"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          :placeholder="canCreate ? t('searchOrCreate') : t('common.search')"
          :aria-label="t('common.search')"
          class="h-10 w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 text-base outline-none placeholder:text-[var(--faint)] focus:border-[var(--ink)]"
        >
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        <template v-if="needle === ''">
          <button v-if="isClearable" type="button" class="flex min-h-12 w-full items-center gap-2 border-t border-[var(--line)] px-4 text-left text-[var(--muted)]" @click="choose(null)">
            <span class="min-w-0 flex-1 truncate">{{ placeholder }}</span>
            <UIcon v-if="!selected" name="i-lucide-check" class="size-[18px] shrink-0 text-[var(--ink)]" />
          </button>
          <template v-if="recentItems.length > 0">
            <p class="px-4 pt-3 pb-1 text-xs text-[var(--muted)]">{{ t('recent') }}</p>
            <button v-for="item in recentItems" :key="item.value" type="button" class="flex min-h-12 w-full items-center gap-2 border-t border-[var(--line)] px-4 text-left" @click="choose(item.value)">
              <span class="shrink-0">{{ item.label }}</span>
              <span class="min-w-0 flex-1 truncate text-[13px] text-[var(--muted)]">{{ item.description }}</span>
              <UIcon v-if="item.value === value" name="i-lucide-check" class="size-[18px] shrink-0" />
            </button>
            <p class="px-4 pt-3 pb-1 text-xs text-[var(--muted)]">{{ t('common.all') }}</p>
          </template>
        </template>

        <button v-for="item in foundItems" :key="item.value" type="button" class="flex min-h-12 w-full items-center gap-2 border-t border-[var(--line)] px-4 text-left" @click="choose(item.value)">
          <span class="max-w-[70%] shrink-0 truncate">{{ item.label }}</span>
          <span class="min-w-0 flex-1 truncate text-[13px] text-[var(--muted)]">{{ item.description }}</span>
          <UIcon v-if="item.value === value" name="i-lucide-check" class="size-[18px] shrink-0" />
        </button>

        <button v-if="canCreateNow" type="button" class="flex min-h-12 w-full items-center gap-2 border-t border-[var(--line)] px-4 text-left font-medium" @click="create">
          <UIcon name="i-lucide-plus" class="size-[18px] shrink-0" />
          <span class="min-w-0 flex-1 truncate">{{ t('create', { name: query.trim() }) }}</span>
        </button>
        <p v-else-if="foundItems.length === 0" class="border-t border-[var(--line)] px-4 py-3 text-sm text-[var(--muted)]">{{ t('nothingFound') }}</p>
      </div>
    </template>
  </UModal>
</template>

<i18n lang="json">
{
  "en": {
    "recent": "Recent",
    "nothingFound": "Nothing found.",
    "searchOrCreate": "Find or type a new name",
    "create": "Add \"{name}\"",
    "close": "Close"
  },
  "th": {
    "recent": "ล่าสุด",
    "nothingFound": "ไม่พบรายการ",
    "searchOrCreate": "ค้นหาหรือพิมพ์ชื่อใหม่",
    "create": "เพิ่ม \"{name}\"",
    "close": "ปิด"
  },
  "ru": {
    "recent": "Недавние",
    "nothingFound": "Ничего не найдено.",
    "searchOrCreate": "Найдите или введите новое название",
    "create": "Добавить \"{name}\"",
    "close": "Закрыть"
  }
}
</i18n>
