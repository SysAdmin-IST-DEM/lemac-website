<template>
  <v-btn
    class="ml-3"
    color="secondary"
    @click="downloadSchedule"
  >
    Download
  </v-btn>

  <v-btn
    color="secondary"
    @click="calendarLinkDialog = true"
  >
    My Calendar Link
  </v-btn>

  <v-btn
    v-if="getPermission === 1"
    color="secondary"
    @click="targetsDialog = true"
  >
    Targets
  </v-btn>

  <v-btn
    v-if="getPermission === 1"
    color="secondary"
    @click="offDaysDialog = true"
  >
    Edit Off Days
  </v-btn>

  <v-btn
    v-if="getPermission === 1"
    color="secondary"
    @click="recurringDialog = true"
  >
    Recurring Schedule
  </v-btn>

  <span class="inline-block grow text-center">
    <span style="text-align: center; margin: auto">{{
      currentUser ? currentUser.name : 'Unknown'
    }}</span>

    <br>

    <span style="text-align: center; margin: auto">
      Target: {{ getTargetHours() }} - Current: {{ getWorkingHours() }}
    </span>
  </span>

  <!-- Dialogs -->
  <CalendarLinkDialog v-model="calendarLinkDialog" />

  <v-dialog v-model="targetsDialog" max-width="500">
    <v-card width="500">
      <v-form>
        <v-card-title> {{ currentUser ? currentUser.name : 'Unknown' }} </v-card-title>

        <v-card-text class="divide-y">
          <DashboardTable
            ref="targetsTable"
            :edit-fields="editTargetsFields"
            :edit-initialization="editTargetsInitialization"
            :headers="[
              { title: 'Start', key: 'dateStart' },
              { title: 'End', key: 'dateEnd' },
              { title: 'Target Hours', key: 'targetHours' },
              { title: '', key: 'buttons' },
            ]"
            hide-default-footer
            hide-header
            :items="userTargets"
            :items-per-page="5"
            :page="targetsPage"
            sort
            :sort-by="[{ key: 'dateStart', order: 'desc'}]"
            @edit="editTargetsSubmit"
          >
            <template #[`item.dateStart`]="{ item }">
              {{ DateTime.fromISO(item.dateStart).toFormat('dd/MM/yyyy') }}
            </template>

            <template #[`item.dateEnd`]="{ item }">
              {{ DateTime.fromISO(item.dateEnd).toFormat('dd/MM/yyyy') }}
            </template>

            <template #[`item.buttons`]="{ item }">
              <v-btn
                color="secondary"
                @click="$refs.targetsTable.openEditDialog(item)"
              >
                <v-icon>mdi-pencil</v-icon>
              </v-btn>
            </template>
          </DashboardTable>
        </v-card-text>

        <v-card-actions>
          <v-btn
            color="secondary"
            variant="elevated"
            @click="$refs.targetsTable.openEditDialog(null)"
          >
            Add Target
          </v-btn>

          <div class="flex col-span-2 col-start-4 gap-2 ml-auto">
            <v-btn
              color="secondary"
              variant="elevated"
              @click="targetsPage = Math.max(1, targetsPage - 1)"
            >
              {{ '<' }}
            </v-btn>

            <v-btn
              color="secondary"
              variant="elevated"
              @click="targetsPage = Math.min(targetsPageCount, targetsPage + 1)"
            >
              {{ '>' }}
            </v-btn>
          </div>
        </v-card-actions>
      </v-form>
    </v-card>
  </v-dialog>

  <v-dialog v-model="offDaysDialog" max-width="328px">
    <v-date-picker
      v-model="datesOffDays"
      color="secondary"
      :disabled="offDaysDisabled"
      hide-header
      :month="new Date().getMonth()"
      multiple
      show-adjacent-months
      :year="new Date().getFullYear()"
      @update:model-value="updateOffDays"
    />
  </v-dialog>

  <v-dialog
    v-model="recurringDialog"
    max-width="800px"
  >
    <v-card>
      <v-card-title>Add Recurring Schedule</v-card-title>

      <v-card-subtitle>
        Allows the creation of recurring schedule. Events that happen at the same time in the
        specified date range.
      </v-card-subtitle>

      <v-card-text>
        <v-container>
          <v-form ref="recurringForm">
            <v-col>
              <v-row>
                <DashboardDynamicField
                  v-model="recurringEvent.user"
                  label="User"
                  label-icon="mdi-account"
                  :props="{ items: schedule.users.map(u => ({value: u.id, title: u.name})) }"
                  :required="true"
                  type="select"
                />

                <DashboardDynamicField
                  v-model="recurringEvent.weekday"
                  label="Weekday"
                  label-icon="mdi-weather-sunny"
                  :props="{ items: weekdays }"
                  :required="true"
                  type="select"
                />
              </v-row>

              <v-row>
                <DashboardDynamicField
                  v-model="recurringEvent.startDate"
                  label="Start Date"
                  label-icon="mdi-clipboard-text-clock"
                  :required="true"
                  type="date"
                  wrapper="menu"
                />

                <DashboardDynamicField
                  v-model="recurringEvent.endDate"
                  label="End Date"
                  label-icon="mdi-clipboard-text-clock"
                  :required="true"
                  type="date"
                  wrapper="menu"
                />
              </v-row>

              <v-row>
                <DashboardDynamicField
                  v-model="recurringEvent.start"
                  label="Start Time"
                  label-icon="mdi-clock"
                  :required="true"
                  type="time"
                  wrapper="menu"
                />

                <DashboardDynamicField
                  v-model="recurringEvent.end"
                  label="End Time"
                  label-icon="mdi-clock"
                  :required="true"
                  type="time"
                  wrapper="menu"
                />
              </v-row>
            </v-col>
          </v-form>
        </v-container>
      </v-card-text>

      <v-card-actions>
        <v-btn
          color="secondary"
          variant="elevated"
          @click="recurringEvent = {}; recurringDialog = false;"
        >
          Cancel
        </v-btn>

        <v-btn
          color="secondary"
          :loading="recurringLoading"
          variant="elevated"
          @click="addRecurringEvents"
        >
          Add Events
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
  import { DateTime } from 'luxon'
  import { mapState } from 'pinia'
  import {
    deleteOffDay,
    editUserTarget,
    getUserTargets,
    setOffDays,
    setUserTarget,
  } from '@/api/schedule.api'
  import DashboardDynamicField from '@/components/Dashboard/DashboardDataTable/DashboardDynamicField.vue'
  import DashboardTable from '@/components/Dashboard/DashboardDataTable/DashboardTable.vue'
  import CalendarLinkDialog from '@/components/Dashboard/Schedule/CalendarLinkDialog.vue'
  import { useUserStore } from '@/stores/user.js'

  export default {
    name: 'ScheduleFooter',
    components: { CalendarLinkDialog, DashboardDynamicField, DashboardTable },
    props: {
      schedule: {
        type: Object,
        required: true,
      },
      calendar: {
        type: Object,
        default: null,
      },
      currentUser: {
        type: Object,
        default: null,
      },
    },
    emits: ['update-off-days'],
    data: () => ({
      calendarLinkDialog: false,
      targetsDialog: false,
      offDaysDialog: false,
      recurringDialog: false,
      recurringEvent: {},
      recurringLoading: false,
      userTargets: [],
      datesOffDays: [],
      offDaysDisabled: false,
      targetsPage: 1,
      editTargetsFields: [
        [
          { key: 'dates', label: 'Date Range', labelIcon: 'mdi-calendar', type: 'date', required: true, props: { multiple: 'range' } },
        ],
        [
          { key: 'targetHours', label: 'Target Hours', labelIcon: 'mdi-clock', type: 'number', required: true, props: { min: 0 } },
        ],
      ],
      weekdays: [
        { value: 1, title: "Monday" },
        { value: 2, title: "Tuesday" },
        { value: 3, title: "Wednesday" },
        { value: 4, title: "Thursday" },
        { value: 5, title: "Friday" },
        { value: 6, title: "Saturday" },
        { value: 7, title: "Sunday" },
      ],
    }),
    computed: {
      DateTime () {
        return DateTime
      },
      offDays () {
        return this.schedule.offDays || []
      },
      targetsPageCount () {
        return Math.max(1, Math.ceil(this.userTargets.length / 5))
      },
      ...mapState(useUserStore, ['getPermission']),
    },
    watch: {
      async currentUser (user) {
        this.userTargets = (await getUserTargets()).data.filter(val => val.userId === user.id).map(val => {
          return {
            ...val,
            dateStart: DateTime.fromISO(val.dateStart).startOf('day'),
            dateEnd: DateTime.fromISO(val.dateEnd).endOf('day'),
          }
        })
      },
      offDays (newValue) {
        this.datesOffDays = newValue.map(val => DateTime.fromISO(val.date))
      },
      targetsPageCount () {
        this.targetsPage = 1
      },
    },
    methods: {
      downloadSchedule () {
        console.log('Download schedule for:', this.currentUser)
      },
      getCurrentTarget () {
        if (!this.calendar) return null
        const currentDate = DateTime.fromJSDate(this.calendar.getVueCal().view.start).plus({ days: 2 })
        return this.userTargets.find(val => {
          if (!this.calendar) return false
          return currentDate >= val.dateStart && currentDate <= val.dateEnd
        })
      },
      getTargetHours () {
        const currentTarget = this.getCurrentTarget()
        return currentTarget ? currentTarget.targetHours : '...'
      },
      getWorkingHours () {
        const currentTarget = this.getCurrentTarget()

        if (!currentTarget) return '...'

        const currentEvents = this.calendar.events.filter(event => {
          const test1 = event.details.userId === this.currentUser.id
          const test2
            = DateTime.fromJSDate(event.start) >= currentTarget.dateStart
              && DateTime.fromJSDate(event.end) <= currentTarget.dateEnd

          return test1 && test2
        })

        return currentEvents.reduce((accumulator, event) => {
          const startTime = new Date(event.start).getTime() // Get start time in milliseconds
          const endTime = new Date(event.end).getTime() // Get end time in milliseconds

          const eventDuration = (endTime - startTime) / (1000 * 60 * 60) // Convert milliseconds to hours
          return accumulator + eventDuration
        }, 0)
      },
      editTargetsInitialization (item) {
        const dates = []
        let currentDate = item.dateStart
        const dateEnd = item.dateEnd

        while (currentDate <= dateEnd) {
          dates.push(currentDate)
          currentDate = currentDate.plus({ days: 1 })
        }

        console.log(dates)

        return {
          dates,
          targetHours: item.targetHours,
        }
      },
      async editTargetsSubmit (item, values) {
        values = {
          dateStart: values.dates[0].toISO(),
          dateEnd: values.dates.at(-1).toISO(),
          targetHours: values.targetHours,
        }
        console.log(values)

        if (item) {
          const response = await editUserTarget(item.id, values)

          this.userTargets.splice(this.userTargets.indexOf(item), 1, response.data)
          this.$notify({
            type: 'success',
            title: 'Targets updated',
            text: `You have updated targets for selected user`,
          })
        } else {
          values.userId = this.currentUser.id
          const response = await setUserTarget(values)

          this.userTargets.push(response.data)
          this.$notify({
            type: 'success',
            title: 'Targets set',
            text: `You have set targets for selected user`,
          })
        }
      },
      async updateOffDays () {
        this.offDaysDisabled = true
        const dates = this.datesOffDays
        console.log(dates)
        const addedDates = dates.filter(item => !this.schedule.offDaysDates.includes(item.toFormat('yyyy-MM-dd'))) // DateTime[]
        const removedDates = this.schedule.offDaysDates.filter(item => !dates.map(val => val.toFormat('yyyy-MM-dd')).includes(item)) // yyyy-MM-dd[]
        console.log(addedDates)
        console.log(removedDates)

        for (const date of addedDates) {
          console.log(date.startOf('day').toISO())
          await setOffDays({ date: date.startOf('day').toISO() })
        }

        for (const date of removedDates) {
          await deleteOffDay(
            this.schedule.offDays.find(val => DateTime.fromISO(val.date).toFormat('yyyy-MM-dd') === date).id,
          )
        }

        this.$notify({
          type: 'success',
          title: 'Entry updated',
          text: `You have updated entries for offdays`,
        })
        this.$emit('update-off-days')
        this.offDaysDisabled = false
      },
      async addRecurringEvents () {
        this.$loading.show()
        this.recurringLoading = true
        const { valid } = await this.$refs.recurringForm.validate()
        if (!valid) return
        for (let date = this.recurringEvent.startDate; date.toMillis() <= this.recurringEvent.endDate.toMillis();
             date = date.plus({ days: 1 })) {
               if (date.weekday === this.recurringEvent.weekday) {
                 const startHours = this.recurringEvent.start.split(":", 1)[0]
                 const startMinutes = this.recurringEvent.start.split(":", 2)[1]
                 const endHours = this.recurringEvent.end.split(":", 1)[0]
                 const endMinutes = this.recurringEvent.end.split(":", 2)[1]
                 const start = date.set({ hour: startHours, minute: startMinutes })
                 const end = date.set({ hour: endHours, minute: endMinutes })
                 this.schedule.createEvent({ event: {
                   userId: this.recurringEvent.user,
                   start: start.toJSDate(),
                   end: end.toJSDate(),
                 }, resolve: event => {
                   this.schedule.events.push(event)
                 } })
               }
             }
        this.$loading.hide()
        this.recurringLoading = false
        this.recurringEvent.start = null
        this.recurringEvent.end = null
        this.recurringEvent.user = null
        this.recurringEvent.weekday = null
        this.recurringDialog = false
      },
    },
  }
</script>
