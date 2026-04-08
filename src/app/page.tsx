import Link from 'next/link'
import { QrCode, UtensilsCrossed, ChefHat, Shield } from 'lucide-react'
import { Button, Card, CardContent } from '@/components/ui'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            <span className="font-bold text-xl">Restaurant POS</span>
          </div>
          <Link href="/admin/login">
            <Button variant="outline">
              <Shield className="mr-2 h-4 w-4" />
              Admin Login
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="container mx-auto px-4 py-16">
        <div className="text-center max-w-3xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
            QR Code Ordering System
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Modern, contactless ordering for your restaurant. Customers scan, browse, order, and pay - all from their phone.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Link href="/admin/login">
              <Button size="xl" className="w-full sm:w-auto">
                Access Dashboard
              </Button>
            </Link>
            <Link href="/kitchen">
              <Button size="xl" variant="outline" className="w-full sm:w-auto">
                <ChefHat className="mr-2 h-5 w-5" />
                Kitchen Display
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <QrCode className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold text-lg mb-2">QR Code Menus</h3>
              <p className="text-gray-600">
                Unique QR codes for each table. Customers scan and start ordering instantly.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <UtensilsCrossed className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Easy Menu Management</h3>
              <p className="text-gray-600">
                Update prices, mark items sold out, and manage categories in real-time.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 text-center">
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
                <ChefHat className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Kitchen Display</h3>
              <p className="text-gray-600">
                Real-time order queue for kitchen staff with audio alerts and status tracking.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Demo Table Link */}
        <div className="text-center mt-16">
          <p className="text-gray-500 mb-4">Try the customer experience:</p>
          <Link href="/menu/main-table-1-token">
            <Button variant="secondary">
              <QrCode className="mr-2 h-4 w-4" />
              View Demo Menu (Table 1)
            </Button>
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white/80 backdrop-blur mt-16">
        <div className="container mx-auto px-4 py-6 text-center text-gray-500">
          <p>Restaurant QR Ordering System</p>
        </div>
      </footer>
    </div>
  )
}
