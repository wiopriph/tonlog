<script setup lang="ts">
// A button over a hidden file input. With isCamera the phone opens the camera instead of the gallery.
defineProps<{ label: string, isCamera?: boolean }>()
const emit = defineEmits<{ picked: [files: File[]] }>()

const input = useTemplateRef('input')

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
    <UButton color="neutral" variant="outline" :icon="isCamera ? 'i-lucide-camera' : 'i-lucide-paperclip'" @click="input?.click()">
      {{ label }}
    </UButton>
  </span>
</template>
