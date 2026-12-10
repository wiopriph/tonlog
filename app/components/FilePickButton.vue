<script setup lang="ts">
// A button over a hidden file input. With isCamera the phone opens the camera instead of the gallery.
// With isFloating it is the round white button of a phone, placed above the add button.
// The default slot replaces the button with any trigger that calls open.
defineProps<{ label: string, isCamera?: boolean, isFloating?: boolean }>()
const emit = defineEmits<{ picked: [files: File[]] }>()

const input = useTemplateRef('input')

function open() {
  input.value?.click()
}

function onChange(event: Event) {
  const target = event.target as HTMLInputElement
  const files = Array.from(target.files ?? [])
  // Reset, so picking the same file again fires the event.
  target.value = ''
  if (files.length > 0) {
    emit('picked', files)
  }
}
</script>

<template>
  <span>
    <input
      ref="input"
      type="file"
      class="hidden"
      :accept="isCamera ? 'image/*' : ATTACHMENT_ACCEPT"
      :capture="isCamera ? 'environment' : undefined"
      :multiple="!isCamera"
      @change="onChange"
    >
    <slot :open="open">
      <button
        v-if="isFloating"
        type="button"
        class="fixed right-5 bottom-[calc(8.75rem+env(safe-area-inset-bottom))] z-10 flex size-12 items-center justify-center rounded-full border border-[var(--line)] bg-white text-[var(--ink)] lg:hidden"
        :aria-label="label"
        @click="open"
      >
        <UIcon name="i-lucide-camera" class="size-6" />
      </button>
      <UButton v-else color="neutral" variant="outline" :icon="isCamera ? 'i-lucide-camera' : 'i-lucide-paperclip'" @click="open">
        {{ label }}
      </UButton>
    </slot>
  </span>
</template>
