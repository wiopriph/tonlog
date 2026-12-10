<script setup lang="ts">
// The day used to be a page of its own; old links land on the day view of the Work section.
definePageMeta({
  redirect: to => ({ path: '/app/work', query: { date: String(to.params.date) } }),
})
</script>

<template>
  <div />
</template>
