<script setup lang="ts">
const props = defineProps<{ isEnd?: boolean, placeholder?: string, ariaLabel?: string }>()
const value = defineModel<string>({ required: true })

// Typed digits become 'HH:MM' when the field loses focus; anything unreadable stays for the form to flag.
function normalize() {
  const parsed = parseTimeInput(value.value, props.isEnd)
  if (parsed) {
    value.value = parsed
  }
}
</script>

<template>
  <UInput
    v-model="value"
    inputmode="decimal"
    autocomplete="off"
    maxlength="7"
    size="lg"
    class="w-[84px]"
    :ui="SHORT_INPUT_UI"
    :placeholder="placeholder"
    :aria-label="ariaLabel"
    @blur="normalize"
  />
</template>
