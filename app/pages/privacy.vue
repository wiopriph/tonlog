<script setup lang="ts">
definePageMeta({ layout: 'legal' })

useSiteSeo({
  title: 'Privacy Policy - Tonlog',
  description: 'What data Tonlog collects, how it is used, stored, shared and deleted, including data received from Google.',
})

const contactLink = `mailto:${LEGAL_CONTACT_EMAIL}`
</script>

<template>
  <article>
    <h1>Privacy Policy</h1>
    <p class="updated">Last updated: {{ LEGAL_UPDATED_ON }}</p>

    <p>Tonlog is a web application at tonlog.com for companies that own or rent out heavy equipment. Their staff use it to record the work of each machine, expenses and repairs, payments and payroll, and to see weekly results. Tonlog is operated from Thailand.</p>
    <p>This policy explains what personal data Tonlog collects, how we use, store and share it, how long we keep it and how you can have it deleted. It applies to the website tonlog.com and to the Tonlog application.</p>
    <p>Questions about your data: <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>.</p>

    <h2>Information we collect</h2>
    <ul>
      <li><strong>Early access list.</strong> If you leave your email on the home page, we store the email address and the date you signed up.</li>
      <li><strong>Account data.</strong> Your email address, your name and your interface language. If you sign up with a password, it is stored only as a hash by our authentication provider; we cannot read it.</li>
      <li><strong>Data from Google.</strong> If you sign in with Google, we receive your name, email address and profile picture link. See "Google user data" below.</li>
      <li><strong>Company records.</strong> Everything you and your team enter into Tonlog: the company name, currency and time zone, the list of members, and records about equipment, work, expenses, payments and payroll.</li>
      <li><strong>Technical data.</strong> Your sign-in session is kept in your browser's local storage, and one cookie remembers your interface language. Our hosting providers keep standard server logs: IP address, browser type and time of request.</li>
    </ul>
    <p>We do not collect location data, contacts, photos from your device or payment card details.</p>

    <h2>Google user data</h2>
    <p>Tonlog offers "Continue with Google" as an optional way to sign in. This section describes how Tonlog accesses, uses, stores and shares data received from Google.</p>
    <ul>
      <li><strong>Data accessed.</strong> Tonlog requests only the basic sign-in permissions of your Google Account (openid, email and profile). Through them we receive your name, your email address, the link to your profile picture and your Google account identifier. Tonlog does not request and cannot access your Google password, Gmail, Drive, Calendar, Contacts, Photos or any other Google data.</li>
      <li><strong>Data usage.</strong> We use this data only to create your Tonlog account, to sign you in, to show your name to the members of your own company inside Tonlog, and to send service emails to your address (for example an invitation or a password reset). We do not use it for advertising, for profiling or to develop or train artificial intelligence or machine learning models.</li>
      <li><strong>Data sharing.</strong> We do not sell Google user data and do not transfer it to third parties. It is processed only by the providers that host Tonlog on our behalf, listed in "Who can see your data" below, and it may be disclosed if the law requires it.</li>
      <li><strong>Data storage and protection.</strong> The data is stored in our database hosted by Supabase in Singapore. It is encrypted in transit with HTTPS and encrypted at rest. Access rules in the database let each user read only their own account and the records of their own company. Administrative access is limited to the operator of Tonlog.</li>
      <li><strong>Data retention and deletion.</strong> We keep the data while your Tonlog account exists. To delete your account and everything received from Google, write to <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>; we delete it within 30 days. You can also remove Tonlog's access at any time in your Google Account, under Security, "Your connections to third-party apps and services".</li>
    </ul>
    <p>Tonlog's use of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

    <h2>How we use your data</h2>
    <ul>
      <li>To run the service: sign you in, show your company's records to you and to the members you invited.</li>
      <li>To send service emails: email confirmation, invitations and password reset.</li>
      <li>To send an early access invitation and launch news to people on the early access list.</li>
      <li>To keep the service secure and to fix errors.</li>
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
    <p>We do not share personal data with anyone else, except when the law requires it.</p>

    <h2>How we protect your data</h2>
    <p>All connections to Tonlog use HTTPS. Data in the database is encrypted at rest. Every request is checked against access rules, so a user can reach only the records of the company they belong to. Passwords are never stored in readable form.</p>

    <h2>How long we keep it</h2>
    <p>We keep your account and company records while your account is in use. If you ask us to delete them, we do so within 30 days. Emails on the early access list are kept until you ask us to remove them. Server logs are kept by our hosting providers for a limited time according to their own policies.</p>

    <h2>Your choices</h2>
    <p>You can see and correct your name, language and company details in the app settings. To get a copy of your data, to correct it or to have your account and company deleted, write to <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>. Depending on where you live, local law such as Thailand's Personal Data Protection Act or the GDPR may give you additional rights; we will honor them.</p>

    <h2>Children</h2>
    <p>Tonlog is a business tool and is not intended for children.</p>

    <h2>Changes to this policy</h2>
    <p>When we change this policy, we update the date at the top of this page. If a change is significant, we will tell account holders by email.</p>

    <h2>Contact</h2>
    <p>Tonlog, Thailand. Email: <a :href="contactLink">{{ LEGAL_CONTACT_EMAIL }}</a>.</p>
  </article>
</template>
