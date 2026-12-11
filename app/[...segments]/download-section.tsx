'use client'

import { useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import {
  Download,
  Pencil,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createClient } from '@supabase/supabase-js'
import type { Design } from '@/lib/types'
import { trackEvent } from '@/lib/analytics'

// ── Supabase client (client-side) ───────────────────────────────
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseClient = createClient(supabaseUrl, supabaseAnonKey)

interface DownloadSectionProps {
  design: Design
  isVip: boolean
}

export function DownloadSection({ design }: DownloadSectionProps) {
  // ── SECURITY: URL stored in ref, never rendered in DOM ────────
  const downloadUrlRef = useRef<string | null>(null)
  const analyticsLoggedRef = useRef(false)

  const externalLink = extractDriveLink(design.description || '')
  const hasDownload = Boolean(externalLink || design.download_url || design.external_url)
  const hasEditor = Boolean(design.is_editable && design.editor_type)

  // Resolve the download URL once on mount (kept out of DOM)
  useEffect(() => {
    downloadUrlRef.current = externalLink || design.download_url || design.external_url || null
  }, [design.download_url, design.external_url, externalLink])

  // ── Analytics: Supabase + GA4 ────────────────────────────────
  const logDownloadStat = useCallback(async () => {
    if (analyticsLoggedRef.current) return
    analyticsLoggedRef.current = true

    trackEvent('download_click', {
      item_id: design.id,
      item_name: design.title || 'Untitled Design',
      category: design.category || 'general',
      download_source: 'design_page',
    })

    try {
      await supabaseClient.from('downloads_stats').insert({
        design_id: design.id,
        category: design.category || 'general',
      })
    } catch (err) {
      console.error('[Download] Analytics error:', err)
    }
  }, [design.id, design.title, design.category])

  // ── Execute final download ────────────────────────────────────
  const executeDownload = useCallback(() => {
    const url = downloadUrlRef.current

    if (!url) return

    logDownloadStat()
    window.open(url, '_blank', 'noopener,noreferrer')
  }, [logDownloadStat])

  // ── Render helpers ────────────────────────────────────────────
  const sectionTitle = hasDownload
    ? 'Descarga Gratis'
    : hasEditor
      ? 'Personaliza Gratis'
      : 'Recurso disponible'

  const sectionDescription = hasDownload
    ? 'Haz clic para descargar este diseño'
    : hasEditor
      ? 'Edita esta plantilla online y descarga tu resultado'
      : 'Consulta la información de este recurso'

  return (
    <Card className="w-full overflow-hidden border-2 border-primary/20 bg-gradient-to-br from-background to-muted/50">
      <CardContent className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          {/* ── Left info ──────────────────────────────────── */}
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">
                {sectionTitle}
              </h3>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {sectionDescription}
            </p>
          </div>

          {/* ── Right CTA ──────────────────────────────────── */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {hasDownload && (
              <div className="w-full min-w-[240px] sm:w-auto">
                <button
                  type="button"
                  onClick={executeDownload}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-8 py-3.5 font-semibold text-white hover:bg-emerald-700"
                >
                  <Download className="h-5 w-5" />
                  Descargar
                </button>
              </div>
            )}

            {/* Personalizar y Descargar CTA */}
            {hasEditor && (
              <Link
                href={`/edit/${design.slug || design.id}`}
                onClick={() =>
                  trackEvent('editor_open', {
                    item_id: design.id,
                    item_name: design.title || 'Untitled Design',
                    category: design.category || 'general',
                    editor_type: design.editor_type,
                    source_page: 'design_page',
                  })
                }
              >
                <Button
                  size="lg"
                  className="gap-2 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white shadow-lg shadow-primary/25 hover:shadow-xl hover:scale-[1.02] transition-all text-base font-bold px-6"
                >
                  <Pencil className="h-5 w-5" />
                  Personalizar y Descargar Gratis
                </Button>
              </Link>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ── Helper: extract drive/mega links from content ───────────────
function extractDriveLink(content: string): string | null {
  const driveRegex = /https?:\/\/(?:drive\.google\.com|docs\.google\.com)\/[^\s<>\"]+/i
  const driveMatch = content.match(driveRegex)
  if (driveMatch) return driveMatch[0]

  const megaRegex = /https?:\/\/mega\.nz\/[^\s<>\"]+/i
  const megaMatch = content.match(megaRegex)
  if (megaMatch) return megaMatch[0]

  const dropboxRegex = /https?:\/\/(?:www\.)?dropbox\.com\/[^\s<>\"]+/i
  const dropboxMatch = content.match(dropboxRegex)
  if (dropboxMatch) return dropboxMatch[0]

  return null
}
