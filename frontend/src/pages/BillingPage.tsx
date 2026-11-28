import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, Printer, Search } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/PageHeader'
import { AppointmentStatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { appointmentsApi, doctorsApi } from '@/lib/api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import type { AppointmentResponse, AppointmentStatus, DoctorResponse } from '@/types/hospital'

interface BillingRow {
  appointment: AppointmentResponse
  fee: number | null
  billable: boolean
}

export function BillingPage() {
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppointmentStatus>('ALL')
  const [query, setQuery] = useState('')
  const [invoice, setInvoice] = useState<BillingRow | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [appts, docs] = await Promise.all([
        appointmentsApi.list(),
        doctorsApi.list().catch(() => []),
      ])
      setAppointments(appts)
      setDoctors(docs)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load billing records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const feeByDoctorId = useMemo(() => {
    const map = new Map<number, number>()
    for (const d of doctors) {
      map.set(d.id, Number(d.consultationFee))
    }
    return map
  }, [doctors])

  const rows: BillingRow[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    return appointments
      .filter((a) => (statusFilter === 'ALL' ? true : a.status === statusFilter))
      .filter((a) => {
        if (!q) return true
        return (
          a.patientName.toLowerCase().includes(q) ||
          a.doctorName.toLowerCase().includes(q) ||
          a.departmentName.toLowerCase().includes(q) ||
          String(a.id).includes(q)
        )
      })
      .sort((a, b) => b.appointmentDateTime.localeCompare(a.appointmentDateTime))
      .map((appointment) => ({
        appointment,
        fee: feeByDoctorId.get(appointment.doctorId) ?? null,
        billable: appointment.status !== 'CANCELLED',
      }))
  }, [appointments, feeByDoctorId, query, statusFilter])

  const totals = useMemo(() => {
    let completed = 0
    let scheduled = 0
    for (const row of rows) {
      if (row.fee == null) continue
      if (row.appointment.status === 'COMPLETED') completed += row.fee
      if (row.appointment.status === 'SCHEDULED') scheduled += row.fee
    }
    return { completed, scheduled }
  }, [rows])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing & Invoices"
        subtitle="Consultation charges derived from appointment status and physician fee schedules."
      />

      <div className="grid grid-cols-1 divide-y divide-border rounded-lg border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="px-4 py-3">
          <div className="text-xs text-muted-foreground">Completed visits billed</div>
          <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {formatCurrency(totals.completed)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-xs text-muted-foreground">Pending scheduled fees</div>
          <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {formatCurrency(totals.scheduled)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-xs text-muted-foreground">Visible invoices</div>
          <div className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-foreground">
            {rows.length}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as 'ALL' | AppointmentStatus)}
        >
          <TabsList variant="line" className="border-b border-border">
            <TabsTrigger value="ALL">All</TabsTrigger>
            <TabsTrigger value="COMPLETED">Completed</TabsTrigger>
            <TabsTrigger value="SCHEDULED">Scheduled</TabsTrigger>
            <TabsTrigger value="CANCELLED">Cancelled</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search invoice, patient, doctor..."
            className="bg-card pl-8"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading invoices...
          </div>
        ) : rows.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No billable appointments match the filter.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Visit date</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Doctor & department</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Fee</TableHead>
                <TableHead className="text-right">Receipt</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.appointment.id}>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    INV-{String(row.appointment.id).padStart(4, '0')}
                  </TableCell>
                  <TableCell className="font-mono text-xs tabular-nums">
                    {formatDateTime(row.appointment.appointmentDateTime)}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{row.appointment.patientName}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.appointment.patientEmail}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{row.appointment.doctorName}</div>
                    <div className="text-xs text-muted-foreground">
                      {row.appointment.departmentName}
                    </div>
                  </TableCell>
                  <TableCell>
                    <AppointmentStatusBadge status={row.appointment.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs tabular-nums">
                    {row.billable ? formatCurrency(row.fee) : '$0.00'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setInvoice(row)}
                    >
                      <Eye className="size-3" />
                      Invoice
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog
        open={Boolean(invoice)}
        onOpenChange={(next) => {
          if (!next) setInvoice(null)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Invoice INV-
              {invoice ? String(invoice.appointment.id).padStart(4, '0') : ''}
            </DialogTitle>
            <DialogDescription>Wardline HMS Outpatient Consultation</DialogDescription>
          </DialogHeader>

          {invoice && (
            <div className="space-y-4 text-sm">
              <div className="space-y-1 rounded-lg border border-border bg-muted/40 p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Patient</span>
                  <span className="font-medium text-foreground">
                    {invoice.appointment.patientName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Physician</span>
                  <span className="text-foreground">{invoice.appointment.doctorName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Department</span>
                  <span className="text-foreground">
                    {invoice.appointment.departmentName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Visit time</span>
                  <span className="font-mono">
                    {formatDateTime(invoice.appointment.appointmentDateTime)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Visit status</span>
                  <span>{invoice.appointment.status}</span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="font-medium text-foreground">Consultation total</span>
                <span className="font-mono text-base font-semibold tabular-nums">
                  {invoice.billable ? formatCurrency(invoice.fee) : '$0.00 (Cancelled)'}
                </span>
              </div>

              <DialogFooter className="no-print">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="size-3.5" />
                  <span>Print invoice</span>
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
