// Manual advertising is intentionally disabled. Auto Ads are controlled in app/layout.tsx.
interface AdUnitProps {
  slot: string;
  format?: string;
  layoutKey?: string;
  style?: React.CSSProperties;
  className?: string;
}
export default function AdUnit(_props: AdUnitProps) {
  return null;
}
