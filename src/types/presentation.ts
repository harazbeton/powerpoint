export type EditionId = 'class' | 'full';

export type SlideLayout =
  | 'blank'
  | 'bismillah'
  | 'cover'
  | 'agenda'
  | 'content'
  | 'two-column'
  | 'comparison'
  | 'diagram-fig1'
  | 'diagram-fig2'
  | 'diagram-fig3'
  | 'table-1'
  | 'table-2'
  | 'references'
  | 'qa'
  | 'video-closing';

export interface SlideSectionBlock {
  heading: string;
  accent?: 'teal' | 'cobalt' | 'rose' | 'amber' | 'slate';
  items: string[];
  summary?: string;
}

export interface ComparisonPair {
  leftTitle: string;
  leftAccent: 'teal' | 'cobalt' | 'rose' | 'amber';
  leftItems: string[];
  rightTitle: string;
  rightAccent: 'teal' | 'cobalt' | 'rose' | 'amber';
  rightItems: string[];
}

export interface SlideHighlightMetric {
  value: string;
  label: string;
  detail?: string;
}

export interface PresentationSlide {
  id: string;
  number: number;
  chapter: string;
  title: string;
  subtitle?: string;
  layout: SlideLayout;
  /** Primary bullet blocks for content / two-column slides */
  blocks?: SlideSectionBlock[];
  /** For comparison layout */
  comparison?: ComparisonPair;
  /** Optional concise quantitative or takeaway strip */
  metrics?: SlideHighlightMetric[];
  /** Optional callout takeaway at bottom of slide */
  takeaway?: string;
  /** Slice range for table-1, table-2, or references */
  dataRange?: {
    start: number;
    end: number;
  };
  /** Optional supplementary note on table slides */
  tableLegend?: string;
  /** Presenter speech script in Persian for class delivery */
  speakerNotes: string;
  /** Suggested speaking duration in seconds */
  durationSec: number;
  /** Key scientific terms for quick reference during presentation */
  keyTerms?: string[];
}
