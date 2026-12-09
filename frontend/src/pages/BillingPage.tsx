
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Eye, Plus, RefreshCw, Search, Ban, CreditCard } from 'lucide-react'
import { toast } from 'sonner'

import { PageHeader } from '@/components/PageHeader'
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

import { appointmentsApi, billingApi, doctorsApi } from '@/lib/api'
import { formatCurrency, formatDateTime } from '@/lib/format'

import type {
  AppointmentResponse,
  BillingResponse,
  BillingStatus,
  PaymentMethod,
} from '@/types/hospital'

const PAYMENT_METHODS: PaymentMethod[] = [
  'CASH',
  'CARD',
  'BKASH',
  'NAGAD',
  'BANK_TRANSFER',
]

type StatusFilter = 'ALL' | BillingStatus
type FormSubmitEvent = Parameters<NonNullable<React.ComponentProps<'form'>['onSubmit']>>[0]

function BillingStatusBadge({ status }: { status: BillingStatus }) {
  const styles: Record<BillingStatus, string> = {
    PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    PARTIAL: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
    PAID: 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300',
    CANCELLED: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  }

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {status}
    </span>
  )
}

function SummaryCard({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-foreground">
        {value}
      </div>
    </div>
  )
}

export function BillingPage() {
  const [billings, setBillings] = useState<BillingResponse[]>([])
  const [appointments, setAppointments] = useState<AppointmentResponse[]>([])
  const [doctorFees, setDoctorFees] = useState<Map<number, number>>(new Map())

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')

  const [createOpen, setCreateOpen] = useState(false)
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('')
  const [totalAmount, setTotalAmount] = useState('')
  const [description, setDescription] = useState('')

  const [selectedBill, setSelectedBill] = useState<BillingResponse | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)

  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [transactionReference, setTransactionReference] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)

    try {
      const [billingData, appointmentData, doctorData] = await Promise.all([
        billingApi.list(),
        appointmentsApi.list(),
        doctorsApi.list(),
      ])

      setBillings(billingData)
      setAppointments(appointmentData)

      const fees = new Map<number, number>()
      doctorData.forEach((doctor) => {
        fees.set(doctor.id, Number(doctor.consultationFee))
      })
      setDoctorFees(fees)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to load billing records.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const billedAppointmentIds = useMemo(
    () =>
      new Set(
        billings
          .map((bill) => bill.appointmentId)
          .filter((id): id is number => id !== null)
      ),
    [billings]
  )

  const availableAppointments = useMemo(
    () =>
      appointments.filter(
        (appointment) =>
          appointment.status === 'COMPLETED' &&
          !billedAppointmentIds.has(appointment.id)
      ),
    [appointments, billedAppointmentIds]
  )

  const selectedAppointment = useMemo(
    () =>
      appointments.find(
        (appointment) => String(appointment.id) === selectedAppointmentId
      ),
    [appointments, selectedAppointmentId]
  )

  const filteredBillings = useMemo(() => {
    const search = query.trim().toLowerCase()

    return billings.filter((bill) => {
      const matchesStatus =
        statusFilter === 'ALL' || bill.status === statusFilter

      const matchesSearch =
        !search ||
        bill.patientName.toLowerCase().includes(search) ||
        bill.patientEmail.toLowerCase().includes(search) ||
        String(bill.id).includes(search) ||
        String(bill.appointmentId ?? '').includes(search)

      return matchesStatus && matchesSearch
    })
  }, [billings, query, statusFilter])

  const totals = useMemo(() => {
    return billings.reduce(
      (result, bill) => {
        if (bill.status !== 'CANCELLED') {
          result.total += Number(bill.totalAmount)
          result.collected += Number(bill.paidAmount)
          result.outstanding += Number(bill.dueAmount)
        }

        if (bill.status === 'PENDING' || bill.status === 'PARTIAL') {
          result.pending += 1
        }

        return result
      },
      {
        total: 0,
        collected: 0,
        outstanding: 0,
        pending: 0,
      }
    )
  }, [billings])

  const resetCreateForm = () => {
    setSelectedAppointmentId('')
    setTotalAmount('')
    setDescription('')
  }

  const handleAppointmentChange = (appointmentId: string) => {
    setSelectedAppointmentId(appointmentId)

    const appointment = appointments.find(
      (item) => String(item.id) === appointmentId
    )

    if (appointment) {
      const fee = doctorFees.get(appointment.doctorId)
      setTotalAmount(fee !== undefined ? String(fee) : '')
      setDescription(`${appointment.departmentName} consultation`)
    } else {
      setTotalAmount('')
      setDescription('')
    }
  }

  const handleCreateBill = async (event:FormSubmitEvent) => {
    event.preventDefault()

    if (!selectedAppointment) {
      toast.error('Please select a completed appointment.')
      return
    }

    const amount = Number(totalAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Enter a valid invoice amount.')
      return
    }

    setSaving(true)

    try {
      const created = await billingApi.create({
        patientId: selectedAppointment.patientId,
        appointmentId: selectedAppointment.id,
        totalAmount: amount,
        description: description.trim(),
      })

      toast.success(`Invoice #${created.id} created successfully.`)
      setCreateOpen(false)
      resetCreateForm()
      await loadData()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to create invoice.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleViewBill = async (id: number) => {
    setDetailsLoading(true)
    setSelectedBill(null)
    setPaymentAmount('')
    setTransactionReference('')
    setPaymentMethod('CASH')

    try {
      const bill = await billingApi.getById(id)
      setSelectedBill(bill)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to load invoice details.'
      )
    } finally {
      setDetailsLoading(false)
    }
  }

  const handlePayment = async (event:FormSubmitEvent) => {
    event.preventDefault()

    if (!selectedBill) return

    const amount = Number(paymentAmount)

    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Enter a valid payment amount.')
      return
    }

    if (amount > Number(selectedBill.dueAmount)) {
      toast.error('Payment cannot exceed the outstanding balance.')
      return
    }

    setSaving(true)

    try {
      await billingApi.addPayment(selectedBill.id, {
        amount,
        paymentMethod: paymentMethod,
        transactionReference: transactionReference.trim() || null,
      })

      toast.success('Payment recorded successfully.')

      const updatedBill = await billingApi.getById(selectedBill.id)
      setSelectedBill(updatedBill)
      setPaymentAmount('')
      setTransactionReference('')

      await loadData()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to record payment.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleCancelBill = async () => {
    if (!selectedBill) return

    if (!window.confirm(`Cancel invoice #${selectedBill.id}?`)) return

    setSaving(true)

    try {
      await billingApi.cancel(selectedBill.id)

      toast.success('Invoice cancelled successfully.')
      const updatedBill = await billingApi.getById(selectedBill.id)
      setSelectedBill(updatedBill)

      await loadData()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Failed to cancel invoice.'
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing & Invoices"
        subtitle="Manage invoices, outstanding balances, and patient payments."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Total invoiced" value={formatCurrency(totals.total)} />
        <SummaryCard label="Total collected" value={formatCurrency(totals.collected)} />
        <SummaryCard label="Outstanding balance" value={formatCurrency(totals.outstanding)} />
        <SummaryCard label="Pending invoices" value={String(totals.pending)} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'PENDING', 'PARTIAL', 'PAID', 'CANCELLED'] as StatusFilter[]).map(
            (status) => (
              <Button
                key={status}
                size="sm"
                variant={statusFilter === status ? 'default' : 'outline'}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'ALL' ? 'All' : status}
              </Button>
            )
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search invoice or patient..."
              className="bg-card pl-8"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <Button variant="outline" size="sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw className="size-4" />
            Refresh
          </Button>

          <Button size="sm" onClick={() => setCreateOpen(true)} disabled={availableAppointments.length === 0}>
            <Plus className="size-4" />
            Create invoice
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        {loading ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            Loading billing records...
          </div>
        ) : filteredBillings.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            No billing records found.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Patient</TableHead>
                <TableHead>Appointment</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Paid</TableHead>
                <TableHead>Due</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBillings.map((bill) => (
                <TableRow key={bill.id}>
                  <TableCell className="font-mono text-xs">
                    INV-{String(bill.id).padStart(4, '0')}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{bill.patientName}</div>
                    <div className="text-xs text-muted-foreground">{bill.patientEmail}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{bill.appointmentId ?? 'Manual'}</TableCell>
                  <TableCell className="font-mono text-xs">{formatCurrency(Number(bill.totalAmount))}</TableCell>
                  <TableCell className="font-mono text-xs text-green-700 dark:text-green-400">
                    {formatCurrency(Number(bill.paidAmount))}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-amber-700 dark:text-amber-400">
                    {formatCurrency(Number(bill.dueAmount))}
                  </TableCell>
                  <TableCell><BillingStatusBadge status={bill.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="xs" onClick={() => void handleViewBill(bill.id)}>
                      <Eye className="size-3" />
                      Details
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open)
          if (!open) resetCreateForm()
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create invoice</DialogTitle>
            <DialogDescription>
              Create an invoice for a completed appointment.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateBill} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Completed appointment</label>
              <select
                required
                value={selectedAppointmentId}
                onChange={(event) => handleAppointmentChange(event.target.value)}
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select an appointment</option>
                {availableAppointments.map((appointment) => (
                  <option key={appointment.id} value={appointment.id}>
                    #{appointment.id} — {appointment.patientName} — {appointment.doctorName}
                  </option>
                ))}
              </select>
              {availableAppointments.length === 0 && (
                <p className="text-xs text-muted-foreground">
                  No completed, unbilled appointments are available.
                </p>
              )}
            </div>

            {selectedAppointment && (
              <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">Patient</span>
                  <span className="font-medium">{selectedAppointment.patientName}</span>
                </div>
                <div className="mt-1 flex justify-between gap-3">
                  <span className="text-muted-foreground">Doctor</span>
                  <span>{selectedAppointment.doctorName}</span>
                </div>
                <div className="mt-1 flex justify-between gap-3">
                  <span className="text-muted-foreground">Appointment</span>
                  <span>#{selectedAppointment.id}</span>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-sm font-medium">Total amount (BDT)</label>
              <Input
                type="number"
                min="0.01"
                step="0.01"
                required
                value={totalAmount}
                onChange={(event) => setTotalAmount(event.target.value)}
                placeholder="Enter invoice amount"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Cardiology consultation"
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)} disabled={saving}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving || !selectedAppointment}>
                {saving ? 'Creating...' : 'Create invoice'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selectedBill) || detailsLoading}
        onOpenChange={(open) => {
          if (!open) setSelectedBill(null)
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {detailsLoading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              Loading invoice details...
            </div>
          ) : selectedBill ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  Invoice INV-{String(selectedBill.id).padStart(4, '0')}
                </DialogTitle>
                <DialogDescription>
                  Wardline HMS billing and payment details.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="rounded-lg border border-border bg-muted/40 p-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-muted-foreground">Patient</span>
                    <span className="font-medium">{selectedBill.patientName}</span>
                  </div>
                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-muted-foreground">Email</span>
                    <span>{selectedBill.patientEmail}</span>
                  </div>
                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-muted-foreground">Appointment</span>
                    <span>{selectedBill.appointmentId ?? 'Manual invoice'}</span>
                  </div>
                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-muted-foreground">Created</span>
                    <span>{formatDateTime(selectedBill.createdAt)}</span>
                  </div>
                  <div className="mt-2 flex justify-between gap-3">
                    <span className="text-muted-foreground">Status</span>
                    <BillingStatusBadge status={selectedBill.status} />
                  </div>
                  {selectedBill.description && (
                    <div className="mt-2 border-t border-border pt-2">
                      <span className="text-muted-foreground">Description: </span>
                      {selectedBill.description}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <SummaryCard label="Total" value={formatCurrency(Number(selectedBill.totalAmount))} />
                  <SummaryCard label="Paid" value={formatCurrency(Number(selectedBill.paidAmount))} />
                  <SummaryCard label="Due" value={formatCurrency(Number(selectedBill.dueAmount))} />
                </div>

                <div className="space-y-2">
                  <h3 className="text-sm font-semibold">Payment history</h3>
                  {selectedBill.payments.length === 0 ? (
                    <p className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                      No payments recorded yet.
                    </p>
                  ) : (
                    <div className="rounded-md border border-border">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Payment</TableHead>
                            <TableHead>Method</TableHead>
                            <TableHead>Reference</TableHead>
                            <TableHead>Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {selectedBill.payments.map((payment) => (
                            <TableRow key={payment.id}>
                              <TableCell className="font-mono text-xs">
                                {formatCurrency(Number(payment.amount))}
                              </TableCell>
                              <TableCell className="text-xs">{payment.method}</TableCell>
                              <TableCell className="text-xs">{payment.transactionReference || '—'}</TableCell>
                              <TableCell className="text-xs">{formatDateTime(payment.paymentDate)}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>

                {selectedBill.dueAmount > 0 && selectedBill.status !== 'CANCELLED' && (
                  <form onSubmit={handlePayment} className="space-y-3 rounded-lg border border-border p-3">
                    <div className="flex items-center gap-2">
                      <CreditCard className="size-4" />
                      <h3 className="text-sm font-semibold">Record payment</h3>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Payment amount (BDT)</label>
                      <Input
                        type="number"
                        min="0.01"
                        max={selectedBill.dueAmount}
                        step="0.01"
                        required
                        value={paymentAmount}
                        onChange={(event) => setPaymentAmount(event.target.value)}
                        placeholder={`Maximum ${selectedBill.dueAmount}`}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Payment method</label>
                      <select
                        value={paymentMethod}
                        onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                        className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                      >
                        {PAYMENT_METHODS.map((method) => (
                          <option key={method} value={method}>
                            {method.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Transaction reference (optional)</label>
                      <Input
                        value={transactionReference}
                        onChange={(event) => setTransactionReference(event.target.value)}
                        placeholder="Transaction ID"
                      />
                    </div>

                    <Button type="submit" className="w-full" disabled={saving}>
                      {saving ? 'Recording...' : 'Record payment'}
                    </Button>
                  </form>
                )}

                <DialogFooter className="flex-col gap-2 sm:flex-row">
                  {selectedBill.status !== 'CANCELLED' && selectedBill.paidAmount === 0 && (
                    <Button variant="destructive" onClick={() => void handleCancelBill()} disabled={saving}>
                      <Ban className="size-4" />
                      Cancel invoice
                    </Button>
                  )}
                  <Button variant="outline" onClick={() => setSelectedBill(null)}>
                    Close
                  </Button>
                </DialogFooter>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
