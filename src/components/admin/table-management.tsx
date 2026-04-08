'use client'

import { useState, useRef } from 'react'
import { Plus, Pencil, Trash2, QrCode, Download, Printer } from 'lucide-react'
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Badge,
  Switch,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  Input,
  Label,
} from '@/components/ui'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'

interface Table {
  id: string
  number: string
  section: string
  capacity: number
  qrToken: string
  isActive: boolean
}

interface TableManagementProps {
  initialTables: Table[]
}

export function TableManagement({ initialTables }: TableManagementProps) {
  const [tables, setTables] = useState(initialTables)
  const [editingTable, setEditingTable] = useState<Table | null>(null)
  const [isNewTable, setIsNewTable] = useState(false)
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [showQRDialog, setShowQRDialog] = useState(false)

  // Group tables by section
  const tablesBySection = tables.reduce((acc, table) => {
    if (!acc[table.section]) {
      acc[table.section] = []
    }
    acc[table.section].push(table)
    return acc
  }, {} as Record<string, Table[]>)

  const handleSaveTable = async (data: Partial<Table>) => {
    try {
      const url = isNewTable ? '/api/tables' : `/api/tables/${data.id}`
      const method = isNewTable ? 'POST' : 'PATCH'

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) throw new Error('Failed to save')

      const result = await response.json()

      if (isNewTable) {
        setTables((prev) => [...prev, result.data])
      } else {
        setTables((prev) =>
          prev.map((t) => (t.id === data.id ? { ...t, ...data } : t))
        )
      }

      toast.success(isNewTable ? 'Table created' : 'Table updated')
      setEditingTable(null)
      setIsNewTable(false)
    } catch {
      toast.error('Failed to save table')
    }
  }

  const handleDeleteTable = async (table: Table) => {
    if (!confirm(`Delete table ${table.number}?`)) return

    try {
      const response = await fetch(`/api/tables/${table.id}`, {
        method: 'DELETE',
      })

      if (!response.ok) throw new Error('Failed to delete')

      setTables((prev) => prev.filter((t) => t.id !== table.id))
      toast.success('Table deleted')
    } catch {
      toast.error('Failed to delete table')
    }
  }

  const handleToggleActive = async (table: Table) => {
    try {
      const response = await fetch(`/api/tables/${table.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !table.isActive }),
      })

      if (!response.ok) throw new Error('Failed to update')

      setTables((prev) =>
        prev.map((t) =>
          t.id === table.id ? { ...t, isActive: !t.isActive } : t
        )
      )
    } catch {
      toast.error('Failed to update table')
    }
  }

  const getQRUrl = (table: Table) => {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin
    return `${baseUrl}/menu/${table.qrToken}`
  }

  const downloadQR = async (table: Table) => {
    try {
      const response = await fetch(`/api/tables/${table.id}/qr`)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `table-${table.number}-qr.png`
      a.click()
      window.URL.revokeObjectURL(url)
    } catch {
      toast.error('Failed to download QR code')
    }
  }

  const printQR = (table: Table) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    const qrUrl = getQRUrl(table)
    printWindow.document.write(`
      <html>
        <head>
          <title>Table ${table.number} QR Code</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              font-family: Arial, sans-serif;
            }
            .qr-container {
              text-align: center;
              padding: 20px;
              border: 2px solid #000;
              border-radius: 10px;
            }
            h2 { margin: 0 0 10px 0; }
            p { margin: 5px 0; color: #666; }
            img { margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="qr-container">
            <h2>Table ${table.number}</h2>
            <p>${table.section}</p>
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrUrl)}" />
            <p>Scan to order</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.close();
            }
          </script>
        </body>
      </html>
    `)
    printWindow.document.close()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Table Management</h1>
          <p className="text-gray-500">Manage tables and generate QR codes</p>
        </div>
        <Button
          onClick={() => {
            setIsNewTable(true)
            setEditingTable({
              id: '',
              number: '',
              section: 'Main',
              capacity: 4,
              qrToken: '',
              isActive: true,
            })
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Table
        </Button>
      </div>

      {/* Tables by Section */}
      {Object.entries(tablesBySection).map(([section, sectionTables]) => (
        <Card key={section}>
          <CardHeader>
            <CardTitle className="text-lg">{section}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {sectionTables.map((table) => (
                <div
                  key={table.id}
                  className={cn(
                    'relative p-4 rounded-lg border-2 transition-all',
                    table.isActive
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 bg-gray-50 opacity-60'
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-bold text-lg">Table {table.number}</h3>
                      <p className="text-sm text-gray-500">
                        {table.capacity} seats
                      </p>
                    </div>
                    <Switch
                      checked={table.isActive}
                      onCheckedChange={() => handleToggleActive(table)}
                    />
                  </div>

                  <div className="flex gap-2 mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => {
                        setSelectedTable(table)
                        setShowQRDialog(true)
                      }}
                    >
                      <QrCode className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsNewTable(false)
                        setEditingTable(table)
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteTable(table)}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {tables.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-500">No tables yet. Add your first table to get started.</p>
          </CardContent>
        </Card>
      )}

      {/* Table Edit Dialog */}
      <TableDialog
        table={editingTable}
        isNew={isNewTable}
        onClose={() => {
          setEditingTable(null)
          setIsNewTable(false)
        }}
        onSave={handleSaveTable}
      />

      {/* QR Code Dialog */}
      {selectedTable && (
        <Dialog open={showQRDialog} onOpenChange={setShowQRDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>QR Code - Table {selectedTable.number}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center py-4">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(getQRUrl(selectedTable))}`}
                alt={`QR Code for Table ${selectedTable.number}`}
                className="rounded-lg border"
              />
              <p className="mt-4 text-sm text-gray-500 text-center">
                Customers scan this code to view menu and order
              </p>
              <p className="mt-2 text-xs text-gray-400 break-all text-center">
                {getQRUrl(selectedTable)}
              </p>
            </div>
            <DialogFooter className="flex gap-2">
              <Button variant="outline" onClick={() => downloadQR(selectedTable)}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button onClick={() => printQR(selectedTable)}>
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}

// Table Edit Dialog
function TableDialog({
  table,
  isNew,
  onClose,
  onSave,
}: {
  table: Table | null
  isNew: boolean
  onClose: () => void
  onSave: (data: Partial<Table>) => void
}) {
  const [formData, setFormData] = useState(
    table || { number: '', section: 'Main', capacity: 4, isActive: true }
  )

  if (!table) return null

  return (
    <Dialog open={!!table} onOpenChange={() => onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Add Table' : 'Edit Table'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="number">Table Number</Label>
              <Input
                id="number"
                value={formData.number}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, number: e.target.value }))
                }
                placeholder="e.g., 1, 2, A1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capacity">Capacity</Label>
              <Input
                id="capacity"
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    capacity: parseInt(e.target.value) || 1,
                  }))
                }
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="section">Section</Label>
            <Input
              id="section"
              value={formData.section}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, section: e.target.value }))
              }
              placeholder="e.g., Main, Patio, Bar"
            />
          </div>
          <div className="flex items-center gap-2">
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({ ...prev, isActive: checked }))
              }
            />
            <Label>Active</Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onSave({ ...table, ...formData })}>
            {isNew ? 'Create' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
