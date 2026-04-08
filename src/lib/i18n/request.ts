import { getRequestConfig } from 'next-intl/server'
import { cookies, headers } from 'next/headers'
import { locales, defaultLocale, type Locale } from './config'

export default getRequestConfig(async () => {
  // Try to get locale from cookie first
  const cookieStore = cookies()
  let locale = cookieStore.get('locale')?.value as Locale | undefined

  // If no cookie, try to detect from Accept-Language header
  if (!locale || !locales.includes(locale)) {
    const headerStore = headers()
    const acceptLanguage = headerStore.get('accept-language')
    
    if (acceptLanguage) {
      // Parse Accept-Language header and find the best match
      const browserLocales = acceptLanguage
        .split(',')
        .map(lang => lang.split(';')[0].trim().substring(0, 2))
      
      locale = browserLocales.find(bl => locales.includes(bl as Locale)) as Locale | undefined
    }
  }

  // Fall back to default
  if (!locale || !locales.includes(locale)) {
    locale = defaultLocale
  }

  return {
    locale,
    messages: (await import(`@/locales/${locale}.json`)).default,
  }
})
