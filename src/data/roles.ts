export type Role = 'topic' | 'object' | 'action' | 'detail' | 'particle' | 'other' | 'mark'

// Literal class names so Tailwind can see them.
export const ROLES: Record<Role, { label: string; hint: string; text: string; bg: string; dot: string; underline: string }> = {
  topic:    { label: 'Who / what',    hint: 'topic or subject',            text: 'text-r-topic',    bg: 'bg-r-topic/10',    dot: 'bg-r-topic',    underline: 'decoration-r-topic' },
  object:   { label: 'Object',        hint: 'what the action is done to',  text: 'text-r-object',   bg: 'bg-r-object/10',   dot: 'bg-r-object',   underline: 'decoration-r-object' },
  action:   { label: 'Action',        hint: 'verb or description',         text: 'text-r-action',   bg: 'bg-r-action/10',   dot: 'bg-r-action',   underline: 'decoration-r-action' },
  detail:   { label: 'When · where · how', hint: 'time, place, manner',    text: 'text-r-detail',   bg: 'bg-r-detail/10',   dot: 'bg-r-detail',   underline: 'decoration-r-detail' },
  particle: { label: 'Particle',      hint: "shows each word's job",       text: 'text-r-particle bg-r-particle/12 rounded-md', bg: 'bg-r-particle/10', dot: 'bg-r-particle', underline: 'decoration-r-particle' },
  other:    { label: 'Calling out',   hint: 'greeting, name, interjection', text: 'text-r-other',   bg: 'bg-r-other/10',    dot: 'bg-r-other',    underline: 'decoration-r-other' },
  mark:     { label: 'Punctuation',   hint: '。、？ and friends',          text: 'text-r-mark',     bg: 'bg-r-mark/15',     dot: 'bg-r-mark',     underline: 'decoration-r-mark' },
}

export const ROLE_ORDER: Role[] = ['topic', 'object', 'action', 'detail', 'particle', 'other', 'mark']
