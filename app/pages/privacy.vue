<script setup lang="ts">
definePageMeta({ layout: 'legal' })

useSeoMeta({
  title: 'Privacy Policy - Tonlog',
  description: 'What data Tonlog collects, where it is stored and how to have it deleted.',
})

const contactLink = `mailto:${LEGAL_CONTACT_EMAIL}`
</script>

<template>
  <article>
    <h1>Privacy Policy</h1>
    <p class="updated">Last updated: {{ LEGAL_UPDATED_ON }}</p>

    <p>Tonlog is a service that helps heavy equipment owners keep track of work, expenses and money. It is operated from Thailand. This page explains what data we collect, why we need it and what you can do about it.</p>
    <p>Questions about your data: <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>.</p>

    <h2>What we collect</h2>
    <ul>
      <li><strong>Early access list.</strong> If you leave your email on the home page, we store the email address and the date you signed up.</li>
      <li><strong>Account.</strong> Your email address, your name and your interface language. Your password is stored only as a hash by our authentication provider; we cannot read it.</li>
      <li><strong>Company records.</strong> Everything you and your team enter into Tonlog: the company name, currency and time zone, the list of members, and records about equipment, work, expenses, payments and payroll.</li>
      <li><strong>Technical data.</strong> Cookies that keep you signed in and remember your language, and standard server logs (IP address, browser type, time of request) kept by our hosting providers.</li>
    </ul>

    <h2>Signing in with Google</h2>
    <p>If you choose "Continue with Google", Google shares with us your name, your email address and the link to your profile picture. We use this only to create your Tonlog account and sign you in. We do not get access to your Google password, contacts, mail, files or any other Google data, and we do not share what we receive with anyone else.</p>

    <h2>How we use your data</h2>
    <ul>
      <li>To run the service: sign you in, show your company's records to you and to the members you invited.</li>
      <li>To send service emails: email confirmation, invitations and password reset.</li>
      <li>To send an early access invitation and launch news to people on the early access list.</li>
    </ul>
    <p>We do not sell your data, we do not show ads and we do not use advertising or tracking cookies.</p>

    <h2>Who can see your data</h2>
    <p>Your company's records are visible only to the members of that company. Other companies cannot see them.</p>
    <p>We rely on these providers to run Tonlog, and they process data on our behalf:</p>
    <ul>
      <li><strong>Supabase</strong> - database and authentication, hosted in Singapore.</li>
      <li><strong>Cloudflare</strong> - website hosting, the early access list and email delivery.</li>
      <li><strong>Google</strong> - only if you sign in with Google.</li>
    </ul>
    <p>We may disclose data if the law requires it.</p>

    <h2>How long we keep it</h2>
    <p>We keep your account and company records while your account is in use. If you ask us to delete them, we do so within 30 days. Emails on the early access list are kept until you ask us to remove them.</p>

    <h2>Your choices</h2>
    <p>You can see and correct your name, language and company details in the app settings. To get a copy of your data, to correct it or to have your account and company deleted, write to <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>. Depending on where you live, local law such as Thailand's Personal Data Protection Act or the GDPR may give you additional rights; we will honor them.</p>

    <h2>Children</h2>
    <p>Tonlog is a business tool and is not intended for children.</p>

    <h2>Changes to this policy</h2>
    <p>When we change this policy, we update the date at the top of this page. If a change is significant, we will tell account holders by email.</p>
  </article>
</template>
