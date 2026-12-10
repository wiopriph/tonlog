<script setup lang="ts">
// A date in words with arrows for a day back and forward; the date itself opens the calendar of the device.
const props = defineProps<{ min?: string | null, max?: string }>()
const date = defineModel<string>({ required: true })

const { t } = useI18n({ useScope: 'local' })
const { company } = useAccount()
const { formatWorkDate } = useLocaleDate()

const picker = useTemplateRef('picker')
const { emitFormChange } = useFormField(undefined, { bind: false })
const today = computed(() => todayInTimeZone(company.value?.time_zone ?? 'UTC'))
const isValid = computed(() => isIsoDate(date.value))

const label = computed(() => {
  if (!isValid.value) {
    return t('choose')
  }
  const isThisYear = date.value.slice(0, 4) === today.value.slice(0, 4)
  const text = formatWorkDate(date.value, { weekday: 'short', day: 'numeric', month: 'short', year: isThisYear ? undefined : 'numeric' })
  if (date.value === today.value) {
    return `${t('today')}, ${text}`
  }
  return date.value === addDays(today.value, -1) ? `${t('yesterday')}, ${text}` : text
})

const canGoBack = computed(() => isValid.value && (!props.min || date.value > props.min))
const canGoForward = computed(() => isValid.value && (!props.max || date.value < props.max))

watch(date, () => emitFormChange())

function shift(days: number) {
  date.value = addDays(date.value, days)
}

function openCalendar() {
  if (picker.value?.showPicker) {
    picker.value.showPicker()
    return
  }
  picker.value?.focus()
}
</script>

<template>
  <div class="relative flex items-center gap-1">
    <button type="button" class="min-h-10 min-w-0 flex-1 truncate text-left" @click="openCalendar">{{ label }}</button>
    <input
      ref="picker"
      v-model="date"
      type="date"
      :min="min ?? undefined"
      :max="max"
      tabindex="-1"
      aria-hidden="true"
      class="pointer-events-none absolute bottom-0 left-0 size-px opacity-0"
    >
    <button
      v-for="step in [-1, 1]"
      :key="step"
      type="button"
      class="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] disabled:text-[var(--faint)]"
      :disabled="step < 0 ? !canGoBack : !canGoForward"
      :aria-label="step < 0 ? t('previousDay') : t('nextDay')"
      @click="shift(step)"
    >
      <UIcon :name="step < 0 ? 'i-lucide-chevron-left' : 'i-lucide-chevron-right'" class="size-5" />
    </button>
  </div>
</template>

<i18n lang="json">
{
  "en": {
    "today": "Today",
    "yesterday": "Yesterday",
    "choose": "Choose a date",
    "previousDay": "Previous day",
    "nextDay": "Next day"
  },
  "th": {
    "today": "วันนี้",
    "yesterday": "เมื่อวาน",
    "choose": "เลือกวันที่",
    "previousDay": "วันก่อนหน้า",
    "nextDay": "วันถัดไป"
  },
  "ru": {
    "today": "Сегодня",
    "yesterday": "Вчера",
    "choose": "Выберите дату",
    "previousDay": "Предыдущий день",
    "nextDay": "Следующий день"
  }
}
</i18n>
