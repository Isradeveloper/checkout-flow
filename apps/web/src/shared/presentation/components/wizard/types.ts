export type WizardStep = {
  id: string
  label: string
}

export function wizardStepIndex(steps: WizardStep[], stepId: string): number {
  return steps.findIndex((step) => step.id === stepId)
}

export function isFirstWizardStep(steps: WizardStep[], stepId: string): boolean {
  return wizardStepIndex(steps, stepId) <= 0
}

export function isLastWizardStep(steps: WizardStep[], stepId: string): boolean {
  const index = wizardStepIndex(steps, stepId)
  return index >= 0 && index === steps.length - 1
}
