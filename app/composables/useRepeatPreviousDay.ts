export function useRepeatPreviousDay() {
  const supabase = useSupabaseClient()
  const toast = useToast()
  const { t } = useI18n({ useScope: 'global' })
  const { formatWorkDate } = useLocaleDate()
  const isRepeating = ref(false)

  // Copies entries from the nearest earlier day with work; without equipmentId for every machine. Returns the number copied.
  async function repeatPreviousDay(workDate: string, equipmentId?: string): Promise<number> {
    isRepeating.value = true
    const { data, error } = await supabase.rpc('repeat_previous_day', { p_work_date: workDate, p_equipment_id: equipmentId })
    isRepeating.value = false
    if (error) {
      toast.add({ title: t(errorKey(error)), color: 'error' })
      return 0
    }
    const result = data as { copied: number, source_date: string | null }
    if (!result.source_date || result.copied === 0) {
      toast.add({ title: t('work.nothingToRepeat'), color: 'neutral' })
      return 0
    }
    const sourceDay = formatWorkDate(result.source_date, { weekday: 'short', day: 'numeric', month: 'short' })
    toast.add({ title: t('work.repeated', { date: sourceDay, count: result.copied }), color: 'success' })
    return result.copied
  }

  return { isRepeating, repeatPreviousDay }
}
