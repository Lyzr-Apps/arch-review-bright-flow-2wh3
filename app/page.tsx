'use client'

import { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import {
  Shield, ShieldAlert, ShieldCheck, Zap, TrendingUp, Settings,
  AlertTriangle, AlertCircle, CheckCircle, Info,
  Loader2, Send, Filter, Clock, BarChart3,
  FileText, GitBranch,
  Building, Layers,
  RefreshCw, Tag, Eye,
  ArrowUp, Search
} from 'lucide-react'

// ============================================================
// CONSTANTS
// ============================================================

const AGENT_ID = '69933b0a018dc5426a17aafe'

const TEMPLATES = [
  {
    label: 'Microservices Review',
    icon: Layers,
    prompt: `Review this microservices architecture:\n\n- Service A: User authentication (Node.js, PostgreSQL)\n- Service B: Order processing (Java, MySQL)\n- Service C: Payment gateway (Python, Redis)\n- Service D: Notification service (Go, RabbitMQ)\n\nCommunication: REST APIs between services, RabbitMQ for async events\nDeployment: Kubernetes on AWS EKS\nMonitoring: CloudWatch + basic logging\n\nPlease review for scalability, reliability, security, and best practices.`
  },
  {
    label: 'Security Assessment',
    icon: ShieldAlert,
    prompt: `Perform a security architecture review for the following system:\n\n- Frontend: React SPA hosted on CloudFront\n- Backend: Express.js API on EC2 instances behind ALB\n- Database: RDS PostgreSQL with read replicas\n- Authentication: Custom JWT implementation\n- File storage: S3 with public bucket for user uploads\n- API: No rate limiting implemented\n- Secrets: Stored in environment variables on EC2\n\nEvaluate authentication, authorization, data protection, network security, and compliance.`
  },
  {
    label: 'Performance Audit',
    icon: Zap,
    prompt: `Audit the performance architecture:\n\n- Web app: Next.js SSR, ~3s TTFB on cold starts\n- API: Monolithic Express server, avg response time 800ms\n- Database: Single PostgreSQL instance, 10GB data, no indexing strategy\n- Caching: None implemented\n- CDN: Not configured\n- Images: Served directly from API, no optimization\n- Bundle size: 2.5MB uncompressed\n\nIdentify bottlenecks and recommend performance improvements.`
  },
  {
    label: 'Cloud Migration',
    icon: Building,
    prompt: `Review this cloud migration plan:\n\nCurrent State:\n- On-premises monolith (Java Spring Boot)\n- Oracle Database 12c\n- Manual deployments via SSH\n- NFS for file storage\n\nTarget State:\n- AWS ECS Fargate containers\n- Aurora PostgreSQL (migrating from Oracle)\n- CI/CD with GitHub Actions\n- S3 for file storage\n\nMigration approach: Lift and shift first, then modernize\nTimeline: 6 months\n\nReview the migration strategy, risks, and recommendations.`
  },
  {
    label: 'API Design Review',
    icon: GitBranch,
    prompt: `Review this API architecture design:\n\n- API Style: REST (considering GraphQL migration)\n- Versioning: URL path versioning (/v1/, /v2/)\n- Authentication: API keys in query parameters\n- Rate Limiting: None\n- Documentation: Swagger/OpenAPI 3.0\n- Error Handling: Inconsistent error response formats\n- Pagination: Offset-based for all endpoints\n- CORS: Allow all origins (*)\n\nEvaluate API design patterns, security, scalability, and developer experience.`
  }
]

const SAMPLE_DATA = {
  review_summary: 'The architecture follows a microservices pattern with good separation of concerns. However, several critical gaps exist in authentication, observability, and inter-service communication resilience. The system demonstrates solid foundational patterns but requires immediate attention to security and reliability concerns before production readiness.',
  health_score: 68,
  risk_level: 'medium',
  findings: [
    {
      category: 'security',
      severity: 'critical',
      title: 'Missing API Gateway Authentication',
      description: 'The API gateway lacks proper JWT validation, allowing unauthenticated requests to reach internal services. This exposes sensitive endpoints and creates a significant attack vector.',
      recommendation: 'Implement JWT validation middleware at the API gateway level using a centralized identity provider (e.g., Auth0, Keycloak). Enforce token validation before routing to downstream services.'
    },
    {
      category: 'security',
      severity: 'high',
      title: 'Public S3 Bucket for User Uploads',
      description: 'User-uploaded files are stored in a publicly accessible S3 bucket, potentially exposing sensitive user data and creating a data exfiltration vector.',
      recommendation: 'Convert to private S3 bucket with pre-signed URLs for access. Implement server-side encryption (SSE-S3 or SSE-KMS) and bucket policies restricting public access.'
    },
    {
      category: 'reliability',
      severity: 'high',
      title: 'No Circuit Breaker Pattern',
      description: 'Inter-service calls lack circuit breaker implementation, risking cascading failures when downstream services become unavailable.',
      recommendation: 'Implement circuit breaker pattern using libraries like resilience4j or Polly. Configure appropriate thresholds, timeout durations, and fallback strategies.'
    },
    {
      category: 'performance',
      severity: 'medium',
      title: 'Missing Caching Layer',
      description: 'Frequently accessed data is fetched directly from the database on every request without any caching mechanism, leading to unnecessary load and latency.',
      recommendation: 'Introduce a distributed caching layer (Redis/Memcached) for frequently accessed, read-heavy data. Implement cache invalidation strategies aligned with data freshness requirements.'
    },
    {
      category: 'scalability',
      severity: 'medium',
      title: 'Single Database Instance',
      description: 'The system relies on a single PostgreSQL instance without read replicas or sharding strategy, creating a scalability bottleneck.',
      recommendation: 'Add read replicas for read-heavy workloads. Evaluate connection pooling with PgBouncer and plan a sharding strategy for future growth.'
    },
    {
      category: 'maintainability',
      severity: 'low',
      title: 'Inconsistent Logging Format',
      description: 'Services use different logging formats and levels, making centralized log analysis and debugging difficult.',
      recommendation: 'Adopt a standardized structured logging format (JSON) across all services. Implement a centralized logging solution (ELK Stack or CloudWatch Logs Insights).'
    }
  ],
  recommendations: [
    {
      priority: 1,
      action: 'Implement centralized authentication and authorization at the API gateway',
      impact: 'Significantly reduces security attack surface and ensures consistent access control across all services',
      effort: 'medium'
    },
    {
      priority: 2,
      action: 'Secure S3 buckets and implement pre-signed URL access pattern',
      impact: 'Eliminates data exposure risk and ensures compliance with data protection regulations',
      effort: 'low'
    },
    {
      priority: 3,
      action: 'Add circuit breakers and retry policies for inter-service communication',
      impact: 'Prevents cascading failures and improves overall system resilience',
      effort: 'medium'
    },
    {
      priority: 4,
      action: 'Introduce distributed caching for read-heavy endpoints',
      impact: 'Reduces database load by up to 60% and improves response times for cached queries',
      effort: 'low'
    },
    {
      priority: 5,
      action: 'Standardize logging and implement centralized observability',
      impact: 'Reduces mean time to detection (MTTD) and mean time to resolution (MTTR) for incidents',
      effort: 'medium'
    }
  ],
  architectural_patterns: [
    'Microservices',
    'Event-Driven',
    'API Gateway',
    'Database per Service',
    'CQRS (partial)'
  ],
  compliance_notes: 'Partially compliant with AWS Well-Architected Framework. The Reliability and Security pillars require immediate attention. The architecture aligns well with the Operational Excellence and Performance Efficiency pillars. TOGAF alignment is moderate -- ADM phases for security architecture (Phase D) need revisiting. SOC 2 readiness is at approximately 40% due to public bucket access and missing audit logging.'
}

// ============================================================
// TYPES
// ============================================================

interface Finding {
  category?: string
  severity?: string
  title?: string
  description?: string
  recommendation?: string
}

interface Recommendation {
  priority?: number
  action?: string
  impact?: string
  effort?: string
}

interface ReviewData {
  review_summary?: string
  health_score?: number
  risk_level?: string
  findings?: Finding[]
  recommendations?: Recommendation[]
  architectural_patterns?: string[]
  compliance_notes?: string
}

interface HistoryEntry {
  timestamp: string
  data: ReviewData
  input: string
  healthScore: number
  riskLevel: string
}

// ============================================================
// HELPER FUNCTIONS
// ============================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getSeverityColor(severity?: string): string {
  switch (severity?.toLowerCase()) {
    case 'critical': return 'bg-red-100 text-red-800 border-red-200'
    case 'high': return 'bg-orange-100 text-orange-800 border-orange-200'
    case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'low': return 'bg-green-100 text-green-800 border-green-200'
    default: return 'bg-slate-100 text-slate-800 border-slate-200'
  }
}

function getSeverityDot(severity?: string): string {
  switch (severity?.toLowerCase()) {
    case 'critical': return 'bg-red-500'
    case 'high': return 'bg-orange-500'
    case 'medium': return 'bg-yellow-500'
    case 'low': return 'bg-green-500'
    default: return 'bg-slate-400'
  }
}

function getRiskBadgeStyle(risk?: string): string {
  switch (risk?.toLowerCase()) {
    case 'critical': return 'bg-red-600 text-white'
    case 'high': return 'bg-orange-600 text-white'
    case 'medium': return 'bg-yellow-500 text-yellow-950'
    case 'low': return 'bg-green-600 text-white'
    default: return 'bg-slate-500 text-white'
  }
}

function getHealthColor(score: number): string {
  if (score >= 75) return '#22c55e'
  if (score >= 50) return '#eab308'
  if (score >= 25) return '#f97316'
  return '#ef4444'
}

function getHealthBg(score: number): string {
  if (score >= 75) return 'from-green-50 to-emerald-50 border-green-200'
  if (score >= 50) return 'from-yellow-50 to-amber-50 border-yellow-200'
  if (score >= 25) return 'from-orange-50 to-amber-50 border-orange-200'
  return 'from-red-50 to-rose-50 border-red-200'
}

function getHealthLabel(score: number): string {
  if (score >= 75) return 'Healthy'
  if (score >= 50) return 'Needs Improvement'
  if (score >= 25) return 'At Risk'
  return 'Critical'
}

function getCategoryIcon(category?: string) {
  switch (category?.toLowerCase()) {
    case 'security': return <Shield className="h-4 w-4" />
    case 'performance': return <Zap className="h-4 w-4" />
    case 'scalability': return <TrendingUp className="h-4 w-4" />
    case 'maintainability': return <Settings className="h-4 w-4" />
    case 'reliability': return <ShieldCheck className="h-4 w-4" />
    default: return <Info className="h-4 w-4" />
  }
}

function getEffortColor(effort?: string): string {
  switch (effort?.toLowerCase()) {
    case 'low': return 'bg-green-100 text-green-800 border-green-200'
    case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'high': return 'bg-red-100 text-red-800 border-red-200'
    default: return 'bg-slate-100 text-slate-800 border-slate-200'
  }
}

// ============================================================
// SUB COMPONENTS
// ============================================================

function HealthScoreGauge({ score }: { score: number }) {
  const color = getHealthColor(score)
  const circumference = 2 * Math.PI * 54
  const strokeDashoffset = circumference - (score / 100) * circumference

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="140" height="140" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="#e2e8f0" strokeWidth="8" />
        <circle
          cx="60" cy="60" r="54" fill="none"
          stroke={color} strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform="rotate(-90 60 60)"
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold" style={{ color }}>{score}</span>
        <span className="text-xs text-slate-500 font-medium">/ 100</span>
      </div>
    </div>
  )
}

function FindingsSection({
  findings,
  severityFilter,
  categoryFilter,
  onSeverityChange,
  onCategoryChange
}: {
  findings: Finding[]
  severityFilter: string
  categoryFilter: string
  onSeverityChange: (v: string) => void
  onCategoryChange: (v: string) => void
}) {
  const safeFindings = Array.isArray(findings) ? findings : []

  const categories = ['all', ...Array.from(new Set(safeFindings.map(f => f?.category?.toLowerCase()).filter(Boolean)))]
  const severities = ['all', 'critical', 'high', 'medium', 'low']

  const filtered = safeFindings.filter(f => {
    const matchSeverity = severityFilter === 'all' || f?.severity?.toLowerCase() === severityFilter
    const matchCategory = categoryFilter === 'all' || f?.category?.toLowerCase() === categoryFilter
    return matchSeverity && matchCategory
  })

  const severityCounts: Record<string, number> = {}
  safeFindings.forEach(f => {
    const sev = f?.severity?.toLowerCase() ?? 'unknown'
    severityCounts[sev] = (severityCounts[sev] ?? 0) + 1
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 mr-2">
          <Filter className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-medium text-slate-600">Severity:</span>
        </div>
        {severities.map(s => (
          <button
            key={s}
            onClick={() => onSeverityChange(s)}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${severityFilter === s ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
            {s !== 'all' && severityCounts[s] ? ` (${severityCounts[s]})` : ''}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 mr-2">
          <Tag className="h-4 w-4 text-slate-500" />
          <span className="text-xs font-medium text-slate-600">Category:</span>
        </div>
        {categories.map(c => (
          <button
            key={c ?? 'unknown'}
            onClick={() => onCategoryChange(c ?? 'all')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all ${categoryFilter === c ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            {c === 'all' ? 'All' : (c ?? 'Unknown').charAt(0).toUpperCase() + (c ?? 'unknown').slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-8 text-slate-500">
          <Search className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          <p className="text-sm">No findings match the selected filters.</p>
        </div>
      ) : (
        <Accordion type="multiple" className="space-y-2">
          {filtered.map((finding, idx) => (
            <AccordionItem key={idx} value={`finding-${idx}`} className="border rounded-lg bg-white shadow-sm">
              <AccordionTrigger className="px-4 py-3 hover:no-underline">
                <div className="flex items-center gap-3 text-left w-full pr-4">
                  <div className={`flex-shrink-0 w-2 h-2 rounded-full ${getSeverityDot(finding?.severity)}`} />
                  <div className="flex items-center gap-2 flex-shrink-0 text-slate-500">
                    {getCategoryIcon(finding?.category)}
                  </div>
                  <span className="font-medium text-sm text-slate-900 flex-1">{finding?.title ?? 'Untitled Finding'}</span>
                  <Badge variant="outline" className={`flex-shrink-0 text-xs ${getSeverityColor(finding?.severity)}`}>
                    {finding?.severity ?? 'unknown'}
                  </Badge>
                  <Badge variant="outline" className="flex-shrink-0 text-xs bg-slate-50 text-slate-600 border-slate-200">
                    {finding?.category ?? 'general'}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <div className="space-y-3 pl-7">
                  <div>
                    <h5 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Description</h5>
                    <div className="text-sm text-slate-700">{renderMarkdown(finding?.description ?? '')}</div>
                  </div>
                  <Separator />
                  <div>
                    <h5 className="text-xs font-semibold text-indigo-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Recommendation
                    </h5>
                    <div className="text-sm text-slate-700 bg-indigo-50 rounded-md p-3 border border-indigo-100">
                      {renderMarkdown(finding?.recommendation ?? '')}
                    </div>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      )}
    </div>
  )
}

function RecommendationsPanel({ recommendations }: { recommendations: Recommendation[] }) {
  const safeRecs = Array.isArray(recommendations) ? recommendations : []
  const sorted = [...safeRecs].sort((a, b) => (a?.priority ?? 99) - (b?.priority ?? 99))

  return (
    <div className="space-y-3">
      {sorted.map((rec, idx) => (
        <Card key={idx} className="border shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
                {rec?.priority ?? idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-medium text-sm text-slate-900">{rec?.action ?? 'No action specified'}</h4>
                  <Badge variant="outline" className={`flex-shrink-0 text-xs ${getEffortColor(rec?.effort)}`}>
                    {rec?.effort ?? 'unknown'} effort
                  </Badge>
                </div>
                <div className="flex items-start gap-1.5 mt-2">
                  <ArrowUp className="h-3.5 w-3.5 text-green-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600">{rec?.impact ?? 'Impact not specified'}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      {sorted.length === 0 && (
        <div className="text-center py-8 text-slate-500">
          <Info className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          <p className="text-sm">No recommendations available.</p>
        </div>
      )}
    </div>
  )
}

function AgentStatusBar({ isActive }: { isActive: boolean }) {
  return (
    <Card className="border-slate-200 bg-slate-50">
      <CardContent className="p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
            <span className="text-xs font-medium text-slate-600">ArchReview Hub Agent</span>
          </div>
          <span className="text-xs text-slate-400">GPT-4.1 | JSON Response</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================

export default function Page() {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reviewData, setReviewData] = useState<ReviewData | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [activeTab, setActiveTab] = useState('findings')
  const [severityFilter, setSeverityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [showSampleData, setShowSampleData] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const currentData: ReviewData | null = showSampleData ? SAMPLE_DATA : reviewData

  const handleReview = useCallback(async () => {
    if (!input.trim()) return
    setLoading(true)
    setError(null)
    setStatusMessage('Analyzing architecture...')
    setSeverityFilter('all')
    setCategoryFilter('all')

    try {
      const result = await callAIAgent(input, AGENT_ID)

      if (result.success && result?.response?.status === 'success') {
        const data = result?.response?.result as ReviewData
        setReviewData(data)
        setStatusMessage(null)

        const healthScore = Number(data?.health_score) || 0
        const entry: HistoryEntry = {
          timestamp: new Date().toLocaleString(),
          data,
          input: input.substring(0, 100) + (input.length > 100 ? '...' : ''),
          healthScore,
          riskLevel: data?.risk_level ?? 'unknown'
        }
        setHistory(prev => [entry, ...prev])
      } else {
        const msg = result?.response?.message || result?.error || 'Architecture review failed. Please try again.'
        setError(msg)
        setStatusMessage(null)
      }
    } catch (e) {
      setError('An unexpected error occurred. Please try again.')
      setStatusMessage(null)
    }

    setLoading(false)
  }, [input])

  const handleTemplateClick = useCallback((prompt: string) => {
    setInput(prompt)
  }, [])

  const handleHistoryClick = useCallback((entry: HistoryEntry) => {
    setReviewData(entry.data)
    if (showSampleData) setShowSampleData(false)
    setSeverityFilter('all')
    setCategoryFilter('all')
    setShowHistory(false)
  }, [showSampleData])

  const handleClearResults = useCallback(() => {
    setReviewData(null)
    setError(null)
    setStatusMessage(null)
  }, [])

  const healthScore = Number(currentData?.health_score) || 0
  const riskLevel = currentData?.risk_level ?? 'unknown'
  const findings = Array.isArray(currentData?.findings) ? currentData.findings : []
  const recommendations = Array.isArray(currentData?.recommendations) ? currentData.recommendations : []
  const patterns = Array.isArray(currentData?.architectural_patterns) ? currentData.architectural_patterns : []
  const complianceNotes = currentData?.compliance_notes ?? ''
  const reviewSummary = currentData?.review_summary ?? ''

  const criticalCount = findings.filter(f => f?.severity?.toLowerCase() === 'critical').length
  const highCount = findings.filter(f => f?.severity?.toLowerCase() === 'high').length

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 text-white shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-700/50 rounded-lg">
                <Shield className="h-6 w-6 text-indigo-200" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">ArchReview Hub</h1>
                <p className="text-xs text-indigo-300">Architecture Review Automation for Solutions Architects</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-indigo-300">Sample Data</span>
                <button
                  onClick={() => setShowSampleData(!showSampleData)}
                  className={`relative w-10 h-5 rounded-full transition-colors ${showSampleData ? 'bg-indigo-500' : 'bg-slate-600'}`}
                  aria-label="Toggle sample data"
                >
                  <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${showSampleData ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </label>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left Panel */}
          <div className="lg:col-span-4 space-y-4">
            {/* Input Card */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Architecture Input
                </CardTitle>
                <CardDescription className="text-xs">
                  Describe your architecture, paste a GitHub issue/PR, or use a template below.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="Describe your system architecture, paste design documents, or GitHub issue/PR content here..."
                  className="min-h-[180px] text-sm resize-y"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                />

                {/* Template Chips */}
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Quick Templates</p>
                  <div className="flex flex-wrap gap-1.5">
                    {TEMPLATES.map((t) => {
                      const Icon = t.icon
                      return (
                        <button
                          key={t.label}
                          onClick={() => handleTemplateClick(t.prompt)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors border border-indigo-100"
                        >
                          <Icon className="h-3 w-3" />
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Submit */}
                <Button
                  onClick={handleReview}
                  disabled={loading || !input.trim()}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Run Architecture Review
                    </>
                  )}
                </Button>

                {/* Status/Error Messages */}
                {statusMessage && loading && (
                  <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-100 rounded-md">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    <span className="text-xs text-indigo-700">{statusMessage}</span>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2 px-3 py-2 bg-red-50 border border-red-100 rounded-md">
                    <AlertCircle className="h-3.5 w-3.5 text-red-500 flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-red-700">{error}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* History Card */}
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" />
                    Review History
                  </CardTitle>
                  {history.length > 0 && (
                    <Badge variant="outline" className="text-xs">{history.length}</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {history.length === 0 ? (
                  <div className="text-center py-6">
                    <Clock className="h-8 w-8 mx-auto mb-2 text-slate-200" />
                    <p className="text-xs text-slate-400">No reviews yet. Run your first review above.</p>
                  </div>
                ) : (
                  <ScrollArea className="max-h-[300px]">
                    <div className="space-y-2">
                      {history.map((entry, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleHistoryClick(entry)}
                          className="w-full text-left p-3 rounded-lg border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/50 transition-all group"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs text-slate-400">{entry.timestamp}</span>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold" style={{ color: getHealthColor(entry.healthScore) }}>
                                {entry.healthScore}
                              </span>
                              <Badge variant="outline" className={`text-[10px] px-1.5 ${getRiskBadgeStyle(entry.riskLevel)}`}>
                                {entry.riskLevel}
                              </Badge>
                            </div>
                          </div>
                          <p className="text-xs text-slate-600 truncate group-hover:text-indigo-700 transition-colors">
                            {entry.input}
                          </p>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* Agent Status */}
            <AgentStatusBar isActive={loading} />
          </div>

          {/* Right Panel - Results Dashboard */}
          <div className="lg:col-span-8 space-y-4">
            {!currentData ? (
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="py-20">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-100 flex items-center justify-center mx-auto">
                      <BarChart3 className="h-8 w-8 text-indigo-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800 mb-1">Ready to Analyze</h3>
                      <p className="text-sm text-slate-500 max-w-md mx-auto">
                        Enter your architecture description on the left and click &quot;Run Architecture Review&quot; to get comprehensive findings, health scores, and actionable recommendations.
                      </p>
                    </div>
                    <div className="flex items-center justify-center gap-6 pt-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Shield className="h-3.5 w-3.5" />
                        Security
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Zap className="h-3.5 w-3.5" />
                        Performance
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Scalability
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Reliability
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Top Row: Health Score + Risk + Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Health Score */}
                  <Card className={`border shadow-sm bg-gradient-to-br ${getHealthBg(healthScore)}`}>
                    <CardContent className="p-5 flex flex-col items-center justify-center">
                      <HealthScoreGauge score={healthScore} />
                      <p className="text-sm font-semibold text-slate-700 mt-2">{getHealthLabel(healthScore)}</p>
                      <p className="text-xs text-slate-500">Architecture Health</p>
                    </CardContent>
                  </Card>

                  {/* Risk Level + Key Stats */}
                  <Card className="border-slate-200 shadow-sm">
                    <CardContent className="p-5 space-y-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500 mb-1.5">Risk Level</p>
                        <Badge className={`text-sm px-3 py-1 ${getRiskBadgeStyle(riskLevel)}`}>
                          {riskLevel?.toUpperCase()}
                        </Badge>
                      </div>
                      <Separator />
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-slate-500">Findings</p>
                          <p className="text-xl font-bold text-slate-900">{findings.length}</p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">Actions</p>
                          <p className="text-xl font-bold text-slate-900">{recommendations.length}</p>
                        </div>
                      </div>
                      {(criticalCount > 0 || highCount > 0) && (
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
                          <span className="text-xs text-slate-600">
                            {criticalCount > 0 && `${criticalCount} critical`}
                            {criticalCount > 0 && highCount > 0 && ', '}
                            {highCount > 0 && `${highCount} high`}
                            {' '}severity
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Patterns */}
                  <Card className="border-slate-200 shadow-sm">
                    <CardContent className="p-5 space-y-3">
                      <p className="text-xs font-medium text-slate-500">Identified Patterns</p>
                      <div className="flex flex-wrap gap-1.5">
                        {patterns.length > 0 ? patterns.map((pattern, idx) => (
                          <Badge key={idx} variant="outline" className="text-xs bg-indigo-50 text-indigo-700 border-indigo-200">
                            <Layers className="h-3 w-3 mr-1" />
                            {pattern}
                          </Badge>
                        )) : (
                          <span className="text-xs text-slate-400">No patterns identified</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Review Summary */}
                {reviewSummary && (
                  <Card className="border-slate-200 shadow-sm">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Eye className="h-4 w-4 text-indigo-600" />
                        Review Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-sm text-slate-700 leading-relaxed">
                        {renderMarkdown(reviewSummary)}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Tabbed Content */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList className="bg-slate-100">
                    <TabsTrigger value="findings" className="text-xs gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Findings ({findings.length})
                    </TabsTrigger>
                    <TabsTrigger value="recommendations" className="text-xs gap-1.5">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Recommendations ({recommendations.length})
                    </TabsTrigger>
                    <TabsTrigger value="compliance" className="text-xs gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Compliance
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="findings" className="mt-4">
                    <FindingsSection
                      findings={findings}
                      severityFilter={severityFilter}
                      categoryFilter={categoryFilter}
                      onSeverityChange={setSeverityFilter}
                      onCategoryChange={setCategoryFilter}
                    />
                  </TabsContent>

                  <TabsContent value="recommendations" className="mt-4">
                    <RecommendationsPanel recommendations={recommendations} />
                  </TabsContent>

                  <TabsContent value="compliance" className="mt-4">
                    <Card className="border-slate-200 shadow-sm">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-indigo-600" />
                          Compliance Assessment
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {complianceNotes ? (
                          <div className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-lg p-4 border border-slate-100">
                            {renderMarkdown(complianceNotes)}
                          </div>
                        ) : (
                          <div className="text-center py-8 text-slate-500">
                            <Info className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                            <p className="text-sm">No compliance notes available.</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </TabsContent>
                </Tabs>

                {/* Clear Results */}
                {!showSampleData && reviewData && (
                  <div className="flex justify-end">
                    <Button variant="outline" size="sm" onClick={handleClearResults} className="text-xs text-slate-500">
                      <RefreshCw className="h-3 w-3 mr-1.5" />
                      Clear Results
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
