import { NextRequest, NextResponse } from 'next/server'
import { locales, type Locale } from '@/lib/i18n/config'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { locale } = body

    // Validate locale
    if (!locale || !locales.includes(locale as Locale)) {
      return NextResponse.json(
        { error: 'Invalid locale' },
        { status: 400 }
      )
    }

    // Create response with cookie
    const response = NextResponse.json({ success: true, locale })
    
    response.cookies.set('locale', locale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365, // 1 year
      sameSite: 'lax',
    })

    return response
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to set locale' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  const locale = request.cookies.get('locale')?.value || 'en'
  return NextResponse.json({ locale })
}
