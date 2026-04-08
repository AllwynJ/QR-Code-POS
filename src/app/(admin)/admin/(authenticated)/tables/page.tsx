import { prisma } from '@/lib/prisma'
import { TableManagement } from '@/components/admin/table-management'

async function getTables() {
  const tables = await prisma.table.findMany({
    orderBy: [{ section: 'asc' }, { number: 'asc' }],
  })

  return tables.map((table) => ({
    id: table.id,
    number: table.number,
    section: table.section,
    capacity: table.capacity,
    qrToken: table.qrToken,
    isActive: table.isActive,
  }))
}

export default async function TablesPage() {
  const tables = await getTables()

  return <TableManagement initialTables={tables} />
}
