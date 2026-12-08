<script setup lang="ts">
definePageMeta({ layout: false })
</script>

<template>
  <div class="site-shell">
    <a class="skip-link" href="#main">Skip to content</a>
    <header class="site-header container">
      <a href="#" class="brand" aria-label="Tonlog home">
        <span class="brand-symbol" aria-hidden="true"><span /><span /><span /></span>
        tonlog<span class="brand-period">.</span>
      </a>
      <div class="header-actions">
        <span class="launch-status"><span class="status-dot" /> Early access</span>
        <NuxtLink to="/auth/login" class="signin-link">Sign in</NuxtLink>
      </div>
    </header>

    <main id="main" class="main-content">
      <section class="hero container" aria-labelledby="hero-title">
        <div class="eyebrow">BUILT FOR HEAVY EQUIPMENT OWNERS</div>
        <h1 id="hero-title">Your equipment works.<br>See the <span class="highlight">results.</span></h1>
        <p class="hero-description">Jobs, repairs, fuel, and finances — all in one place.<br class="desktop-break"> Know what each machine earns, without digging<br class="desktop-break"> through chats and spreadsheets.</p>
        <WaitlistForm id="hero" />
        <p class="hero-caption"><span class="tiny-lines" aria-hidden="true">///</span> Less paperwork. More control.</p>
      </section>

      <section class="about" aria-labelledby="about-title">
        <div class="about-inner container">
          <h2 id="about-title">What Tonlog does</h2>
          <p class="about-lead">Tonlog is a web app for companies that own or rent out heavy equipment: excavators, tractors, trucks and cranes. One person copies the day's facts from the team chat into Tonlog, and at the end of the week the numbers are ready without manual counting.</p>
          <div class="feature-grid">
            <div class="feature">
              <h3>Machine work</h3>
              <p>Record the hours and trips of every machine by day and see the whole week in one table.</p>
            </div>
            <div class="feature">
              <h3>Expenses and repairs</h3>
              <p>Keep fuel, parts and repair costs next to the machine they belong to.</p>
            </div>
            <div class="feature">
              <h3>Money and debts</h3>
              <p>Track payments in and out, and see who owes whom.</p>
            </div>
            <div class="feature">
              <h3>Team and payroll</h3>
              <p>Keep a weekly timesheet and know how much to pay each worker.</p>
            </div>
          </div>
          <p class="about-status">Tonlog is in early access. Company accounts, team access and machine work are available now; the other sections are being released step by step.</p>
          <div class="account-note">
            <h3>Signing in and your data</h3>
            <p>You sign in to Tonlog with an email and password or with your Google account. If you choose Google, Tonlog receives only your name, email address and profile picture, and uses them solely to create your account and sign you in. Tonlog does not access your Gmail, Drive, contacts or any other Google data. Details are in the <NuxtLink to="/privacy">Privacy Policy</NuxtLink> and the <NuxtLink to="/terms">Terms of Service</NuxtLink>.</p>
          </div>
        </div>
      </section>
    </main>

    <footer class="site-footer container">
      <span>© {{ new Date().getFullYear() }} Tonlog · <NuxtLink to="/privacy">Privacy Policy</NuxtLink> · <NuxtLink to="/terms">Terms of Service</NuxtLink></span>
      <details class="privacy-details">
        <summary>How we use your email</summary>
        <p>By submitting this form, you agree to let us store your email and signup date to send you a Tonlog early access invitation and launch news. Your email is saved on our server and used only for Tonlog early access.</p>
      </details>
    </footer>
  </div>
</template>
