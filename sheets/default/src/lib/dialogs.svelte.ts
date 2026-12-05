// Which of the sheet's panels is open: a rest (components/Rest).
export type DialogName = 'rest'

export const dialogs = $state<{ open: DialogName | null }>({ open: null })
