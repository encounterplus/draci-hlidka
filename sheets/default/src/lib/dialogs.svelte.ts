// Which of the sheet's panels is open: a rest (components/Rest), or a cast whose cost the caster
// chooses (components/Cast), with the entry it casts.
export type DialogName = 'rest' | 'cast'

export const dialogs = $state<{ open: DialogName | null, spell?: string }>({ open: null })
