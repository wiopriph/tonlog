<script setup lang="ts">
definePageMeta({ layout: 'legal' })

useSeoMeta({
  title: 'Terms of Service - Tonlog',
  description: 'The rules for using Tonlog.',
})

const contactLink = `mailto:${LEGAL_CONTACT_EMAIL}`
</script>

<template>
  <article>
    <h1>Terms of Service</h1>
    <p class="updated">Last updated: {{ LEGAL_UPDATED_ON }}</p>

    <p>These terms apply when you use Tonlog, a service that helps heavy equipment owners keep track of work, expenses and money. By creating an account you agree to them. If you do not agree, please do not use the service.</p>

    <h2>Early access</h2>
    <p>Tonlog is in early access. Features may change, and some may be added or removed. Early access is currently free of charge. We will tell you before any paid plan applies to your account.</p>

    <h2>Your account</h2>
    <ul>
      <li>Give a real email address and keep your password to yourself.</li>
      <li>You are responsible for what is done under your account.</li>
      <li>The company owner decides who is invited. Invited members can see and change the company's records, so invite only people you trust.</li>
    </ul>

    <h2>Your data</h2>
    <p>The records you enter belong to you. We store and process them only to provide the service, as described in the <NuxtLink to="/privacy">Privacy Policy</NuxtLink>.</p>

    <h2>Acceptable use</h2>
    <ul>
      <li>Do not use Tonlog for anything unlawful.</li>
      <li>Do not try to access another company's data or to disrupt the service.</li>
      <li>Do not use automated tools to overload the service.</li>
    </ul>
    <p>We may suspend an account that breaks these rules.</p>

    <h2>Not professional advice</h2>
    <p>Tonlog shows numbers based on what you enter. It is not accounting, tax or legal advice. You are responsible for checking the figures before you rely on them, for example before you bill a customer or pay an employee.</p>

    <h2>Availability</h2>
    <p>We work to keep Tonlog available and your data safe, but the service is provided "as is", without a guarantee that it will always be available or free of errors.</p>

    <h2>Liability</h2>
    <p>To the extent the law allows, Tonlog is not liable for indirect losses such as lost profit, or for losses caused by incorrect data entered into the service.</p>

    <h2>Ending your use</h2>
    <p>You can stop using Tonlog at any time. To have your account and company records deleted, write to <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>.</p>

    <h2>Governing law</h2>
    <p>These terms are governed by the laws of Thailand.</p>

    <h2>Changes and contact</h2>
    <p>When we change these terms, we update the date at the top of this page. If a change is significant, we will tell account holders by email. Questions: <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>.</p>
  </article>
</template>
