<script setup lang="ts">
import type { AttachmentParent } from '~/composables/useAttachments'
import type { Attachment } from '~/utils/expenses'

// Files of a saved expense, repair or order: each picked file is uploaded at once.
const props = defineProps<{ parent: AttachmentParent }>()

const { t } = useI18n({ useScope: 'global' })
const toast = useToast()
const { checkFile, list, upload, remove, signedLinks } = useAttachments()

const attachments = ref<Attachment[]>([])
const links = ref<Record<string, string>>({})
const uploadingCount = ref(0)
const selected = ref<Attachment | null>(null)
const isRemoving = ref(false)
const isRemoveOpen = computed({
  get: () => selected.value !== null,
  set: (isOpen) => {
    if (!isOpen) {
      selected.value = null
    }
  },
})

const canAdd = computed(() => attachments.value.length + uploadingCount.value < MAX_ATTACHMENTS)

function showError(error: unknown) {
  toast.add({ title: t(attachmentErrorKey(error)), color: 'error' })
}

async function load() {
  try {
    attachments.value = await list(props.parent)
    links.value = await signedLinks(attachments.value)
  }
  catch (error) {
    showError(error)
  }
}

async function addFiles(files: File[]) {
  for (const file of files) {
    if (!canAdd.value) {
      toast.add({ title: t('errors.too_many_attachments'), color: 'error' })
      return
    }
    const problem = checkFile(file)
    if (problem) {
      toast.add({ title: t(problem), color: 'error' })
      continue
    }
    uploadingCount.value += 1
    try {
      const attachment = await upload(file, props.parent)
      const added = await signedLinks([attachment])
      links.value = { ...links.value, ...added }
      attachments.value.push(attachment)
    }
    catch (error) {
      showError(error)
    }
    uploadingCount.value -= 1
  }
}

async function removeSelected() {
  const attachment = selected.value
  if (!attachment) {
    return
  }
  isRemoving.value = true
  try {
    await remove(attachment)
    attachments.value = attachments.value.filter(item => item.id !== attachment.id)
    selected.value = null
  }
  catch (error) {
    showError(error)
  }
  isRemoving.value = false
}

onMounted(load)
</script>

<template>
  <div class="space-y-3">
    <ul v-if="attachments.length > 0 || uploadingCount > 0" class="grid grid-cols-3 gap-2 sm:grid-cols-4">
      <li v-for="attachment in attachments" :key="attachment.id" class="relative">
        <a
          :href="links[attachment.storage_path]"
          target="_blank"
          rel="noopener"
          class="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--paper)]"
          :aria-label="attachment.file_name"
        >
          <img
            v-if="attachment.content_type.startsWith('image/') && links[attachment.storage_path]"
            :src="links[attachment.storage_path]"
            :alt="attachment.file_name"
            loading="lazy"
            class="size-full object-cover"
          >
          <span v-else class="flex flex-col items-center gap-1 px-1 text-center text-xs text-[var(--muted)]">
            <UIcon name="i-lucide-file-text" class="size-6" />
            <span class="line-clamp-2 break-all">{{ attachment.file_name }}</span>
          </span>
        </a>
        <UButton
          icon="i-lucide-x"
          size="xs"
          color="neutral"
          variant="solid"
          class="absolute top-1 right-1 rounded-full"
          :aria-label="t('attachments.remove')"
          @click="selected = attachment"
        />
      </li>
      <li
        v-for="index in uploadingCount"
        :key="`uploading-${index}`"
        class="flex aspect-square items-center justify-center rounded-lg border border-dashed border-[var(--line)]"
      >
        <UIcon name="i-lucide-loader-circle" class="size-6 animate-spin text-[var(--muted)]" />
      </li>
    </ul>

    <FilePickButton v-if="canAdd" :label="t('attachments.add')" @picked="addFiles" />
    <p class="text-sm text-[var(--muted)]">{{ t('attachments.help') }}</p>

    <UModal v-model:open="isRemoveOpen" :title="t('attachments.removeTitle')" :description="selected?.file_name">
      <template #footer>
        <UButton color="neutral" variant="outline" @click="selected = null">{{ t('common.cancel') }}</UButton>
        <UButton color="error" :loading="isRemoving" @click="removeSelected">{{ t('common.delete') }}</UButton>
      </template>
    </UModal>
  </div>
</template>
