// Money is stored in santim (1 ETB = 100 santim).
export function formatEtb(santim: number): string {
  const etb = (santim / 100).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${etb} ETB`;
}

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

// abebe@addiseats.test becomes a***@addiseats.test. Used in every log line.
export function maskEmail(address: string): string {
  const [local, domain] = address.split('@');
  return `${local.charAt(0)}***@${domain}`;
}
