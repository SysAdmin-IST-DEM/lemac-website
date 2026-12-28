import type { MonitorCalendarLink, MonitorSchedule } from '@lemac/data-model/browser'
import httpClient from './httpClient.api'
const ENDPOINT = '/schedule'

export function getHours (month: number, year: number) {
  return httpClient.get(ENDPOINT, {
    params: {
      month,
      year,
    },
  })
}

export function getClosestEvent (userId: number) {
  return httpClient.get<MonitorSchedule>(`${ENDPOINT}/closest/${userId}`)
}

export const getCalendarLink = () => httpClient.get<MonitorCalendarLink | null>(`${ENDPOINT}/calendar`)
export const generateCalendarLink = () => httpClient.post<MonitorCalendarLink>(`${ENDPOINT}/calendar`)
export function getCalendarUrl (token: string) {
  return new URL(httpClient.getUri({ url: `${ENDPOINT}/ical/${token}.ics` }), window.location.origin).href
}

export const createHours = (data: never) => httpClient.post(ENDPOINT, data)
export const deleteHours = (id: number) => httpClient.delete(`${ENDPOINT}/${id}`)
export const updateHour = (id: number, data: never) => httpClient.put(`${ENDPOINT}/${id}`, data)
export const getUserTargets = () => httpClient.get(`${ENDPOINT}/targets`)
export const setUserTarget = (data: never) => httpClient.post(`${ENDPOINT}/targets`, data)
export const editUserTarget = (id: number, data: never) => httpClient.put(`${ENDPOINT}/targets/${id}`, data)
export const deleteUserTarget = (id: number) => httpClient.delete(`${ENDPOINT}/targets/${id}`)
export const getOffDays = () => httpClient.get(`${ENDPOINT}/off_days`)
export const setOffDays = (data: never) => httpClient.post(`${ENDPOINT}/off_days`, data)
export const deleteOffDay = (id: number) => httpClient.delete(`${ENDPOINT}/off_days/${id}`)
