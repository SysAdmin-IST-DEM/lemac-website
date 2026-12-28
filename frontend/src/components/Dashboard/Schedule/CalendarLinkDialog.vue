<template>
  <v-dialog v-model="open" max-width="600">
    <v-card :loading="loading">
      <v-card-title>My Calendar Link</v-card-title>

      <v-card-text v-if="link">
        <p class="mb-4">
          Subscribe to this link in a calendar app to see your shifts there.
          It is valid until {{ expiryDate }}.
        </p>

        <v-text-field
          hide-details
          label="iCalendar URL"
          :model-value="url"
          readonly
          @focus="$event.target.select()"
        />
      </v-card-text>

      <v-card-text v-else-if="!loading">
        Generate a link to see your shifts in your personal calendar app.
      </v-card-text>

      <v-card-actions>
        <v-btn
          v-if="link"
          color="secondary"
          variant="elevated"
          @click="copyLink"
        >
          Copy
        </v-btn>

        <v-btn
          color="secondary"
          :disabled="loading"
          variant="elevated"
          @click="generateLink"
        >
          {{ link ? 'Renew' : 'Generate Link' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
  import { DateTime } from 'luxon'
  import { generateCalendarLink, getCalendarLink, getCalendarUrl } from '@/api/schedule.api'

  export default {
    name: 'CalendarLinkDialog',
    props: {
      modelValue: {
        type: Boolean,
        default: false,
      },
    },
    emits: ['update:modelValue'],
    data: () => ({
      link: null,
      loading: false,
    }),
    computed: {
      open: {
        get () {
          return this.modelValue
        },
        set (value) {
          this.$emit('update:modelValue', value)
        },
      },
      url () {
        return getCalendarUrl(this.link.token)
      },
      expiryDate () {
        return DateTime.fromISO(this.link.expiresAt).toFormat('dd/MM/yyyy')
      },
    },
    watch: {
      modelValue (value) {
        if (!value) return
        this.link = null
        this.loadLink(getCalendarLink)
      },
    },
    methods: {
      async loadLink (request) {
        this.loading = true
        try {
          this.link = (await request()).data
        } finally {
          this.loading = false
        }
      },
      async generateLink () {
        if (this.link && !window.confirm('The current link will stop working. Renew it?')) return
        await this.loadLink(generateCalendarLink)
      },
      async copyLink () {
        try {
          await navigator.clipboard.writeText(this.url)
          this.$notify({ type: 'success', title: 'Link copied' })
        } catch {
          this.$notify({ type: 'warn', title: 'Could not copy', text: 'Select the link and copy it manually' })
        }
      },
    },
  }
</script>
