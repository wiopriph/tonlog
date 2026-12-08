import type { Attachment } from '~/utils/expenses'

export type AttachmentParent = { expenseId: string } | { repairId: string } | { orderId: string }

const STORED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
}
const LINK_SECONDS = 60 * 60

// A receipt photographed from the list page waits here until the expense form picks it up.
const pendingReceipt = shallowRef<File | null>(null)

export function useAttachments() {
  const supabase = useSupabaseClient()
  const { company } = useAccount()
  const bucket = () => supabase.storage.from(ATTACHMENTS_BUCKET)

  function parentValues(parent: AttachmentParent) {
    if ('expenseId' in parent) {
      return { expense_id: parent.expenseId }
    }
    if ('repairId' in parent) {
      return { repair_id: parent.repairId }
    }
    return { order_id: parent.orderId }
  }

  function parentId(parent: AttachmentParent): string {
    if ('expenseId' in parent) {
      return parent.expenseId
    }
    if ('repairId' in parent) {
      return parent.repairId
    }
    return parent.orderId
  }

  // Returns a translation key when the file cannot be attached, otherwise null.
  function checkFile(file: File): string | null {
    const isAllowed = isHeic(file) || file.type in STORED_TYPES
    if (!isAllowed) {
      return 'attachments.badType'
    }
    // Images are shrunk before upload, so only a PDF can be too large at this point.
    return file.type === 'application/pdf' && file.size > MAX_ATTACHMENT_BYTES ? 'attachments.tooLarge' : null
  }

  async function list(parent: AttachmentParent): Promise<Attachment[]> {
    const { data, error } = await supabase
      .from('attachments')
      .select('*')
      .match(parentValues(parent))
      .order('created_at')
    if (error) {
      throw error
    }
    return data
  }

  // The file goes to storage first; the table row is written only after the upload succeeded.
  async function upload(file: File, parent: AttachmentParent): Promise<Attachment> {
    const companyId = company.value?.id
    if (!companyId) {
      throw new Error('not_authenticated')
    }
    let prepared = file
    if (file.type !== 'application/pdf') {
      try {
        prepared = await prepareImage(file)
      }
      catch {
        throw new Error('attachments.cannotRead')
      }
    }
    const extension = STORED_TYPES[prepared.type]
    if (!extension) {
      throw new Error('attachments.badType')
    }
    if (prepared.size > MAX_ATTACHMENT_BYTES) {
      throw new Error('attachments.tooLarge')
    }

    const storagePath = `${companyId}/${parentId(parent)}/${crypto.randomUUID()}.${extension}`
    const uploadResult = await bucket().upload(storagePath, prepared, { contentType: prepared.type })
    if (uploadResult.error) {
      throw uploadResult.error
    }
    const { data, error } = await supabase
      .from('attachments')
      .insert({
        ...parentValues(parent),
        storage_path: storagePath,
        file_name: prepared.name.slice(0, 200) || `file.${extension}`,
        content_type: prepared.type,
        size_bytes: prepared.size,
      })
      .select()
      .single()
    if (error) {
      await bucket().remove([storagePath])
      throw error
    }
    return data
  }

  async function remove(attachment: Attachment): Promise<void> {
    const removal = await bucket().remove([attachment.storage_path])
    if (removal.error) {
      throw removal.error
    }
    const { error } = await supabase.from('attachments').delete().eq('id', attachment.id)
    if (error) {
      throw error
    }
  }

  // Rows go away with their expense, repair or order; the stored files have to be removed separately, after the parent is deleted.
  async function removeStored(attachments: Attachment[]): Promise<void> {
    if (attachments.length > 0) {
      await bucket().remove(attachments.map(attachment => attachment.storage_path))
    }
  }

  async function signedLinks(attachments: Attachment[]): Promise<Record<string, string>> {
    if (attachments.length === 0) {
      return {}
    }
    const { data, error } = await bucket().createSignedUrls(attachments.map(attachment => attachment.storage_path), LINK_SECONDS)
    if (error) {
      throw error
    }
    const links: Record<string, string> = {}
    for (const item of data) {
      if (item.path && item.signedUrl) {
        links[item.path] = item.signedUrl
      }
    }
    return links
  }

  // The stored name is random; this parameter makes the browser save the file under its own name.
  function downloadLink(link: string, fileName: string): string {
    const url = new URL(link)
    url.searchParams.set('download', fileName)
    return url.toString()
  }

  return { pendingReceipt, checkFile, list, upload, remove, removeStored, signedLinks, downloadLink }
}
