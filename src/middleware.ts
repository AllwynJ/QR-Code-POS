import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { locales, defaultLocale, type Locale } from '@/lib/i18n/config'

export function middleware(request: NextRequest) {
  const response = NextResponse.next()
  
  // Check if locale cookie exists
  const localeCookie = request.cookies.get('locale')?.value as Locale | undefined
  
  // If cookie doesn't exist or is invalid, set a default based on Accept-Language
  if (!localeCookie || !locales.includes(localeCookie)) {
    const acceptLanguage = request.headers.get('accept-language')
    let detectedLocale = defaultLocale
    
    if (acceptLanguage) {
      const browserLocales = acceptLanguage
        .split(',')
        .map(lang => lang.split(';')[0].trim().substring(0, 2))
      
      const matchedLocale = browserLocales.find(bl => locales.includes(bl as Locale))
      if (matchedLocale) {
        detectedLocale = matchedLocale as Locale
      }
    }
    
    // Set the locale cookie
    response.cookies.set('locale', detectedLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    })
  }
  
  return response
}

// Only run middleware on customer-facing pages (not admin, api, etc.)
export const config = {
  matcher: [
    '/',
    '/menu/:path*',
    '/checkout/:path*',
    '/order-status/:path*',
  ],
}
