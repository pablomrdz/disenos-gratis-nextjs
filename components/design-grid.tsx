import { DesignCard } from '@/components/design-card'
import { FontCard } from '@/components/font-card'
import { normalizeText, cn } from '@/lib/utils'
import type { DesignCard as DesignCardData } from '@/lib/types'

interface DesignGridProps {
  designs: DesignCardData[]
  showAds?: boolean
  adFrequency?: number
  columns?: 2 | 3 | 4
}

export function DesignGrid({
  designs,
  columns = 4
}: DesignGridProps) {
  const fontCount = designs.filter(d => {
    const normalizedCat = normalizeText(d.category || '');
    return d.type === 'font' || normalizedCat.includes('tipografia') || normalizedCat.includes('fuente');
  }).length;
  const isFontGrid = designs.length > 0 && fontCount > designs.length / 2;

  return (
    <div className={cn(
      "grid gap-6 isolate items-start",
      isFontGrid 
        ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-2"
        : cn(
            "grid-cols-1 sm:grid-cols-2",
            columns === 2 
              ? "lg:grid-cols-2" 
              : columns === 3 
                ? "lg:grid-cols-3" 
                : "lg:grid-cols-4"
          )
    )}>
      {designs.map((item) => {
        const normalizedCat = normalizeText(item.category || '');
        const isFont = item.type === 'font' ||
          normalizedCat.includes('tipografia') ||
          normalizedCat.includes('fuente');

        const cardComponent = isFont ? (
          <FontCard key={item.id} font={item} />
        ) : (
          <DesignCard key={item.id} design={item} />
        );

        return cardComponent;
      })}
    </div>
  )
}
