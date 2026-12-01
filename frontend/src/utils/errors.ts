import type { AxiosError } from 'axios'

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  const axiosError = error as AxiosError<{ message?: string; errors?: Array<{ message?: string }> }>
  const data = axiosError.response?.data
  if (data?.message) return data.message
  if (data?.errors?.[0]?.message) return data.errors[0].message
  if (axiosError.message) return axiosError.message
  return fallback
}
