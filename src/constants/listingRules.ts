export const LISTING_RULES_STORAGE_KEY = 'touresm-listing-rule-templates';
export const DEFAULT_TEMPLATE_ID_KEY = 'touresm-default-rule-template-id';
export const LISTINGS_STORAGE_KEY = 'touresm-listings';
export const PREVIEW_DRAFT_KEY = 'touresm-preview-draft';
export const CALENDAR_STORAGE_KEY = 'listing-dashboard-calendar';
export const HOSTS_STORAGE_KEY = 'listing-dashboard-hosts';

const DEFAULT_RULE_KEY = 'tpl-default';
const DEFAULT_RULE_NAME = 'Default house rules';
const DEFAULT_RULE_CONTENT = `Check-in: 14:00
Check-out: 11:00

• No smoking indoors.
• No parties or events without prior approval.
• Please respect quiet hours (22:00–08:00).
• Pets allowed only with prior agreement.
• Damages must be reported before checkout.`;

export function ensureDefaultListingRuleExists(): void {
  try {
    const stored = localStorage.getItem(LISTING_RULES_STORAGE_KEY);
    const list = stored ? (JSON.parse(stored) as { key: string }[]) : [];
    if (list.length === 0) {
      const template = {
        key: DEFAULT_RULE_KEY,
        name: DEFAULT_RULE_NAME,
        content: DEFAULT_RULE_CONTENT,
        createdAt: new Date().toLocaleDateString(),
      };
      localStorage.setItem(LISTING_RULES_STORAGE_KEY, JSON.stringify([template]));
      localStorage.setItem(DEFAULT_TEMPLATE_ID_KEY, DEFAULT_RULE_KEY);
    }
  } catch {
    // ignore
  }
}
