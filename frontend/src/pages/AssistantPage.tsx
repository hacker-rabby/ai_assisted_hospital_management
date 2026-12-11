
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Bot, Search, Send, Trash2 } from 'lucide-react'

import { PageHeader } from '@/components/PageHeader'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

import { useAuth } from '@/context/AuthContext'
import {
  assistantApi,
  departmentsApi,
  doctorsApi,
  medicalRecordsApi,
} from '@/lib/api'
import { formatCurrency, formatDateTime } from '@/lib/format'
import { explainMedicalText } from '@/lib/medicalGlossary'

import type {
  DepartmentResponse,
  DoctorResponse,
  MedicalRecordResponse,
} from '@/types/hospital'

type ChatMessage = {
  role: 'user' | 'assistant'
  content: string
}

export function AssistantPage() {
  const { user, isPreview } = useAuth()

  const canReadRecords =
    user?.role === 'ADMIN' ||
    user?.role === 'DOCTOR' ||
    user?.role === 'PATIENT'

  // Hospital data
  const [records, setRecords] = useState<MedicalRecordResponse[]>([])
  const [departments, setDepartments] = useState<DepartmentResponse[]>([])
  const [doctors, setDoctors] = useState<DoctorResponse[]>([])

  const [selectedRecordId, setSelectedRecordId] = useState('')
  const [customText, setCustomText] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // AI conversation
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [question, setQuestion] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [chatError, setChatError] = useState('')

  // Load hospital data
  const loadData = useCallback(async () => {
    if (isPreview) {
      setError(
        'Hospital data is unavailable in preview mode. Sign in with a real account.'
      )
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
        err instanceof Error
          ? err.message
          : 'Failed to load hospital data.'
      )
    } finally {
      setLoading(false)
    }
  }, [canReadRecords, isPreview])

  useEffect(() => {
    void loadData()
  }, [loadData])

  // Selected medical record
  const activeRecord = useMemo(
    () =>
      records.find(
        (record) => String(record.id) === selectedRecordId
      ) ?? null,
    [records, selectedRecordId]
  )

  // Text used by the terminology explainer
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

  // Hospital directory search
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

  // Send a message to Gemini with previous conversation history
  const handleSendMessage = async () => {
    const message = question.trim()

    if (!message || chatLoading) return

    // Send only the previous 10 messages as conversation history.
    const history = messages.slice(-10)

    setMessages((previous) => [
      ...previous,
      { role: 'user', content: message },
    ])

    setQuestion('')
    setChatLoading(true)
    setChatError('')

    try {
      const response = await assistantApi.chat(message, history)

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: response.answer,
        },
      ])
    } catch (err) {
      setChatError(
        err instanceof Error
          ? err.message
          : 'Failed to get AI response. Please try again.'
      )
    } finally {
      setChatLoading(false)
    }
  }

  const handleClearChat = () => {
    if (chatLoading) return

    setMessages([])
    setQuestion('')
    setChatError('')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Clinical Assistant"
        subtitle="AI health assistance, medical terminology explanations, and hospital directory."
        actions={
          <Badge
            variant="outline"
            className="rounded-md text-xs font-normal text-muted-foreground"
          >
            Gemini AI powered
          </Badge>
        }
      />

      <Tabs defaultValue="ai">
        <TabsList variant="line" className="border-b border-border">
          <TabsTrigger value="ai">
            AI Medical Assistant
          </TabsTrigger>

          <TabsTrigger value="records">
            Record & term explainer
          </TabsTrigger>

          <TabsTrigger value="directory">
            Hospital directory
          </TabsTrigger>
        </TabsList>

        {/* AI CHAT */}
        <TabsContent value="ai" className="mt-5">
          <Card className="border border-border shadow-none">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bot className="size-5" />
                  Gemini Medical Assistant
                </CardTitle>

                <CardDescription>
                  Ask general health questions and continue the conversation
                  with follow-up questions.
                </CardDescription>
              </div>

              <button
                type="button"
                onClick={handleClearChat}
                disabled={chatLoading || messages.length === 0}
                className="inline-flex shrink-0 items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-medium transition-colors hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
              >
                <Trash2 className="size-3.5" />
                Clear chat
              </button>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Conversation */}
              <div className="min-h-[320px] max-h-[520px] space-y-4 overflow-y-auto rounded-lg border border-border bg-muted/20 p-4">
                {messages.length === 0 && (
                  <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
                    <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-primary/10">
                      <Bot className="size-7 text-primary" />
                    </div>

                    <h3 className="text-sm font-semibold">
                      How can I help you?
                    </h3>

                    <p className="mt-2 max-w-sm text-xs text-muted-foreground">
                      Ask about medical terminology, common symptoms,
                      health conditions, or general healthcare information.
                    </p>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div
                    key={`${index}-${message.role}`}
                    className={`flex ${
                      message.role === 'user'
                        ? 'justify-end'
                        : 'justify-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] whitespace-pre-wrap rounded-lg px-4 py-3 text-sm leading-relaxed ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'border border-border bg-card text-card-foreground'
                      }`}
                    >
                      {message.role === 'assistant' && (
                        <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-primary">
                          <Bot className="size-4" />
                          Gemini Assistant
                        </div>
                      )}

                      {message.content}
                    </div>
                  </div>
                ))}

                {chatLoading && (
                  <div className="flex justify-start">
                    <div className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                      Gemini is thinking...
                    </div>
                  </div>
                )}
              </div>

              {/* Error */}
              {chatError && (
                <div className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                  {chatError}
                </div>
              )}

              {/* Message input */}
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Label htmlFor="assistant-question" className="sr-only">
                    Ask a question
                  </Label>

                  <Textarea
                    id="assistant-question"
                    value={question}
                    onChange={(event) => setQuestion(event.target.value)}
                    placeholder="Ask a medical or health-related question..."
                    rows={2}
                    disabled={chatLoading}
                    className="min-h-[60px] resize-none"
                    onKeyDown={(event) => {
                      if (
                        event.key === 'Enter' &&
                        !event.shiftKey &&
                        !event.nativeEvent.isComposing
                      ) {
                        event.preventDefault()
                        void handleSendMessage()
                      }
                    }}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleSendMessage()}
                  disabled={!question.trim() || chatLoading}
                  className="flex size-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-50"
                  aria-label="Send message"
                >
                  <Send className="size-4" />
                </button>
              </div>

              <p className="text-xs text-muted-foreground">
                Press Enter to send and Shift + Enter for a new line.
              </p>

              <div className="rounded-md border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Medical disclaimer:</strong>{' '}
                This assistant provides general health information only. It
                does not diagnose conditions or replace professional medical
                advice. Do not share confidential patient information.
                Seek immediate medical attention in an emergency.
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MEDICAL RECORD EXPLAINER */}
        <TabsContent value="records" className="mt-5">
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
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <Card className="border border-border shadow-none">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-semibold">
                      Input source
                    </CardTitle>

                    <CardDescription>
                      Select an authorized medical record or paste clinical
                      text.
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
                            <SelectValue>
                              {selectedRecordLabel}
                            </SelectValue>
                          </SelectTrigger>

                          <SelectContent>
                            {records.map((record) => (
                              <SelectItem
                                key={record.id}
                                value={String(record.id)}
                              >
                                #{record.id} — {record.patientName}:{' '}
                                {record.diagnosis}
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
                        onChange={(event) =>
                          setCustomText(event.target.value)
                        }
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
                        {activeRecord.patientName} · Dr.{' '}
                        {activeRecord.doctorName} (
                        {activeRecord.specialization}) ·{' '}
                        {formatDateTime(activeRecord.createAt)}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-2 text-sm">
                      <p>
                        <span className="font-medium">Primary finding:</span>{' '}
                        {activeRecord.diagnosis}
                      </p>

                      {activeRecord.symptoms && (
                        <p>
                          <span className="font-medium">
                            Reported symptoms:
                          </span>{' '}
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
                          <span className="font-medium text-foreground">
                            Notes:
                          </span>{' '}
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
                          <div className="font-medium text-foreground">
                            {entry.term}
                          </div>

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
            </div>
          )}
        </TabsContent>

        {/* HOSPITAL DIRECTORY */}
        <TabsContent value="directory" className="mt-5">
          {loading ? (
            <Card className="border border-border shadow-none">
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Loading hospital directory...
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
            <div className="space-y-5">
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
                          <div className="font-medium text-foreground">
                            {department.name}
                          </div>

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
                            <div className="font-medium text-foreground">
                              {doctor.fullName}
                            </div>

                            <div className="text-muted-foreground">
                              {doctor.departmentName} ·{' '}
                              {doctor.specialization}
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
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
