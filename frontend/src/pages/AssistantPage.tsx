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
import {
  explainMedicalText,
  HOSPITAL_FAQS,
  MEDICAL_GLOSSARY,
} from '@/lib/medicalGlossary'
import type {
  DepartmentResponse,
  DoctorResponse,
  MedicalRecordResponse,
} from '@/types/hospital'

export function AssistantPage() {
  const { user } = useAuth()
  const canReadRecords =
    user?.role === 'ADMIN' || user?.role === 'DOCTOR' || user?.role === 'PATIENT'

  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])
  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [customText, setCustomText] = useState('')
  const [faqQuery, setFaqQuery] = useState('')

  const loadData = useCallback(async () => {
    const [depts, docs, recs] = await Promise.all([
      departmentsApi.list().catch(() => []),
      doctorsApi.list().catch(() => []),
      canReadRecords ? medicalRecordsApi.list().catch(() => []) : Promise.resolve([]),
    ])
    setDepartments(depts)
    setDoctors(docs)
    setRecords(recs)
    if (recs.length > 0 && !selectedRecordId) {
      setSelectedRecordId(String(recs[0].id))
    }
  }, [canReadRecords, selectedRecordId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const activeRecord = useMemo(
    () => records.find((r) => String(r.id) === selectedRecordId) ?? null,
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

  const matchedTerms = useMemo(() => explainMedicalText(analysisText), [analysisText])

  const directoryMatches = useMemo(() => {
    const q = faqQuery.trim().toLowerCase()
    const matchingDepts = q
      ? departments.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            (d.description ?? '').toLowerCase().includes(q)
        )
      : departments

    const matchingDocs = q
      ? doctors.filter(
          (d) =>
            d.fullName.toLowerCase().includes(q) ||
            d.specialization.toLowerCase().includes(q) ||
            d.departmentName.toLowerCase().includes(q)
        )
      : doctors

    const matchingFaqs = q
      ? HOSPITAL_FAQS.filter(
          (f) =>
            f.question.toLowerCase().includes(q) ||
            f.answer.toLowerCase().includes(q) ||
            f.category.toLowerCase().includes(q)
        )
      : HOSPITAL_FAQS

    return { matchingDepts, matchingDocs, matchingFaqs }
  }, [departments, doctors, faqQuery])

  const selectedRecordLabel = useMemo(() => {
    if (!activeRecord) return 'Select an authorized medical record'
    return `#${activeRecord.id} — ${activeRecord.patientName} (${activeRecord.diagnosis})`
  }, [activeRecord])

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clinical Assistant"
        subtitle="Structured record summarization, medical terminology explanations, and approved hospital FAQ search."
        actions={
          <Badge variant="outline" className="rounded-md text-xs font-normal text-muted-foreground">
            Spring AI endpoints pending on backend · Local glossary active
          </Badge>
        }
      />

      <Tabs defaultValue="records">
        <TabsList variant="line" className="border-b border-border">
          <TabsTrigger value="records">Record & term explainer</TabsTrigger>
          <TabsTrigger value="directory">Hospital FAQ & directory search</TabsTrigger>
        </TabsList>

        <TabsContent value="records" className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card className="border border-border shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Input source</CardTitle>
                <CardDescription>
                  Select an authorized record or paste report text to extract plain-language terms.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {canReadRecords && (
                  <div className="space-y-1.5">
                    <Label>Authorized medical record</Label>
                    <Select
                      value={selectedRecordId}
                      onValueChange={(v) => {
                        setSelectedRecordId(v ?? '')
                        setCustomText('')
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue>{selectedRecordLabel}</SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {records.map((r) => (
                          <SelectItem key={r.id} value={String(r.id)}>
                            #{r.id} — {r.patientName}: {r.diagnosis}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="custom-report-text">Or paste report / clinical terminology</Label>
                  <Textarea
                    id="custom-report-text"
                    rows={5}
                    placeholder="Example: Patient presents with mild dyspnea, elevated HbA1c, and hypertension. Ordered CBC and lipid panel."
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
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
                      <span className="font-medium">Care plan:</span> {activeRecord.treatment}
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
                    : 'Recognized terms will appear below. Showing common clinical reference items.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {(matchedTerms.length > 0 ? matchedTerms : MEDICAL_GLOSSARY.slice(0, 5)).map(
                  (entry) => (
                    <div
                      key={entry.term}
                      className="rounded-md border border-border bg-muted/30 px-3 py-2.5 text-sm"
                    >
                      <div className="font-medium text-foreground">{entry.term}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground">
                        {entry.plainLanguage}
                      </div>
                    </div>
                  )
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
              placeholder="Search hospital policies, departments, or doctors..."
              className="bg-card pl-8"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="border border-border shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">
                  Hospital processes & policies ({directoryMatches.matchingFaqs.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {directoryMatches.matchingFaqs.map((faq) => (
                  <div key={faq.id} className="rounded-md border border-border p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground">{faq.question}</span>
                      <Badge variant="outline" className="rounded-md text-xs">
                        {faq.category}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">{faq.answer}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border border-border shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">
                  Approved departments & doctors
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    Departments ({directoryMatches.matchingDepts.length})
                  </div>
                  <div className="space-y-1.5">
                    {directoryMatches.matchingDepts.map((dept) => (
                      <div
                        key={dept.id}
                        className="rounded-md border border-border px-3 py-2 text-xs"
                      >
                        <div className="font-medium text-foreground">{dept.name}</div>
                        {dept.description && (
                          <div className="text-muted-foreground">{dept.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-medium text-muted-foreground">
                    Physicians ({directoryMatches.matchingDocs.length})
                  </div>
                  <div className="space-y-1.5">
                    {directoryMatches.matchingDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-foreground">{doc.fullName}</div>
                          <div className="text-muted-foreground">
                            {doc.departmentName} · {doc.specialization}
                          </div>
                        </div>
                        <span className="font-mono tabular-nums">
                          {formatCurrency(doc.consultationFee)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
