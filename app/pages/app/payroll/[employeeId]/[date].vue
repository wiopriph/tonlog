<script setup lang="ts">
// The day is edited in a window of the week screen; old links land there.
definePageMeta({
  redirect: to => ({ path: '/app/payroll', query: { employee: String(to.params.employeeId), day: String(to.params.date) } }),
})
</script>

<template>
  <div />
</template>
