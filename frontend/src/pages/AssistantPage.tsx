
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/context/AuthContext'
import { departmentsApi, doctorsApi, medicalRecordsApi } from '@/lib/api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { explainMedicalText} from '@/lib/medicalGlossary'
import type {
  DepartmentResponse,
  DoctorResponse,
  MedicalRecordResponse,
} from '@/types/hospital'

export function AssistantPage() {
  const { user, isPreview } = useAuth()

  const canReadRecords =
    user?.role === 'ADMIN' || user?.role === 'DOCTOR' || user?.role === 'PATIENT'

  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [customText, setCustomText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadData = useCallback(async () => {
    if (isPreview) {
      setError('Hospital data is unavailable in preview mode. Sign in with a real account.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const [depts, docs, recs] = await Promise.all([
        departmentsApi.list(),
        doctorsApi.list(),
        canReadRecords
          ? medicalRecordsApi.list()
          : Promise.resolve([] as MedicalRecordResponse[]),
      ])

      setDepartments(depts)
      setDoctors(docs)
      setRecords(recs)

      setSelectedRecordId((current) => {
        if (current && recs.some((record) => String(record.id) === current)) {
          return current
        }
        return recs.length > 0 ? String(recs[0].id) : ''
      })
    } catch (err) {
      setDepartments([])
      setDoctors([])
      setRecords([])
      setError(
        err instanceof Error ? err.message : 'Failed to load hospital data.'
      )
    } finally {
      setLoading(false)
    }
  }, [canReadRecords, isPreview])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const activeRecord = useMemo(
    () => records.find((record) => String(record.id) === selectedRecordId) ?? null,
    [records, selectedRecordId]
  )

  const analysisText = useMemo(() => {
    if (customText.trim()) return customText
    if (!activeRecord) return ''

    return [
      activeRecord.diagnosis,
      activeRecord.symptoms ?? '',
      activeRecord.treatment ?? '',
      activeRecord.notes ?? '',
    ].join(' ')
  }, [activeRecord, customText])

  const matchedTerms = useMemo(
    () => explainMedicalText(analysisText),
    [analysisText]
  )

  const directoryMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return {
      departments: departments.filter(
        (department) =>
          !query ||
          department.name.toLowerCase().includes(query) ||
          (department.description ?? '').toLowerCase().includes(query)
      ),
      doctors: doctors.filter(
        (doctor) =>
          !query ||
          doctor.fullName.toLowerCase().includes(query) ||
          doctor.specialization.toLowerCase().includes(query) ||
          doctor.departmentName.toLowerCase().includes(query)
      ),
    }
  }, [departments, doctors, searchQuery])

  const selectedRecordLabel = activeRecord
    ? `#${activeRecord.id} — ${activeRecord.patientName} (${activeRecord.diagnosis})`
    : 'No medical record available'

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clinical Assistant"
        subtitle="Medical record summaries, terminology explanations, and hospital directory search."
        actions={
          <Badge variant="outline" className="rounded-md text-xs font-normal text-muted-foreground">
            Local terminology reference · AI integration pending
          </Badge>
        }
      />

      {loading ? (
        <Card className="border border-border shadow-none">
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Loading clinical data...
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="border border-destructive/40 shadow-none">
          <CardContent className="space-y-3 py-8 text-center">
            <p className="text-sm text-destructive">{error}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="text-sm font-medium underline underline-offset-4"
            >
              Retry
            </button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="records">
          <TabsList variant="line" className="border-b border-border">
            <TabsTrigger value="records">Record & term explainer</TabsTrigger>
            <TabsTrigger value="directory">Hospital directory</TabsTrigger>
          </TabsList>

          <TabsContent value="records" className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <Card className="border border-border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">Input source</CardTitle>
                  <CardDescription>
                    Select an authorized medical record or paste clinical text.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {canReadRecords && (
                    <div className="space-y-1.5">
                      <Label>Authorized medical record</Label>
                      <Select
                        value={selectedRecordId}
                        onValueChange={(value) => {
                          setSelectedRecordId(value ?? '')
                          setCustomText('')
                        }}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue>{selectedRecordLabel}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {records.map((record) => (
                            <SelectItem key={record.id} value={String(record.id)}>
                              #{record.id} — {record.patientName}: {record.diagnosis}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {records.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          No authorized medical records available.
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="custom-report-text">
                      Or paste report / clinical terminology
                    </Label>
                    <Textarea
                      id="custom-report-text"
                      rows={5}
                      placeholder="Paste clinical terminology or report text..."
                      value={customText}
                      onChange={(event) => setCustomText(event.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4 lg:col-span-7">
              {activeRecord && !customText.trim() && (
                <Card className="border border-border shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Structured record summary (#{activeRecord.id})
                    </CardTitle>
                    <CardDescription>
                      {activeRecord.patientName} · Dr. {activeRecord.doctorName} (
                      {activeRecord.specialization}) · {formatDateTime(activeRecord.createAt)}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2 text-sm">
                    <p>
                      <span className="font-medium">Primary finding:</span>{' '}
                      {activeRecord.diagnosis}
                    </p>

                    {activeRecord.symptoms && (
                      <p>
                        <span className="font-medium">Reported symptoms:</span>{' '}
                        {activeRecord.symptoms}
                      </p>
                    )}

                    {activeRecord.treatment && (
                      <p>
                        <span className="font-medium">Care plan:</span>{' '}
                        {activeRecord.treatment}
                      </p>
                    )}

                    {activeRecord.notes && (
                      <p className="text-muted-foreground">
                        <span className="font-medium text-foreground">Notes:</span>{' '}
                        {activeRecord.notes}
                      </p>
                    )}
                  </CardContent>
                </Card>
              )}

              <Card className="border border-border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Plain-language terminology breakdown
                  </CardTitle>
                  <CardDescription>
                    {matchedTerms.length > 0
                      ? `${matchedTerms.length} recognized term(s) matched in current text.`
                      : 'Enter clinical text to identify recognized medical terms.'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-2.5">
                  {matchedTerms.length > 0 ? (
                    matchedTerms.map((entry) => (
                      <div
                        key={entry.term}
                        className="rounded-md border border-border bg-muted/30 px-3 py-2.5 text-sm"
                      >
                        <div className="font-medium text-foreground">{entry.term}</div>
                        <div className="mt-0.5 text-xs text-muted-foreground">
                          {entry.plainLanguage}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No matching glossary terms found.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="directory" className="mt-5 space-y-5">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search departments or doctors..."
                className="bg-card pl-8"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card className="border border-border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Departments ({directoryMatches.departments.length})
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-2">
                  {directoryMatches.departments.length > 0 ? (
                    directoryMatches.departments.map((department) => (
                      <div
                        key={department.id}
                        className="rounded-md border border-border px-3 py-2 text-sm"
                      >
                        <div className="font-medium text-foreground">{department.name}</div>
                        {department.description && (
                          <div className="text-xs text-muted-foreground">
                            {department.description}
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No matching departments found.
                    </p>
                  )}
                </CardContent>
              </Card>

              <Card className="border border-border shadow-none">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Physicians ({directoryMatches.doctors.length})
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-2">
                  {directoryMatches.doctors.length > 0 ? (
                    directoryMatches.doctors.map((doctor) => (
                      <div
                        key={doctor.id}
                        className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-foreground">{doctor.fullName}</div>
                          <div className="text-muted-foreground">
                            {doctor.departmentName} · {doctor.specialization}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono tabular-nums">
                          {formatCurrency(doctor.consultationFee)}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No matching doctors found.
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
